import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { open, seal } from "./crypto";
import { db, schema } from "./db";
import type { Source } from "./db/schema";
import { readFeed } from "./sources/feed";
import { readGithub } from "./sources/github";
import { readGmail } from "./sources/gmail";
import { fetchLinkedIn } from "./sources/linkedin";
import { requestTokens, type OAuthProvider } from "./sources/oauth";
import type { Facts, NewActivity, Provider } from "./types";

export async function saveSource(input: {
  userId: string; provider: Provider; label: string; mode: "live" | "import"; facts?: Facts;
  accessToken?: string | null; refreshToken?: string | null; tokenExpiresAt?: Date | null;
}) {
  const values = {
    ...input,
    accessToken: input.accessToken ? seal(input.accessToken) : null,
    refreshToken: input.refreshToken ? seal(input.refreshToken) : null,
  };
  const { userId: _u, provider: _p, label: _l, ...changes } = values;
  const [row] = await db.insert(schema.source).values(values)
    .onConflictDoUpdate({ target: [schema.source.userId, schema.source.provider, schema.source.label], set: { ...changes, lastError: null } })
    .returning();
  return row;
}

/** Adds new items and refreshes known ones. Returns how many were new. */
export async function saveActivities(source: Pick<Source, "id" | "userId" | "provider">, items: NewActivity[]) {
  // Postgres rejects an upsert that touches one row twice, so drop repeats first.
  const unique = [...new Map(items.map((i) => [i.externalId, i])).values()];
  let added = 0;
  for (let i = 0; i < unique.length; i += 100) {
    const rows = await db.insert(schema.activity)
      .values(unique.slice(i, i + 100).map((a) => ({ ...a, userId: source.userId, sourceId: source.id, provider: source.provider })))
      .onConflictDoUpdate({
        target: [schema.activity.userId, schema.activity.provider, schema.activity.externalId],
        set: { title: sql`excluded.title`, body: sql`excluded.body`, url: sql`excluded.url`, sourceId: sql`excluded.source_id` },
      })
      .returning({ isNew: sql<boolean>`(xmax = 0)` });
    added += rows.filter((r) => r.isNew).length;
  }
  return added;
}

async function freshToken(source: Source) {
  if (!source.accessToken) return null;
  const expired = source.tokenExpiresAt && source.tokenExpiresAt.getTime() < Date.now() + 60_000;
  if (!expired) return open(source.accessToken);
  if (!source.refreshToken) throw new Error("Access has expired. Reconnect this source.");
  const refresh = open(source.refreshToken);
  const t = await requestTokens(source.provider as OAuthProvider, { grant_type: "refresh_token", refresh_token: refresh });
  await db.update(schema.source)
    .set({ accessToken: seal(t.accessToken), refreshToken: seal(t.refreshToken ?? refresh), tokenExpiresAt: t.expiresAt })
    .where(eq(schema.source.id, source.id));
  return t.accessToken;
}

export async function syncSource(source: Source): Promise<{ added: number; error?: string }> {
  try {
    const token = await freshToken(source);
    let facts = source.facts;
    let activities: NewActivity[] = [];
    if (source.provider === "github") ({ facts, activities } = await readGithub(source.label, token));
    else if (source.provider === "feed") ({ facts, activities } = await readFeed(source.label));
    else if (source.provider === "gmail" && token) activities = await readGmail(token);
    else if (source.provider === "linkedin" && token) ({ facts, activities } = await fetchLinkedIn(token));
    const added = await saveActivities(source, activities);
    await db.update(schema.source).set({ facts, lastSyncedAt: new Date(), lastError: null }).where(eq(schema.source.id, source.id));
    return { added };
  } catch (e) {
    const error = e instanceof Error ? e.message : "This source could not be read.";
    await db.update(schema.source).set({ lastError: error, lastSyncedAt: new Date() }).where(eq(schema.source.id, source.id));
    return { added: 0, error };
  }
}

/** With a cooldown, sources read more recently than that are left alone. */
export async function syncUser(userId: string, cooldownMs = 0) {
  const live = await db.query.source.findMany({ where: and(eq(schema.source.userId, userId), eq(schema.source.mode, "live")) });
  const sources = live.filter((s) => !s.lastSyncedAt || Date.now() - s.lastSyncedAt.getTime() >= cooldownMs);
  const results = await Promise.all(sources.map(syncSource));
  return { added: results.reduce((n, r) => n + r.added, 0), failed: results.filter((r) => r.error).length, total: sources.length };
}
