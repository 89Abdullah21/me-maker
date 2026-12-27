"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Provider, Theme } from "@/lib/types";
import { SourceIcon } from "./glyph";
import { Mark, SourceTag } from "./ui";

const looks: { id: Theme; name: string }[] = [{ id: "paper", name: "Paper" }, { id: "night", name: "Night" }, { id: "blueprint", name: "Blueprint" }];
const skills: { name: string; from: Provider; date: string; proof: string }[] = [
  { name: "Passkeys", from: "linkedin", date: "12 May 2026", proof: "We finished moving the team to passkeys. Three things I’d do differently…" },
  { name: "Python", from: "github", date: "8 Jan 2026", proof: "log-timeline: merges logs from several systems into one timeline" },
  { name: "Threat modelling", from: "note", date: "3 Jun 2026", proof: "Ran our first threat model with everyone in the room" },
  { name: "Technical writing", from: "feed", date: "2 Jun 2026", proof: "Three weeks with no passwords" },
];

/** A small working portfolio: change its look, open its claims. */
export function LookPicker() {
  const [look, setLook] = useState<Theme>("paper");
  const [open, setOpen] = useState(0);
  const s = skills[open];
  return (
    <figure>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Choose a look">
        {looks.map((l) => (
          <button key={l.id} type="button" aria-pressed={look === l.id} onClick={() => setLook(l.id)}
            className={`min-h-11 rounded-full border px-5 text-[15px] font-semibold transition-colors ${look === l.id ? "border-white bg-white text-ink" : "border-white/35 hover:border-white"}`}>{l.name}</button>
        ))}
      </div>
      <div data-theme={look} className="overflow-hidden rounded-3xl transition-colors duration-300">
        <div className="bg-[var(--band)] px-7 pt-12 pb-8 text-[var(--band-fg)] transition-colors duration-300 sm:px-10">
          <p className="display text-5xl sm:text-6xl">Noor Haddad</p>
          <p className="mt-3 text-lg font-semibold">Security engineer who writes things down</p>
        </div>
        <div className="px-7 py-8 sm:px-10">
          <div className="flex flex-wrap gap-x-4 gap-y-3 text-lg font-bold">
            {skills.map((k, i) => (
              <button key={k.name} type="button" aria-pressed={open === i} onClick={() => setOpen(i)} className={`rounded-[3px] transition-shadow ${open === i ? "shadow-[0_4px_0_0_var(--fg)]" : "hover:shadow-[0_4px_0_0_var(--quiet)]"}`}><Mark from={k.from}>{k.name}</Mark></button>
            ))}
          </div>
          <div key={open} className="rise mt-6 flex min-h-28 gap-4 rounded-2xl p-5 text-ink" style={{ background: `var(--${s.from})` }} aria-live="polite">
            <SourceIcon of={s.from} className="size-11 rounded-xl !bg-white" />
            <div><p className="text-sm font-semibold">{s.date}</p><p className="mt-1 leading-snug font-semibold">{s.proof}</p></div>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-white/75">Try the looks and the skills. Noor isn’t a real person.</figcaption>
    </figure>
  );
}

const answers = [
  { pick: "Test the restore", line: "The point that stuck: a backup nobody has restored is only a hope. Ours gets a test run this month." },
  { pick: "Keep one copy offline", line: "The point that stuck: if an attacker can reach the backup, it isn’t one. We’re moving a copy offline." },
  { pick: "Name an owner", line: "The point that stuck: everyone assumed someone else was checking the backups. Now one of us is." },
];

/** Shows a missing detail becoming a question, and the answer becoming a sentence. */
export function AskDemo() {
  const [at, setAt] = useState<number | null>(null);
  return (
    <div className="grid gap-4">
      <div className="max-w-sm -rotate-1 self-start rounded-lg p-5 shadow-lg" style={{ background: "var(--note)" }}>
        <SourceTag provider="note" /><p className="mt-1 text-lg font-semibold">Great webinar on backups today.</p>
      </div>
      <div className="rounded-3xl bg-white p-6 shadow-[0_24px_60px_-30px_rgb(21_25_56/0.5)] sm:p-9">
        <p className="font-serif text-xl leading-relaxed">
          I spent an hour today at a webinar about backups.{" "}
          {at === null
            ? <span className="inline-block h-5 w-44 translate-y-0.5 rounded-sm border-2 border-dashed border-soft/50"><span className="sr-only">A sentence is missing here.</span></span>
            : <span key={at} className="mark mark-draw" style={{ "--hl": "var(--feed)" } as React.CSSProperties}>{answers[at].line}</span>}
        </p>
        <div className="mt-7 rounded-2xl bg-pen p-5 text-white">
          <p className="text-lg font-bold">What stood out?</p>
          <div className="on-dark mt-3 flex flex-wrap gap-2">
            {answers.map((a, i) => (
              <button key={a.pick} type="button" aria-pressed={at === i} onClick={() => setAt(i)}
                className={`min-h-11 rounded-full px-4 text-[15px] font-semibold transition-colors ${at === i ? "bg-[var(--feed)] text-ink" : "bg-white text-ink hover:bg-wash"}`}>{a.pick}</button>
            ))}
          </div>
        </div>
      </div>
      <p className="hint">An example with prepared answers. In the app, you type your own.</p>
    </div>
  );
}

export const FIRST_NOTE = "me-maker:first-note";

/** Lets a visitor start writing before signing up. The note waits in their browser, not on our server. */
export function StartHere() {
  const router = useRouter();
  const [text, setText] = useState("");
  return (
    <form className="mt-10 flex max-w-3xl flex-col gap-3 rounded-3xl bg-white p-3 shadow-[0_24px_60px_-30px_rgb(21_25_56/0.6)] sm:flex-row sm:items-end" onSubmit={(e) => {
      e.preventDefault();
      try { if (text.trim()) localStorage.setItem(FIRST_NOTE, text.trim()); } catch { /* Storage can be blocked. Sign-up still works. */ }
      router.push("/sign-up");
    }}>
      <label htmlFor="first" className="sr-only">What you did this week</label>
      <textarea id="first" rows={2} maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Finished a course, fixed something, gave a talk…" className="min-w-0 flex-1 resize-none rounded-2xl px-4 py-3 text-lg placeholder:text-soft" />
      <button className="btn-pen min-h-13 px-7 text-base">Turn it into a page</button>
    </form>
  );
}
