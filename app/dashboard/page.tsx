import { count, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { ActivityList, Capture } from "@/components/activity";
import { aiReady } from "@/lib/ai";
import { requireProfile } from "@/lib/auth";
import { db, schema } from "@/lib/db";

export const maxDuration = 300;

export default async function Page({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const { user, profile } = await requireProfile();
  const limit = (await searchParams).all ? 1000 : 40;
  const [activities, [total], drafts, sources] = await Promise.all([
    db.query.activity.findMany({ where: eq(schema.activity.userId, user.id), orderBy: desc(schema.activity.occurredAt), limit }),
    db.select({ n: count() }).from(schema.activity).where(eq(schema.activity.userId, user.id)),
    db.query.post.findMany({
      where: (p, { and, eq }) => and(eq(p.userId, user.id), eq(p.status, "draft")), orderBy: desc(schema.post.createdAt), limit: 3,
      columns: { id: true, title: true, gaps: true },
    }),
    db.query.source.findMany({ where: eq(schema.source.userId, user.id), columns: { id: true, mode: true } }),
  ]);

  const next = !sources.length && !activities.length
    ? { text: "Connect a source, and your work so far will fill this page.", href: "/dashboard/sources", label: "Connect a source" }
    : !profile.portfolio
      ? { text: "There’s enough here to build your portfolio.", href: "/dashboard/portfolio", label: "Build it" }
      : !profile.published
        ? { text: "Your portfolio is ready, and only you can see it.", href: "/dashboard/portfolio", label: "Review and publish" }
        : null;

  return (
    <>
      <section className="rounded-3xl p-5 sm:p-9" style={{ background: "var(--note)" }}>
        <h1 className="display mb-6 text-4xl sm:text-6xl">What did you do today?</h1>
        <Capture canWrite={aiReady()} />
      </section>

      {next && (
        <p className="mt-5 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-3xl bg-pen px-5 py-5 text-lg font-semibold text-white sm:px-9">
          {next.text} <Link className="btn bg-white text-ink hover:bg-[var(--feed)]" href={next.href}>{next.label}</Link>
        </p>
      )}

      {drafts.length > 0 && (
        <section className="panel mt-5">
          <h2 className="text-xl font-bold tracking-tight">Drafts waiting for you</h2>
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {drafts.map((d) => {
              const open = d.gaps.filter((g) => !g.answer).length;
              return (
                <li key={d.id}>
                  <Link href={`/dashboard/writing/${d.id}`} className="flex flex-wrap items-baseline justify-between gap-x-6 py-3.5 hover:underline">
                    <span className="font-serif text-lg">{d.title}</span>
                    <span className="hint">{open ? `${open} question${open > 1 ? "s" : ""} for you` : "Ready to read"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <ActivityList
        items={activities.map((a) => ({ id: a.id, provider: a.provider, kind: a.kind, title: a.title, body: a.body, url: a.url, hidden: a.hidden, date: a.occurredAt.getTime() ? a.occurredAt.toISOString() : null }))}
        canWrite={aiReady()} canRefresh={sources.some((s) => s.mode === "live")} total={total.n}
      />
    </>
  );
}
