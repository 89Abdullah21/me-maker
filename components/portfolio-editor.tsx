"use client";

import { useState } from "react";
import { build, savePortfolio, setPublished } from "@/app/dashboard/actions";
import type { Portfolio, Theme } from "@/lib/types";
import { Notice } from "./notice";
import { EvidenceList, Mark } from "./ui";
import { useAction } from "./use-action";

const themes: { id: Theme; name: string; bg: string; fg: string }[] = [
  { id: "paper", name: "Paper", bg: "#ffffff", fg: "#151938" },
  { id: "night", name: "Night", bg: "#11142b", fg: "#f1f3ff" },
  { id: "blueprint", name: "Blueprint", bg: "#2a38e0", fg: "#ffffff" },
];

const without = <T,>(list: T[], i: number) => list.filter((_, n) => n !== i);

export function PortfolioEditor({ portfolio, theme: savedTheme, published, url, handle, ai }: {
  portfolio: Portfolio | null; theme: Theme; published: boolean; url: string; handle: string; ai: boolean;
}) {
  const { act, busy, pending, message } = useAction();
  const [name, setName] = useState(portfolio?.name ?? "");
  const [headline, setHeadline] = useState(portfolio?.headline ?? "");
  const [bio, setBio] = useState(portfolio?.bio ?? "");
  const [location, setLocation] = useState(portfolio?.location ?? "");
  const [theme, setTheme] = useState(savedTheme);
  const [skills, setSkills] = useState(() => portfolio?.skills.map((s, at) => ({ ...s, at })) ?? []);
  const [projects, setProjects] = useState(() => portfolio?.projects.map((p, at) => ({ ...p, at })) ?? []);
  const [highlights, setHighlights] = useState(() => portfolio?.highlights.map((h, at) => ({ ...h, at })) ?? []);

  const payload = () => ({
    name, headline, bio, location, theme, skills: skills.map((s) => s.at),
    projects: projects.map(({ at, title, description }) => ({ at, title, description })),
    highlights: highlights.map(({ at, title, detail }) => ({ at, title, detail })),
  });
  // Positions refer to the stored lists, so they are renumbered after every save.
  async function save() {
    const r = await savePortfolio(payload());
    if (r.ok) {
      setSkills((l) => l.map((x, at) => ({ ...x, at })));
      setProjects((l) => l.map((x, at) => ({ ...x, at })));
      setHighlights((l) => l.map((x, at) => ({ ...x, at })));
    }
    return r;
  }

  const buildIt = () => act("build", build);

  if (!portfolio) {
    return (
      <>
        <h1 className="display text-4xl sm:text-5xl">Portfolio</h1>
        <p className="mt-4 max-w-2xl text-lg text-soft">
          {ai ? "Your sources are read together and turned into a page: who you are, what you’re good at, and what you’ve made. Each claim links back to where it came from."
            : "Your sources are laid out as a page, in your own words. Add an AI key to the app to have the headline, bio and descriptions written for you."}
        </p>
        <button className="btn-pen mt-8" onClick={buildIt} disabled={pending}>{busy === "build" ? "Reading your activity, about a minute…" : "Build my portfolio"}</button>
        <Notice message={message} className="mt-4" />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-5">
        <div>
          <h1 className="display text-4xl sm:text-5xl">Portfolio</h1>
          <p className="mt-3 text-soft">{published ? <>Public at <a className="btn-text min-h-0 break-all" href={`/@${handle}`}>{url.replace(/^https?:\/\//, "")}</a></> : <>Only you can see this until you publish it. <a className="btn-text min-h-0" href="/preview">Preview it</a></>}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button className="btn-line" disabled={pending} onClick={() => confirm("Build again from your latest activity? This replaces the text and any edits on this page.") && buildIt()}>
            {busy === "build" ? "Rebuilding, about a minute…" : "Rebuild"}
          </button>
          <button className="btn-line" disabled={pending} onClick={() => act("save", save, () => "Saved.")}>{busy === "save" ? "Saving…" : "Save"}</button>
          {published
            ? <button className="btn-line" disabled={pending} onClick={() => act("publish", () => setPublished(false), () => "Your page is private again.")}>Unpublish</button>
            : <button className="btn-pen" disabled={pending} onClick={() => act("publish", async () => { const s = await save(); return s.ok ? setPublished(true) : s; }, () => "Published. Your page is live.")}>{busy === "publish" ? "Publishing…" : "Publish"}</button>}
        </div>
      </div>
      <Notice message={message} className="mt-5" />
      {portfolio.note && (
        <p className="mt-5 max-w-2xl rounded-2xl bg-[var(--feed)] px-5 py-4">
          <strong>This page uses your own words, because the AI couldn’t run.</strong> {portfolio.note} Then press Rebuild to have the headline, bio and descriptions written for you.
        </p>
      )}

      <div className="panel mt-8 space-y-12">
        <fieldset>
          <legend className="label">Look</legend>
          <div className="flex flex-wrap gap-3">
            {themes.map((t) => (
              <label key={t.id} className={`cursor-pointer rounded-xl border-2 p-1 focus-within:outline-3 focus-within:outline-pen ${theme === t.id ? "border-pen" : "border-transparent"}`}>
                <input type="radio" name="theme" className="sr-only" checked={theme === t.id} onChange={() => setTheme(t.id)} />
                <span className="flex h-20 w-32 flex-col justify-between rounded-lg border border-line p-3 font-bold" style={{ background: t.bg, color: t.fg }}>
                  {t.name}<span className="h-2.5 w-16" style={{ background: "var(--feed)" }} />
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <section className="grid gap-5 sm:grid-cols-2">
          <label className="label">Name<input className="field mt-1.5 font-normal" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} /></label>
          <label className="label">Location<input className="field mt-1.5 font-normal" value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} /></label>
          <label className="label sm:col-span-2">Headline<input className="field mt-1.5 font-normal" value={headline} onChange={(e) => setHeadline(e.target.value)} maxLength={200} /></label>
          <label className="label sm:col-span-2">About you<textarea className="field mt-1.5 min-h-36 font-serif leading-relaxed font-normal" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={3000} /></label>
        </section>

        {skills.length > 0 && (
          <section>
            <h2 className="text-xl font-bold tracking-tight">Skills</h2>
            <p className="hint mt-1">Highlighted skills have something behind them. The others come from your profile’s own list.</p>
            <ul className="mt-4 flex flex-wrap gap-2.5">
              {skills.map((s, i) => (
                <li key={s.at} className="flex items-center rounded-full border border-line pl-4">
                  <span className="font-semibold">{s.evidence.length ? <Mark from={s.evidence[0].provider}>{s.name}</Mark> : s.name}</span>
                  <button className="flex size-10 items-center justify-center text-lg text-soft hover:text-danger" aria-label={`Remove ${s.name}`} onClick={() => setSkills(without(skills, i))}>×</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {projects.length > 0 && (
          <section>
            <h2 className="text-xl font-bold tracking-tight">Work</h2>
            <ul className="mt-4 space-y-8">
              {projects.map((p, i) => (
                <Entry key={p.at} evidence={p.evidence} title={p.title} text={p.description}
                  onTitle={(title) => setProjects(projects.map((x, n) => (n === i ? { ...x, title } : x)))}
                  onText={(description) => setProjects(projects.map((x, n) => (n === i ? { ...x, description } : x)))}
                  onRemove={() => setProjects(without(projects, i))} />
              ))}
            </ul>
          </section>
        )}

        {highlights.length > 0 && (
          <section>
            <h2 className="text-xl font-bold tracking-tight">Highlights</h2>
            <ul className="mt-4 space-y-8">
              {highlights.map((h, i) => (
                <Entry key={h.at} evidence={h.evidence} title={h.title} text={h.detail}
                  onTitle={(title) => setHighlights(highlights.map((x, n) => (n === i ? { ...x, title } : x)))}
                  onText={(detail) => setHighlights(highlights.map((x, n) => (n === i ? { ...x, detail } : x)))}
                  onRemove={() => setHighlights(without(highlights, i))} />
              ))}
            </ul>
          </section>
        )}

        {(portfolio.experience.length > 0 || portfolio.education.length > 0) && (
          <p className="text-soft">Your page also shows {[
            portfolio.experience.length && `${portfolio.experience.length} job${portfolio.experience.length > 1 ? "s" : ""}`,
            portfolio.education.length && `${portfolio.education.length} school${portfolio.education.length > 1 ? "s" : ""}`,
          ].filter(Boolean).join(" and ")} exactly as they appear on LinkedIn.</p>
        )}
      </div>
    </>
  );
}

function Entry(p: { evidence: Portfolio["projects"][number]["evidence"]; title: string; text: string; onTitle: (v: string) => void; onText: (v: string) => void; onRemove: () => void }) {
  return (
    <li className="grid gap-x-8 gap-y-3 md:grid-cols-[1.8fr_1fr]">
      <div className="space-y-2.5">
        <input className="field font-semibold" aria-label="Title" value={p.title} onChange={(e) => p.onTitle(e.target.value)} maxLength={200} />
        <textarea className="field min-h-20" aria-label="Description" value={p.text} onChange={(e) => p.onText(e.target.value)} maxLength={600} />
        <button className="btn-danger text-sm" onClick={p.onRemove}>Remove</button>
      </div>
      <div className="text-sm [&_a]:text-pen"><p className="mb-2 font-semibold">Based on</p><EvidenceList evidence={p.evidence} /></div>
    </li>
  );
}
