import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { requireProfile } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { day } from "@/lib/text";

export const metadata: Metadata = { title: "Writing" };

export default async function Page() {
  const { user, profile } = await requireProfile();
  const posts = await db.query.post.findMany({ where: eq(schema.post.userId, user.id), orderBy: desc(schema.post.createdAt) });
  const mode = {
    off: "Articles are only written when you ask.",
    draft: "New activity is checked daily, and anything worth telling arrives here as a draft.",
    publish: "New activity is checked daily. Finished articles are published, and ones with open questions wait here.",
  }[profile.autopilot];
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">Writing</h1>
      <p className="mt-4 text-lg text-soft">{mode} <Link className="btn-text min-h-0" href="/dashboard/settings">Change</Link></p>
      {posts.length === 0 ? (
        <div className="mt-12 border-t border-ink pt-6">
          <p className="text-lg">No articles yet. Pick something from your activity, or type what you did today.</p>
          <Link className="btn-pen mt-5" href="/dashboard">Go to activity</Link>
        </div>
      ) : (
        <ul className="mt-10 divide-y divide-line border-t border-ink">
          {posts.map((p) => {
            const open = p.gaps.filter((g) => !g.answer).length;
            return (
              <li key={p.id}>
                <Link href={`/dashboard/writing/${p.id}`} className="group block py-6">
                  <h2 className="text-2xl leading-tight font-bold tracking-tight group-hover:underline">{p.title}</h2>
                  <p className="mt-2 max-w-3xl text-soft">{p.summary}</p>
                  <p className="mt-2 text-sm font-semibold">
                    {p.status === "published" ? `Published ${day(p.publishedAt)}` : `Draft from ${day(p.createdAt)}`}
                    {p.status === "draft" && open > 0 && `, ${open} open question${open > 1 ? "s" : ""}`}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
