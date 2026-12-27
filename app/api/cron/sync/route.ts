import { timingSafeEqual } from "node:crypto";
import { asc, eq, sql } from "drizzle-orm";
import { aiReady } from "@/lib/ai";
import { db, schema } from "@/lib/db";
import { runAutopilot } from "@/lib/posts";
import { refreshPublic } from "@/lib/public";
import { syncUser } from "@/lib/sync";

export const maxDuration = 300;

function allowed(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

/** Runs daily (see vercel.json): re-reads live sources, then lets autopilot write. */
export async function GET(req: Request) {
  if (!allowed(req)) return new Response("Unauthorized", { status: 401 });
  const stopAt = Date.now() + 200_000;

  // Whoever has waited longest goes first, so a busy day never starves the same people.
  const lastSync = db.select({ userId: schema.source.userId, at: sql<Date | null>`min(${schema.source.lastSyncedAt})`.as("at") })
    .from(schema.source).where(eq(schema.source.mode, "live")).groupBy(schema.source.userId).as("last_sync");
  const queue = await db.select({ user: schema.user, profile: schema.profile })
    .from(schema.profile)
    .innerJoin(schema.user, eq(schema.user.id, schema.profile.userId))
    .leftJoin(lastSync, eq(lastSync.userId, schema.user.id))
    .orderBy(sql`${lastSync.at} asc nulls first`, asc(schema.user.createdAt));

  const result = { people: 0, added: 0, articles: 0, errors: 0, skipped: 0 };
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      if (Date.now() > stopAt) { result.skipped++; continue; }
      try {
        const synced = await syncUser(next.user.id);
        result.people++;
        result.added += synced.added;
        if (aiReady() && (await runAutopilot(next.user, next.profile))) result.articles++;
      } catch (e) {
        result.errors++;
        console.error("Daily sync failed for one person:", e);
      }
    }
  }));
  // Autopilot may have published something.
  if (result.articles) refreshPublic();
  return Response.json(result);
}
