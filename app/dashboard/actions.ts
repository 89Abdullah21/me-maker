"use server";

import { and, count, eq, gte, inArray, like } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { aiReady, UserError, writeArticle } from "@/lib/ai";
import { requireProfile } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { buildPortfolio } from "@/lib/portfolio";
import { articleFields, createPost, runAutopilot } from "@/lib/posts";
import { refreshPublic } from "@/lib/public";
import { readFeed } from "@/lib/sources/feed";
import { readGithub } from "@/lib/sources/github";
import { readLinkedIn, type LinkedInData } from "@/lib/sources/linkedin";
import { oauthConfig } from "@/lib/sources/oauth";
import { saveActivities, saveSource, syncUser } from "@/lib/sync";
import { clip, firstLine, httpUrl } from "@/lib/text";
import type { Result } from "@/lib/types";

type Me = Awaited<ReturnType<typeof requireProfile>>;

/**
 * Runs an action for the signed-in person and turns failures into messages they can act on.
 * Pass `shown` when the action can change what visitors see, so the cached public pages are rebuilt.
 */
async function run<T extends object>(fn: (me: Me) => Promise<T>, shown = false): Promise<Result<T>> {
  const me = await requireProfile();
  try {
    const value = await fn(me);
    revalidatePath("/dashboard", "layout");
    if (shown) refreshPublic();
    return { ok: true, ...value };
  } catch (e) {
    if (e instanceof UserError) return { ok: false, error: e.message };
    if (e instanceof z.ZodError) return { ok: false, error: e.issues[0]?.message ?? "Check what you entered." };
    console.error(e);
    return { ok: false, error: "Something went wrong on our side. Nothing was changed." };
  }
}

const readable = (e: unknown) => new UserError(e instanceof Error ? e.message : "That address could not be read.");

// ---------- Sources ----------

const MAX_SOURCES = 12;
const MAX_NOTES_PER_DAY = 50;
const REFRESH_COOLDOWN_MS = 10 * 60_000;

/** Each live source is fetched daily, so the number per person is bounded. */
async function roomForSource(userId: string) {
  const [have] = await db.select({ n: count() }).from(schema.source).where(eq(schema.source.userId, userId));
  if (have.n >= MAX_SOURCES) throw new UserError(`You’ve connected ${MAX_SOURCES} sources, which is the limit. Disconnect one to add another.`);
}

export async function connectGithub(username: string) {
  return run(async ({ user }) => {
    if (oauthConfig("github")) throw new UserError("Sign in with GitHub to connect it.");
    const name = username.trim().replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, "");
    if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(name)) throw new UserError("Enter a GitHub username, like octocat.");
    await roomForSource(user.id);
    const data = await readGithub(name).catch((e) => { throw readable(e); });
    const source = await saveSource({ userId: user.id, provider: "github", label: data.label, mode: "live", facts: data.facts });
    await db.update(schema.source).set({ lastSyncedAt: new Date() }).where(eq(schema.source.id, source.id));
    return { added: await saveActivities(source, data.activities) };
  });
}

export async function connectFeed(address: string) {
  return run(async ({ user }) => {
    if (!address.trim()) throw new UserError("Enter the address of your blog or feed.");
    await roomForSource(user.id);
    const data = await readFeed(address).catch((e) => {
      throw e instanceof TypeError ? new UserError("That doesn’t look like a web address.") : readable(e);
    });
    const source = await saveSource({ userId: user.id, provider: "feed", label: data.label, mode: "live", facts: data.facts });
    await db.update(schema.source).set({ lastSyncedAt: new Date() }).where(eq(schema.source.id, source.id));
    return { added: await saveActivities(source, data.activities) };
  });
}

const rows = z.array(z.record(z.string(), z.string())).max(3000).optional();
const linkedInInput = z.object({ profile: rows, positions: rows, skills: rows, education: rows, certifications: rows, projects: rows, shares: rows });

export async function importLinkedIn(input: LinkedInData) {
  return run(async ({ user }) => {
    const { facts, activities } = readLinkedIn(linkedInInput.parse(input));
    const source = await saveSource({ userId: user.id, provider: "linkedin", label: "export", mode: "import", facts });
    await db.update(schema.source).set({ lastSyncedAt: new Date() }).where(eq(schema.source.id, source.id));
    return { added: await saveActivities(source, activities) };
  });
}

const facebookInput = z.array(z.object({ time: z.number().int().positive().max(4102444800), text: z.string().min(1).max(8000) })).max(2000);

export async function importFacebook(input: z.infer<typeof facebookInput>) {
  return run(async ({ user }) => {
    const posts = facebookInput.parse(input);
    const source = await saveSource({ userId: user.id, provider: "facebook", label: "export", mode: "import" });
    await db.update(schema.source).set({ lastSyncedAt: new Date() }).where(eq(schema.source.id, source.id));
    return {
      added: await saveActivities(source, posts.map((p) => ({
        externalId: `${p.time}:${p.text.slice(0, 40)}`, kind: "post", title: firstLine(p.text), body: clip(p.text, 4000), url: null, occurredAt: new Date(p.time * 1000),
      }))),
    };
  });
}

export async function disconnect(sourceId: string) {
  return run(async ({ user }) => {
    await db.delete(schema.source).where(and(eq(schema.source.id, sourceId), eq(schema.source.userId, user.id)));
    return {};
  });
}

export async function refresh() {
  return run(async ({ user, profile }) => {
    // Pressing the button repeatedly must not use up the shared request allowance of GitHub and others.
    const synced = await syncUser(user.id, REFRESH_COOLDOWN_MS);
    let drafted = false;
    // The sync already succeeded, so a failed draft must not be reported as a failed sync.
    if (synced.added && aiReady()) drafted = Boolean(await runAutopilot(user, profile).catch(() => null));
    return { ...synced, drafted };
  }, true);
}

// ---------- Activity ----------

const captureInput = z.object({
  text: z.string().trim().min(15, "Write a sentence or two, so there’s something to work with.").max(8000, "That’s longer than 8,000 characters. Trim it a little."),
  url: z.string().trim(),
  provider: z.enum(["note", "linkedin", "facebook"]),
});

export async function capture(input: z.infer<typeof captureInput>) {
  return run(async ({ user }) => {
    const { text, url, provider } = captureInput.parse(input);
    const link = httpUrl(url);
    if (url && !link) throw new UserError("The link needs to start with https://");
    const [today] = await db.select({ n: count() }).from(schema.activity).where(and(
      eq(schema.activity.userId, user.id), like(schema.activity.externalId, "captured:%"), gte(schema.activity.createdAt, new Date(Date.now() - 86400_000)),
    ));
    if (today.n >= MAX_NOTES_PER_DAY) throw new UserError(`That’s ${MAX_NOTES_PER_DAY} notes in a day, which is the limit. Try again tomorrow.`);
    const [row] = await db.insert(schema.activity).values({
      userId: user.id, provider, kind: provider === "note" ? "note" : "post", externalId: `captured:${crypto.randomUUID()}`,
      title: firstLine(text), body: text, url: link, occurredAt: new Date(),
    }).returning({ id: schema.activity.id });
    return { id: row.id };
  });
}

export async function setHidden(activityId: string, hidden: boolean) {
  return run(async ({ user }) => {
    await db.update(schema.activity).set({ hidden }).where(and(eq(schema.activity.id, activityId), eq(schema.activity.userId, user.id)));
    return {};
  });
}

// ---------- Portfolio ----------

export async function build() {
  return run(async ({ user, profile }) => {
    const any = await db.query.activity.findFirst({ where: eq(schema.activity.userId, user.id) });
    const source = await db.query.source.findFirst({ where: eq(schema.source.userId, user.id) });
    if (!any && !source) throw new UserError("Connect a source or add a note first, so there’s something to build from.");
    const { portfolio, usedAi } = await buildPortfolio(user, Boolean(profile.portfolio));
    await db.update(schema.profile).set({ portfolio, portfolioBuiltAt: new Date() }).where(eq(schema.profile.userId, user.id));
    return { usedAi };
  }, true);
}

const line = (max: number) => z.string().trim().max(max, `Keep that under ${max} characters.`);
const portfolioInput = z.object({
  name: line(80).min(1, "Your name can’t be empty."),
  headline: line(200),
  bio: line(3000),
  location: line(100),
  theme: z.enum(["paper", "night", "blueprint"]),
  // Kept items, by position in the stored lists. Evidence is never accepted from the browser.
  skills: z.array(z.number().int()),
  projects: z.array(z.object({ at: z.number().int(), title: line(200), description: line(1000) })),
  highlights: z.array(z.object({ at: z.number().int(), title: line(200), detail: line(600) })),
});

export async function savePortfolio(input: z.infer<typeof portfolioInput>) {
  return run(async ({ user, profile }) => {
    const v = portfolioInput.parse(input);
    const old = profile.portfolio;
    if (!old) throw new UserError("Build your portfolio first.");
    const portfolio = {
      ...old, name: v.name, headline: v.headline, bio: v.bio, location: v.location,
      skills: v.skills.flatMap((i) => old.skills[i] ?? []),
      projects: v.projects.flatMap((p) => (old.projects[p.at] ? [{ ...old.projects[p.at], title: p.title, description: p.description }] : [])),
      highlights: v.highlights.flatMap((h) => (old.highlights[h.at] ? [{ ...old.highlights[h.at], title: h.title, detail: h.detail }] : [])),
    };
    await db.update(schema.profile).set({ portfolio, theme: v.theme }).where(eq(schema.profile.userId, user.id));
    return {};
  }, true);
}

export async function setPublished(published: boolean) {
  return run(async ({ user, profile }) => {
    if (published && !profile.portfolio) throw new UserError("Build your portfolio first.");
    await db.update(schema.profile).set({ published }).where(eq(schema.profile.userId, user.id));
    return {};
  }, true);
}

// ---------- Articles ----------

async function ownActivities(userId: string, ids: string[]) {
  if (!ids.length) return [];
  return db.query.activity.findMany({ where: and(eq(schema.activity.userId, userId), inArray(schema.activity.id, ids)) });
}

export async function write(activityIds: string[]) {
  return run(async ({ user, profile }) => {
    const activities = await ownActivities(user.id, z.array(z.string()).min(1, "Pick something to write about.").max(8, "Pick up to 8 items for one article.").parse(activityIds));
    if (!activities.length) throw new UserError("Those items no longer exist.");
    const article = await writeArticle({ userId: user.id, name: user.name, profile, activities });
    const post = await createPost(user.id, article, activities, "you");
    await db.update(schema.activity).set({ consideredAt: new Date() }).where(inArray(schema.activity.id, activities.map((a) => a.id)));
    return { id: post.id };
  });
}

async function ownPost(userId: string, id: string) {
  const post = await db.query.post.findFirst({ where: and(eq(schema.post.id, id), eq(schema.post.userId, userId)) });
  if (!post) throw new UserError("That article no longer exists.");
  return post;
}

const postInput = z.object({
  title: line(200).min(1, "Give the article a title."),
  summary: line(400),
  body: z.string().trim().min(1, "The article is empty.").max(60000),
  tags: z.array(line(40)).max(8, "Use up to 8 topics."),
  gaps: z.array(z.object({ question: z.string().max(500), answer: z.string().max(2000) })).max(5),
});
export type PostInput = z.infer<typeof postInput>;

export async function savePost(id: string, input: PostInput, status?: "draft" | "published") {
  return run(async ({ user }) => {
    const post = await ownPost(user.id, id);
    await db.update(schema.post).set({
      ...postInput.parse(input), updatedAt: new Date(),
      ...(status ? { status } : {}),
      ...(status === "published" && !post.publishedAt ? { publishedAt: new Date() } : {}),
    }).where(eq(schema.post.id, post.id));
    return {};
  }, true);
}

export async function rewrite(id: string, input: PostInput, request: string) {
  return run(async ({ user, profile }) => {
    const post = await ownPost(user.id, id);
    const current = postInput.parse(input);
    const article = await writeArticle({
      userId: user.id, name: user.name, profile, activities: await ownActivities(user.id, post.activityIds),
      previous: current, gaps: current.gaps, request: request.trim().slice(0, 1000),
    });
    // Handed back to the editor, not saved, so the person can still discard it.
    return { article: articleFields(article) };
  });
}

export async function deletePost(id: string) {
  return run(async ({ user }) => {
    await db.delete(schema.post).where(and(eq(schema.post.id, id), eq(schema.post.userId, user.id)));
    return {};
  }, true);
}

// ---------- Settings ----------

const settingsInput = z.object({
  handle: z.string().trim().toLowerCase().regex(/^[a-z0-9](?:[a-z0-9-]{1,28})[a-z0-9]$/, "Use 3 to 30 letters, numbers or hyphens for your address."),
  voice: line(1500),
  autopilot: z.enum(["off", "draft", "publish"]),
});

export async function saveSettings(input: z.infer<typeof settingsInput>) {
  return run(async ({ user, profile }) => {
    const v = settingsInput.parse(input);
    if (v.handle !== profile.handle) {
      const taken = await db.query.profile.findFirst({ where: eq(schema.profile.handle, v.handle) });
      if (taken) throw new UserError("Someone already uses that address. Try another.");
    }
    await db.update(schema.profile).set(v).where(eq(schema.profile.userId, user.id));
    return {};
  }, true);
}
