/** Creates the local database tables on startup. In production, scripts/migrate.mjs does this at build time. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.DATABASE_URL || process.env.VERCEL) return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { db } = await import("./lib/db");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  await migrate(db as never, { migrationsFolder: "./drizzle" });
}
