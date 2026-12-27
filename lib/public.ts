import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cache } from "react";
import { db, schema } from "./db";

function decode(s: string) {
  try { return decodeURIComponent(s); } catch { return s; }
}

/** Finds the page behind /@handle. */
export const findPerson = cache(async (segment: string) => {
  const raw = decode(segment);
  if (!raw.startsWith("@")) return null;
  const profile = await db.query.profile.findFirst({ where: eq(schema.profile.handle, raw.slice(1).toLowerCase()) });
  if (!profile) return null;
  const owner = await db.query.user.findFirst({ where: eq(schema.user.id, profile.userId), columns: { name: true } });
  return { profile, name: profile.portfolio?.name || owner?.name || profile.handle };
});

/**
 * Public pages and articles are kept in a cache so visitors get them instantly.
 * Call this after anything that changes what visitors see. It clears every public page, which keeps it simple and never leaves a private page visible.
 */
export function refreshPublic() {
  revalidatePath("/[handle]", "layout");
}

export const publishedPosts = cache((userId: string, limit = 50) => db.query.post.findMany({
  where: and(eq(schema.post.userId, userId), eq(schema.post.status, "published")), orderBy: desc(schema.post.publishedAt), limit,
}));

export const findPost = cache((userId: string, slug: string) => db.query.post.findFirst({
  where: and(eq(schema.post.userId, userId), eq(schema.post.slug, decode(slug)), eq(schema.post.status, "published")),
}));
