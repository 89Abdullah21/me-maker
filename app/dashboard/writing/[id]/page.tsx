import type { Metadata } from "next";
import { and, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PostEditor } from "@/components/post-editor";
import { aiReady } from "@/lib/ai";
import { requireProfile } from "@/lib/auth";
import { db, schema } from "@/lib/db";

export const metadata: Metadata = { title: "Edit article" };
export const maxDuration = 300;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { user, profile } = await requireProfile();
  const post = await db.query.post.findFirst({ where: and(eq(schema.post.id, (await params).id), eq(schema.post.userId, user.id)) });
  if (!post) notFound();
  const from = post.activityIds.length
    ? await db.query.activity.findMany({ where: and(eq(schema.activity.userId, user.id), inArray(schema.activity.id, post.activityIds)) }) : [];
  return (
    <PostEditor
      post={{ id: post.id, title: post.title, summary: post.summary, body: post.body, tags: post.tags, gaps: post.gaps, status: post.status }}
      href={`/@${profile.handle}/${post.slug}`} ai={aiReady()}
      from={from.map((a) => ({ provider: a.provider, title: a.title, url: a.url, date: a.occurredAt.getTime() ? a.occurredAt.toISOString() : null }))}
    />
  );
}
