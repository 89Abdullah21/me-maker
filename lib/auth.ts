import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "./db";
import { slugify } from "./text";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || undefined,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  user: { deleteUser: { enabled: true } },
  rateLimit: { storage: "database" },
  plugins: [nextCookies()],
});

export const getUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
});

export async function requireUser() {
  const user = await getUser();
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
