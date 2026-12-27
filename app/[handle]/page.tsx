import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SourceIcon } from "@/components/glyph";
import { Basis, Sourced } from "@/components/ui";
import { findPerson, mayView, publishedPosts } from "@/lib/public";
import { site } from "@/lib/site";
import { day, httpUrl } from "@/lib/text";

type Props = { params: Promise<{ handle: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const person = await findPerson((await params).handle);
  if (!person?.profile.portfolio || !(await mayView(person.profile))) return { title: "Not found", robots: { index: false } };
  const { headline, bio } = person.profile.portfolio;
  const path = `/@${person.profile.handle}`;
  return {
    title: { absolute: headline ? `${person.name}, ${headline}` : person.name },
    description: bio.slice(0, 200) || headline,
    alternates: { canonical: path, types: { "application/rss+xml": `${path}/feed.xml` } },
    robots: person.profile.published ? undefined : { index: false },
  };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-6 border-t border-[var(--rule)] py-10 sm:py-14 md:grid-cols-[11rem_1fr]">
      <h2 className="text-xl font-bold tracking-tight">{title}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function Page({ params }: Props) {
  const person = await findPerson((await params).handle);
  const p = person?.profile.portfolio;
  if (!person || !p || !(await mayView(person.profile))) notFound();
  const posts = await publishedPosts(person.profile.userId);
  const path = `/@${person.profile.handle}`;
  const span = (start: string, end: string, open = "now") => [start, end || (start ? open : "")].filter(Boolean).join(" to ");
  const anySource = [...p.skills, ...p.projects, ...p.highlights].some((x) => x.evidence.length);

  return (
    <div data-theme={person.profile.theme} className="min-h-dvh">
      {!person.profile.published && (
        <p className="bg-[var(--feed)] px-5 py-2.5 text-center text-[15px] font-semibold text-ink">Preview. Only you can see this. <Link className="underline underline-offset-2" href="/dashboard/portfolio">Edit or publish</Link></p>
      )}
      <main>
        <header className="bg-[var(--band)] text-[var(--band-fg)]"><div className="mx-auto max-w-5xl px-5 pt-20 pb-14 sm:px-8 sm:pt-36 sm:pb-20">
          <h1 className="display text-[clamp(3rem,11vw,7.5rem)] break-words">{p.name}</h1>
          {p.headline && <p className="mt-6 max-w-3xl text-2xl leading-snug font-semibold sm:text-3xl">{p.headline}</p>}
          {p.bio && <p className="mt-7 max-w-2xl font-serif text-xl leading-[1.65] whitespace-pre-line">{p.bio}</p>}
          <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
            {p.location && <span>{p.location}</span>}
            {p.links.filter((l) => httpUrl(l.url)).map((l) => <a key={l.url} href={l.url} target="_blank" rel="me noopener noreferrer" className="font-semibold underline underline-offset-4">{l.label}</a>)}
          </p>
        </div></header>
        <div className="mx-auto max-w-5xl px-5 pt-4 sm:px-8 [&>section:first-child]:border-t-0">

        {p.skills.length > 0 && (
          <Section title="Skills">
            <ul className="flex flex-wrap gap-x-5 gap-y-3 text-xl font-semibold sm:text-2xl">
              {p.skills.map((s) => <li key={s.name}><Sourced evidence={s.evidence}>{s.name}</Sourced></li>)}
            </ul>
            {anySource && <p className="mt-6 text-[15px] text-[var(--quiet)]">Select anything highlighted to see what it’s based on.</p>}
          </Section>
        )}

        {p.projects.length > 0 && (
          <Section title="Work">
            <ul className="grid gap-4 sm:grid-cols-2">
              {p.projects.map((x, i) => (
                <li key={i} className={`flex min-h-64 flex-col rounded-3xl p-6 text-ink ${p.projects.length % 2 && i === 0 ? "sm:col-span-2" : ""}`} style={{ background: `var(--${x.evidence[0]?.provider ?? "note"})` }}>
                  <SourceIcon of={x.evidence[0]?.provider ?? "note"} className="size-12 rounded-2xl !bg-white" />
                  <h3 className="mt-auto pt-8 text-2xl leading-tight font-extrabold tracking-tight break-words">{x.title}</h3>
                  {x.description && <p className="mt-2 max-w-xl leading-relaxed">{x.description}</p>}
                  <Basis evidence={x.evidence} />
                </li>
              ))}
            </ul>
          </Section>
        )}

        {posts.length > 0 && (
          <Section title="Writing">
            <ul className="space-y-8">
              {posts.map((x) => (
                <li key={x.id}>
                  <Link href={`${path}/${x.slug}`} className="group block max-w-2xl">
                    <h3 className="text-2xl leading-tight font-bold tracking-tight group-hover:underline">{x.title}</h3>
                    <p className="mt-2 text-lg leading-relaxed">{x.summary}</p>
                    <p className="mt-1.5 text-[15px] text-[var(--quiet)]">{day(x.publishedAt)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {p.highlights.length > 0 && (
          <Section title="Highlights">
            <ul className="space-y-7">
              {p.highlights.map((h, i) => (
                <li key={i} className="grid gap-x-8 gap-y-1 sm:grid-cols-[1fr_7.5rem]">
                  <div><h3 className="text-xl leading-snug font-bold tracking-tight"><Sourced evidence={h.evidence}>{h.title}</Sourced></h3>{h.detail && <p className="mt-1.5 max-w-xl">{h.detail}</p>}</div>
                  <p className="text-[15px] text-[var(--quiet)] sm:text-right">{day(h.date)}</p>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {p.experience.length > 0 && (
          <Section title="Experience">
            <ul className="space-y-8">
              {p.experience.map((x, i) => (
                <li key={i}>
                  <h3 className="text-xl font-bold tracking-tight">{[x.role, x.org].filter(Boolean).join(", ")}</h3>
                  <p className="text-[15px] text-[var(--quiet)]">{span(x.start, x.end)}</p>
                  {x.description && <p className="mt-2 max-w-2xl leading-relaxed whitespace-pre-line">{x.description}</p>}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {p.education.length > 0 && (
          <Section title="Education">
            <ul className="space-y-5">
              {p.education.map((x, i) => (
                <li key={i}><h3 className="text-xl font-bold tracking-tight">{x.school}</h3><p>{x.degree}</p><p className="text-[15px] text-[var(--quiet)]">{span(x.start, x.end, "")}</p></li>
              ))}
            </ul>
          </Section>
        )}
        </div>
      </main>
      <footer className="mx-auto max-w-5xl px-5 pt-6 pb-12 text-[15px] text-[var(--quiet)] sm:px-8">Made with <Link href="/" className="font-semibold underline underline-offset-4">{site.name}</Link></footer>
    </div>
  );
}
