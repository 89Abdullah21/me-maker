import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { mkdirSync } from "node:fs";
import { Pool } from "pg";
import * as schema from "./schema";

type Db = NodePgDatabase<typeof schema>;

// One connection per process, even when Next loads this module more than once.
const store = globalThis as unknown as { __db?: Db };

function connect(): Db {
  const url = process.env.DATABASE_URL;
  if (url) {
    const pool = new Pool({ connectionString: url, max: 5 });
    attachDatabasePool(pool);
    return drizzlePg(pool, { schema });
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. Add a Postgres database to this Vercel project and redeploy.");
  }
  // No database configured: keep a real Postgres in the project folder.
  // Loaded here and not at the top, so the live site never spends time on it.
  const { PGlite } = require("@electric-sql/pglite") as typeof import("@electric-sql/pglite");
  const { drizzle: drizzleLite } = require("drizzle-orm/pglite") as typeof import("drizzle-orm/pglite");
  mkdirSync(".data", { recursive: true });
  return drizzleLite(new PGlite(".data/pg"), { schema }) as unknown as Db;
}

/** Connects on first use, so pages that need no data work without a database. */
export const db = new Proxy({} as Db, {
  get(_, key) {
    const real = (store.__db ??= connect());
    const value = Reflect.get(real, key);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
