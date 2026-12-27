import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { site } from "@/lib/site";
import { day, httpUrl } from "@/lib/text";
import { providerName, type Evidence, type Portfolio, type Provider, type Theme } from "@/lib/types";
import { Glyph, SourceIcon } from "./glyph";
import { Basis, EvidenceList, Sourced } from "./ui";

type Article = { id: string; slug: string; title: string; summary: string; publishedAt: Date | null };

// Colours that stay visible on every hero background, in every look.
const TILES: Provider[] = ["linkedin", "github", "gmail", "facebook"];
const TURNS = [-3, 2.5, 2, -2.5];

function initials(name: string) {
  const letters = name.trim().split(/\s+/).map((w) => Array.from(w)[0]).filter((c) => c && /[\p{L}\p{N}]/u.test(c));
  return (letters.length > 1 ? letters[0] + letters[letters.length - 1] : (letters[0] ?? "")).toUpperCase();
}

function Arrow({ className = "size-4" }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M7 17 17 7M8 7h9v9" /></svg>;
}

function Pin() {
  return <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 21s-6.500-5.700-6.500-10.500a6.500 6.500 0 0 1 13 0C18.500 15.300 12 21 12 21z" /><circle cx="12" cy="10.500" r="2.200" /></svg>;
}

/** A skill in its source's colour. Opening it shows the evidence under its row, so nothing runs off a narrow screen. */
function Skill({ name, evidence }: { name: string; evidence: Evidence[] }) {
  const shape = "inline-flex min-h-12 items-center gap-2.5 rounded-full px-5 text-lg font-semibold sm:text-xl";
  if (!evidence.length) return <span className={`${shape} border-2 border-[var(--rule)]`}>{name}</span>;
  const from = evidence[0].provider;
  return (
    <details name="skill" className="group">
      <summary className={`${shape} list-none text-ink transition-transform hover:-translate-y-0.5 group-open:shadow-[0_0_0_3px_var(--fg)] [&::-webkit-details-marker]:hidden`} style={{ background: `var(--${from})` }}>
        <Glyph of={from} className="size-5" />{name}
      </summary>
      <div className="absolute left-0 z-20 mt-3 w-full max-w-md rounded-2xl bg-ink p-5 text-sm text-white shadow-xl"><EvidenceList evidence={evidence} /></div>
    </details>
  );
}

/** A portfolio page as visitors see it. `preview` adds the banner only its owner gets. */
export function PortfolioView({ portfolio: p, theme, posts, path, preview = false }: {
  portfolio: Portfolio; theme: Theme; posts: Article[]; path: string; preview?: boolean;
}) {
  const span = (start: string, end: string, open = "now") => [start, end || (start ? open : "")].filter(Boolean).join(" to ");
  const links = p.links.filter((l) => httpUrl(l.url));
  const sources = [...new Set([...p.skills, ...p.projects, ...p.highlights].flatMap((x) => x.evidence.map((e) => e.provider)))];
  const count = (n: number, one: string, many: string) => ({ n, label: n === 1 ? one : many });
  const stats = [
    count(p.projects.length, "Project", "Projects"), count(posts.length, "Article", "Articles"),
    count(p.skills.length, "Skill", "Skills"), count(p.highlights.length, "Highlight", "Highlights"),
    count(p.experience.length, "Role", "Roles"),
  ].filter((s) => s.n > 0).slice(0, 4);
  const [latest, ...older] = posts;
  const card = "rounded-3xl border border-[var(--rule)] bg-[var(--card)] p-6 sm:p-7";

  // Only sections with something in them are shown, and the menu lists exactly those.
  const sections: { id: string; title: string; aside?: string; body: ReactNode }[] = [];

  if (p.bio) sections.push({
    id: "about", title: "About",
    body: (
      <div className="grid gap-10 lg:grid-cols-[1.500fr_1fr] lg:gap-16">
        <p className="font-serif text-2xl leading-[1.6] whitespace-pre-line sm:text-[1.75rem]">{p.bio}</p>
        {(p.location || sources.length > 0 || links.length > 0) && (
          <dl className={`${card} h-fit space-y-6`}>
            {p.location && <div><dt className="text-[15px] font-semibold text-[var(--quiet)]">Based in</dt><dd className="mt-1.5 flex items-center gap-2 text-lg font-semibold"><Pin />{p.location}</dd></div>}
            {links.length > 0 && (
              <div><dt className="text-[15px] font-semibold text-[var(--quiet)]">Find me on</dt>
                <dd className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1.5">{links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="me noopener noreferrer" className="inline-flex min-h-9 items-center gap-1 text-lg font-semibold underline underline-offset-4">{l.label}<Arrow /></a>)}</dd>
              </div>
            )}
            {sources.length > 0 && (
              <div><dt className="text-[15px] font-semibold text-[var(--quiet)]">This page is built from</dt>
                <dd className="mt-2.5 flex flex-wrap gap-2">{sources.map((s) => <span key={s} className="inline-flex items-center gap-2 rounded-full py-1 pr-3.5 pl-1 text-[15px] font-semibold text-ink" style={{ background: `var(--${s})` }}><SourceIcon of={s} className="size-7 rounded-full !bg-white" />{providerName[s]}</span>)}</dd>
              </div>
            )}
          </dl>
        )}
      </div>
    ),
  });

  if (p.skills.length) sections.push({
    id: "skills", title: "Skills",
    body: (
      <>
        <ul className="relative flex flex-wrap gap-3">{p.skills.map((s) => <li key={s.name}><Skill {...s} /></li>)}</ul>
        {p.skills.some((s) => s.evidence.length) && <p className="mt-8 text-[15px] text-[var(--quiet)]">Select a coloured skill to see what it’s based on.</p>}
      </>
    ),
  });

  if (p.projects.length) sections.push({
    id: "work", title: "Work", aside: `${p.projects.length} ${p.projects.length === 1 ? "project" : "projects"}`,
    body: (
      <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        {p.projects.map((x, i) => {
          const from = x.evidence[0]?.provider ?? "note";
          return (
            <li key={i} className={`flex min-h-72 flex-col rounded-3xl p-6 text-ink transition-transform duration-200 hover:-translate-y-1 sm:p-8 ${p.projects.length % 2 && i === 0 ? "sm:col-span-2" : ""}`} style={{ background: `var(--${from})` }}>
              <div className="flex items-start justify-between gap-4">
                <SourceIcon of={from} className="size-12 rounded-2xl !bg-white" />
                <span aria-hidden className="display text-5xl text-ink/25">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <h3 className="mt-auto pt-10 text-2xl leading-tight font-extrabold tracking-tight break-words sm:text-3xl">{x.title}</h3>
              {x.description && <p className="mt-3 max-w-xl text-lg leading-relaxed">{x.description}</p>}
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 [&>details]:mt-0">
                {x.url && <a href={x.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-ink px-5 text-[15px] font-semibold text-white">Open<Arrow /></a>}
                <Basis evidence={x.evidence} />
              </div>
            </li>
          );
        })}
      </ul>
    ),
  });

  if (latest) sections.push({
    id: "writing", title: "Writing", aside: `${posts.length} ${posts.length === 1 ? "article" : "articles"}`,
    body: (
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
        <Link href={`${path}/${latest.slug}`} className="group flex min-h-72 flex-col rounded-3xl bg-[var(--band)] p-6 text-[var(--band-fg)] transition-transform duration-200 hover:-translate-y-1 sm:p-9 lg:col-span-2">
          <p className="font-semibold">Latest, {day(latest.publishedAt)}</p>
          <h3 className="display mt-auto max-w-3xl pt-10 text-3xl break-words group-hover:underline sm:text-5xl">{latest.title}</h3>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed">{latest.summary}</p>
          <p className="mt-6 inline-flex items-center gap-1.5 font-semibold">Read the article<Arrow /></p>
        </Link>
        {older.map((x) => (
          <Link key={x.id} href={`${path}/${x.slug}`} className={`${card} group flex flex-col transition-transform duration-200 hover:-translate-y-1`}>
            <p className="text-[15px] font-semibold text-[var(--quiet)]">{day(x.publishedAt)}</p>
            <h3 className="mt-3 text-2xl leading-tight font-bold tracking-tight break-words group-hover:underline">{x.title}</h3>
            <p className="mt-2.5 text-lg leading-relaxed">{x.summary}</p>
            <p className="mt-auto inline-flex items-center gap-1.5 pt-6 font-semibold">Read<Arrow /></p>
          </Link>
        ))}
      </div>
    ),
  });

  if (p.highlights.length) sections.push({
    id: "highlights", title: "Highlights",
    body: (
      <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        {p.highlights.map((h, i) => (
          <li key={i} className={card}>
            <div className="flex items-center justify-between gap-3">
              <SourceIcon of={h.evidence[0]?.provider ?? "note"} className="size-11 rounded-2xl" />
              <p className="text-[15px] font-semibold text-[var(--quiet)]">{day(h.date)}</p>
            </div>
            <h3 className="mt-6 text-xl leading-snug font-bold tracking-tight"><Sourced evidence={h.evidence}>{h.title}</Sourced></h3>
            {h.detail && <p className="mt-2.5 leading-relaxed">{h.detail}</p>}
          </li>
        ))}
      </ul>
    ),
  });

  if (p.experience.length || p.education.length) sections.push({
    id: "experience", title: p.experience.length ? "Experience" : "Education",
    body: (
      <>
        {p.experience.length > 0 && (
          <ol className="ml-2 border-l-2 border-[var(--rule)]">
            {p.experience.map((x, i) => (
              <li key={i} className="relative grid gap-x-10 gap-y-1 pb-12 pl-8 last:pb-0 md:grid-cols-[13rem_1fr] md:pl-10">
                <span aria-hidden className="absolute top-1.5 -left-[9px] size-4 rounded-full border-2 border-[var(--fg)] bg-[var(--feed)]" />
                <p className="font-semibold text-[var(--quiet)]">{span(x.start, x.end)}</p>
                <div>
                  <h3 className="text-2xl leading-tight font-bold tracking-tight">{x.role || x.org}</h3>
                  {x.role && x.org && <p className="mt-1 text-lg font-semibold">{x.org}</p>}
                  {x.description && <p className="mt-3 max-w-2xl leading-relaxed whitespace-pre-line">{x.description}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
        {p.education.length > 0 && (
          <>
            {p.experience.length > 0 && <h3 className="display mt-16 mb-8 text-3xl sm:text-4xl">Education</h3>}
            <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
              {p.education.map((x, i) => (
                <li key={i} className={card}>
                  <p className="text-[15px] font-semibold text-[var(--quiet)]">{span(x.start, x.end, "")}</p>
                  <h4 className="mt-2 text-xl font-bold tracking-tight">{x.school}</h4>
                  {x.degree && <p className="mt-1 text-lg">{x.degree}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    ),
  });

  // The hero points at the most concrete thing on the page.
  const next = sections.find((s) => s.id === "work") ?? sections.find((s) => s.id === "writing") ?? sections[0];
  const invite: Record<string, string> = { about: "About me", skills: "See my skills", work: "See my work", writing: "Read my writing", highlights: "See highlights", experience: "See my experience" };
  const pill = "inline-flex min-h-12 items-center gap-2 rounded-full px-6 font-semibold transition-colors";
  return (
    <div id="top" data-theme={theme} className="min-h-dvh overflow-x-clip">
      {preview && (
        <p className="bg-[var(--feed)] px-5 py-2.5 text-center text-[15px] font-semibold text-ink">Preview. Only you can see this. <Link className="underline underline-offset-2" href="/dashboard/portfolio">Edit or publish</Link></p>
      )}

      <header className="sticky top-0 z-30 border-b border-[var(--band-fg)]/15 bg-[var(--band)] text-[var(--band-fg)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <a href="#top" className="flex min-w-0 items-center gap-3 font-extrabold tracking-tight">
            <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--band-fg)] text-sm text-[var(--band)]">{initials(p.name)}</span>
            <span className="truncate text-lg">{p.name}</span>
          </a>
          <nav aria-label="Sections" className="hidden items-center gap-6 text-[15px] font-semibold lg:flex">
            {sections.map((s) => <a key={s.id} href={`#${s.id}`} className="underline-offset-4 hover:underline">{s.title}</a>)}
          </nav>
          {links.length > 0 && <a href="#contact" className="inline-flex min-h-10 shrink-0 items-center rounded-full bg-[var(--band-fg)] px-4 text-[15px] font-semibold text-[var(--band)]">Get in touch</a>}
        </div>
      </header>

      <main>
        <section className="bg-[var(--band)] text-[var(--band-fg)]">
          <div className={`mx-auto grid max-w-6xl items-center gap-x-12 gap-y-14 px-5 pt-14 pb-16 sm:px-8 sm:pt-24 sm:pb-24 ${stats.length > 1 ? "lg:grid-cols-[1.450fr_1fr]" : ""}`}>
            <div className="min-w-0">
              {p.location && <p className="rise mb-6 flex items-center gap-2 font-semibold"><Pin />{p.location}</p>}
              <h1 className={`rise display break-words ${p.name.length > 22 ? "text-[clamp(2.500rem,7vw,4.750rem)]" : "text-[clamp(3rem,9.500vw,6.750rem)]"}`}>{p.name}</h1>
              {p.headline && <p className="rise mt-6 max-w-2xl text-2xl leading-snug font-semibold sm:text-3xl" style={{ animationDelay: "80ms" }}>{p.headline}</p>}
              {(links.length > 0 || sections.length > 0) && (
                <p className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: "160ms" }}>
                  {links.slice(0, 3).map((l, i) => (
                    <a key={l.url} href={l.url} target="_blank" rel="me noopener noreferrer"
                      className={`${pill} ${i === 0 ? "bg-[var(--band-fg)] text-[var(--band)]" : "border-2 border-[var(--band-fg)]/40 hover:border-[var(--band-fg)]"}`}>{l.label}<Arrow /></a>
                  ))}
                  {next && <a href={`#${next.id}`} className={`${pill} ${links.length ? "underline underline-offset-4" : "bg-[var(--band-fg)] text-[var(--band)]"}`}>{invite[next.id]}</a>}
                </p>
              )}
            </div>
            {stats.length > 1 && (
              <ul className="mx-auto grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4" aria-label="At a glance">
                {stats.map((s, i) => (
                  <li key={s.label} className={`rise rotate-[var(--turn)] rounded-3xl p-5 text-ink transition-[rotate] duration-200 hover:rotate-0 sm:p-6 ${stats.length % 2 && i === stats.length - 1 ? "col-span-2" : ""}`}
                    style={{ background: `var(--${TILES[i]})`, "--turn": `${TURNS[i]}deg`, animationDelay: `${200 + i * 90}ms` } as CSSProperties}>
                    <p className="display text-6xl sm:text-7xl">{s.n}</p>
                    <p className="mt-2 text-lg font-semibold">{s.label}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {sections.map((s, i) => (
          <section key={s.id} id={s.id} className={`scroll-mt-16 ${i % 2 ? "bg-[var(--tint)]" : ""}`}>
            <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
              <div className="mb-10 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-14">
                <h2 className="display text-4xl sm:text-6xl">{s.title}</h2>
                {s.aside && <p className="pb-1 font-semibold text-[var(--quiet)]">{s.aside}</p>}
              </div>
              {s.body}
            </div>
          </section>
        ))}

        {links.length > 0 && (
          <section id="contact" className="scroll-mt-16 bg-[var(--band)] text-[var(--band-fg)]">
            <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
              <h2 className="display text-5xl sm:text-7xl">Get in touch</h2>
              {p.location && <p className="mt-5 flex items-center gap-2 text-xl font-semibold"><Pin />{p.location}</p>}
              <p className="mt-9 flex flex-wrap gap-3">
                {links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="me noopener noreferrer" className="inline-flex min-h-14 items-center gap-2 rounded-full bg-[var(--band-fg)] px-7 text-lg font-bold text-[var(--band)]">{l.label}<Arrow className="size-5" /></a>)}
              </p>
            </div>
          </section>
        )}
      </main>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-10 text-[15px] text-[var(--quiet)] sm:px-8">
        <p className="font-semibold text-[var(--fg)]">{p.name}</p>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          {posts.length > 0 && <a href={`${path}/feed.xml`} className="font-semibold underline underline-offset-4">RSS feed</a>}
          <span>Made with <Link href="/" className="font-semibold underline underline-offset-4">{site.name}</Link></span>
        </p>
      </footer>
    </div>
  );
}
