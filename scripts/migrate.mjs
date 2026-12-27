// Runs before `next build` on Vercel. Applies any new files in /drizzle.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.warn("DATABASE_URL is not set: skipping migrations. Sign-up will not work until you add a Postgres database.");
  process.exit(0);
}
const pool = new pg.Pool({ connectionString: url, max: 1 });
await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
await pool.end();
console.log("Database is up to date.");
