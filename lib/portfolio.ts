import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { aiReady, draftPortfolio, UserError } from "./ai";
import { db, schema } from "./db";
import type { Activity } from "./db/schema";
import { clip, firstLine, httpUrl } from "./text";
import type { Evidence, Facts, Portfolio, Provider } from "./types";

// When sources disagree, the most deliberate one wins.
const TRUST: Provider[] = ["linkedin", "github", "feed", "gmail", "facebook", "note"];

function mergeFacts(all: { provider: Provider; facts: Facts }[]): Facts {
  const sorted = [...all].sort((a, b) => TRUST.indexOf(a.provider) - TRUST.indexOf(b.provider)).map((s) => s.facts);
  const first = <K extends keyof Facts>(k: K) => sorted.find((f) => f[k])?.[k];
  const seen = new Set<string>();
  return {
    name: first("name"), headline: first("headline"), summary: first("summary"), location: first("location"),
    skills: sorted.flatMap((f) => f.skills ?? []).filter((s) => !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase())),
    experience: sorted.flatMap((f) => f.experience ?? []),
    education: sorted.flatMap((f) => f.education ?? []),
    links: [...new Map(sorted.flatMap((f) => f.links ?? []).filter((l) => httpUrl(l.url)).map((l) => [l.url, l])).values()],
  };
}

/** What visitors may see about a source. Email subjects are private, so they never appear. */
function evidence(a: Activity): Evidence {
  const date = a.occurredAt.getTime() ? a.occurredAt.toISOString() : null;
  if (a.provider === "gmail") return { provider: "gmail", title: "Email confirmation", url: null, date };
  return { provider: a.provider, title: clip(a.title, 120), url: httpUrl(a.url), date };
}

/** With `mustSucceed`, a failed AI request is an error. Otherwise the person still gets a page, in their own words. */
export async function buildPortfolio(user: { id: string; name: string }, mustSucceed: boolean): Promise<{ portfolio: Portfolio; usedAi: boolean }> {
  const [sources, recent, solid] = await Promise.all([
    db.query.source.findMany({ where: eq(schema.source.userId, user.id) }),
    db.query.activity.findMany({
      where: and(eq(schema.activity.userId, user.id), eq(schema.activity.hidden, false)),
      orderBy: desc(schema.activity.occurredAt), limit: 120,
    }),
    // Older projects and certificates matter as much as last week's posts.
    db.query.activity.findMany({
      where: (t, { and, eq, inArray }) => and(eq(t.userId, user.id), eq(t.hidden, false), inArray(t.kind, ["project", "certificate"])),
      orderBy: desc(schema.activity.occurredAt), limit: 60,
    }),
  ]);
  const activities = [...new Map([...solid, ...recent].map((a) => [a.id, a])).values()];
  const facts = mergeFacts(sources);
  const name = facts.name ?? user.name;
  const base = {
    name, location: facts.location ?? "", experience: facts.experience ?? [], education: facts.education ?? [], links: facts.links ?? [],
  };

  let note: string | undefined;
  const d = aiReady() ? await draftPortfolio(user.id, name, facts, activities).catch((e) => {
    if (mustSucceed || !(e instanceof UserError)) throw e;
    note = e.message;
    return null;
  }) : null;
  if (d) {
    return {
      usedAi: true,
      portfolio: {
        ...base, headline: d.headline, bio: d.bio,
        skills: d.skills.map((s) => ({ name: s.name, evidence: s.from.slice(0, 4).map(evidence) })),
        projects: d.projects.map((p) => ({ title: p.title, description: p.description, url: evidence(p.from[0]).url, evidence: p.from.slice(0, 4).map(evidence) })),
        highlights: d.highlights.map((h) => ({ title: h.title, detail: h.detail, date: evidence(h.from[0]).date, evidence: h.from.slice(0, 4).map(evidence) })),
      },
    };
  }

  // Without AI, lay out the person's own words as they are.
  const oneParagraph = (a: Activity) => clip(a.body.split("\n").find((l) => l.trim() && !/^(README|Main language|Topics|Stars):/.test(l)) ?? "", 240);
  const mentions = (skill: string) => {
    const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^\\p{L}\\p{N}])`, "iu");
    return activities.filter((a) => pattern.test(`${a.title}\n${a.body}`)).slice(0, 4).map(evidence);
  };
  const stars = (a: Activity) => Number(a.body.match(/^Stars: (\d+)$/m)?.[1] ?? 0);
  return {
    usedAi: false,
    portfolio: {
      ...base, note,
      headline: facts.headline ?? "",
      bio: facts.summary ?? "",
      skills: (facts.skills ?? []).map((s) => ({ name: s, evidence: mentions(s) })).sort((a, b) => b.evidence.length - a.evidence.length).slice(0, 14),
      projects: activities.filter((a) => a.kind === "project").sort((a, b) => stars(b) - stars(a) || +b.occurredAt - +a.occurredAt).slice(0, 6)
        .map((a) => ({ title: a.title, description: oneParagraph(a), url: httpUrl(a.url), evidence: [evidence(a)] })),
      highlights: activities.filter((a) => a.provider !== "gmail" && ["certificate", "release", "contribution"].includes(a.kind)).slice(0, 6)
        .map((a) => ({ title: a.title, detail: firstLine(a.body, 160), date: evidence(a).date, evidence: [evidence(a)] })),
    },
  };
}
