import type { Metadata } from "next";
import { asc, count, eq } from "drizzle-orm";
import { Sources } from "@/components/sources";
import { requireProfile } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { oauthConfig } from "@/lib/sources/oauth";
import { providerName, type Provider } from "@/lib/types";

export const metadata: Metadata = { title: "Sources" };
export const maxDuration = 120;

const problems: Record<string, string> = {
  setup: "That connection isn’t set up on this site yet.",
  cancelled: "Nothing was connected. You can try again any time.",
  expired: "That took a little too long. Try connecting again.",
  refused: "The other site refused access. Try connecting again.",
};

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; connected?: string }> }) {
  const { user } = await requireProfile();
  const q = await searchParams;
  const [sources, counts] = await Promise.all([
    db.query.source.findMany({ where: eq(schema.source.userId, user.id), orderBy: asc(schema.source.createdAt) }),
    db.select({ id: schema.activity.sourceId, n: count() }).from(schema.activity).where(eq(schema.activity.userId, user.id)).groupBy(schema.activity.sourceId),
  ]);
  const connected = q.connected && Object.hasOwn(providerName, q.connected) ? providerName[q.connected as Provider] : null;
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">Sources</h1>
      <p className="mt-4 max-w-2xl text-lg text-soft">Connect as many as you like. Disconnecting one deletes the activity read from it. Your portfolio keeps its text until you rebuild it.</p>
      <Sources
        notice={connected ? { ok: true, text: `${connected} is connected.` } : q.error ? { ok: false, text: problems[q.error] ?? problems.refused } : null}
        oauth={{ github: Boolean(oauthConfig("github")), gmail: Boolean(oauthConfig("gmail")), linkedin: Boolean(oauthConfig("linkedin")) }}
        connected={sources.map((s) => ({
          id: s.id, provider: s.provider, label: s.label, mode: s.mode, error: s.lastError,
          synced: s.lastSyncedAt?.toISOString() ?? null, items: counts.find((c) => c.id === s.id)?.n ?? 0,
        }))}
      />
    </>
  );
}
