import "server-only";
import { and, desc, eq, gte, inArray, isNull, or } from "drizzle-orm";
import { chooseTopic, writeArticle, type Article } from "./ai";
import { db, schema } from "./db";
import type { Activity, Profile } from "./db/schema";
import { slugify } from "./text";

export const articleFields = (a: Article) => ({
  title: a.title.trim(),
  summary: a.summary.trim(),
  body: a.body.trim(),
  tags: a.tags.map((t) => t.replace(/^#/, "").trim()).filter(Boolean).slice(0, 4),
  gaps: a.questions.slice(0, 3).map((question) => ({ question, answer: "" })),
});

export async function createPost(userId: string, article: Article, activities: Activity[], origin: "you" | "autopilot", publish = false) {
  const slug = `${slugify(article.title) || "article"}-${crypto.randomUUID().slice(0, 5)}`;
  const [row] = await db.insert(schema.post).values({
    userId, slug, origin, ...articleFields(article), activityIds: activities.map((a) => a.id),
    status: publish ? "published" : "draft", publishedAt: publish ? new Date() : null,
  }).returning();
  return row;
}

/** Looks at the past week's new activity and writes at most one article a day. */
export async function runAutopilot(user: { id: string; name: string }, profile: Profile) {
  if (profile.autopilot === "off") return null;
  const now = Date.now();
  const recentPost = await db.query.post.findFirst({
    where: and(eq(schema.post.userId, user.id), eq(schema.post.origin, "autopilot"), gte(schema.post.createdAt, new Date(now - 20 * 3600_000))),
  });
  if (recentPost) return null;

  const candidates = await db.query.activity.findMany({
    where: and(
      eq(schema.activity.userId, user.id), eq(schema.activity.hidden, false), isNull(schema.activity.consideredAt),
      gte(schema.activity.occurredAt, new Date(now - 7 * 86400_000)),
      or(...["post", "project", "release", "certificate", "event", "contribution", "note"].map((k) => eq(schema.activity.kind, k))),
    ),
    orderBy: desc(schema.activity.occurredAt), limit: 25,
  });
  if (!candidates.length) return null;

  const chosen = await chooseTopic(user.id, candidates);
  let post = null;
  if (chosen.length) {
    const article = await writeArticle({ userId: user.id, name: user.name, profile, activities: chosen });
    // Publishing unattended needs a complete story, and nothing drawn from a private inbox.
    const safe = article.questions.length === 0 && chosen.every((a) => a.provider !== "gmail");
    post = await createPost(user.id, article, chosen, "autopilot", profile.autopilot === "publish" && safe);
  }
  await db.update(schema.activity).set({ consideredAt: new Date() }).where(inArray(schema.activity.id, candidates.map((c) => c.id)));
  return post;
}
