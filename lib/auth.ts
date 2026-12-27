import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { db, schema } from "./db";
import { refreshPublic } from "./public";
import { missingSettings } from "./setup";
import { slugify } from "./text";

const create = () => betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || undefined,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  // A deleted account's public page must not stay in the cache.
  user: { deleteUser: { enabled: true, afterDelete: async () => refreshPublic() } },
  // Most requests then read the session from a signed cookie instead of asking the database.
  session: { cookieCache: { enabled: true, maxAge: 5 * 60 } },
  rateLimit: { storage: "database" },
  plugins: [nextCookies()],
});

let instance: ReturnType<typeof create> | undefined;
/** Created on first use: Better Auth throws without a secret, which would take down every page importing this file. */
export const auth = () => (instance ??= create());

export const getUser = cache(async () => {
  const session = await auth().api.getSession({ headers: await headers() });
  return session?.user ?? null;
});

export async function requireUser() {
  // Decide per request. Otherwise a build without settings would save the redirect below as a static page.
  await connection();
  // The sign-in page explains what is missing.
  const user = missingSettings().length ? null : await getUser();
  if (!user) redirect("/sign-in");
  return user;
}

/** The signed-in person and their profile, created on first visit. */
export const requireProfile = cache(async () => {
  const user = await requireUser();
  const find = () => db.query.profile.findFirst({ where: eq(schema.profile.userId, user.id) });
  let profile = await find();
  for (let attempt = 0; !profile && attempt < 5; attempt++) {
    const base = slugify(user.name).replace(/[^a-z0-9-]/g, "").replace(/^-+|-+$/g, "").slice(0, 22);
    const suffix = attempt || base.length < 3 ? `-${Math.random().toString(36).slice(2, 7)}` : "";
    await db.insert(schema.profile)
      .values({ userId: user.id, handle: `${base || "me"}${suffix}` })
      .onConflictDoNothing();
    profile = await find();
  }
  if (!profile) throw new Error("Could not create a profile.");
  return { user, profile };
});
