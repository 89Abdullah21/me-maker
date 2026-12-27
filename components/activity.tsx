"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { capture, refresh, setHidden, write } from "@/app/dashboard/actions";
import { day } from "@/lib/text";
import { providerName, type Provider } from "@/lib/types";
import { Notice } from "./notice";
import { SourceIcon } from "./glyph";
import { FIRST_NOTE } from "@/lib/first-note";
import { useAction } from "./use-action";

type CaptureFrom = "note" | "linkedin" | "facebook";

export function Capture({ canWrite }: { canWrite: boolean }) {
  const router = useRouter();
  const { act, busy, pending, message } = useAction();
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [from, setFrom] = useState<CaptureFrom>("note");

  // Picks up a note typed on the home page before signing up.
  useEffect(() => {
    try {
      const waiting = localStorage.getItem(FIRST_NOTE);
      if (waiting) { setText(waiting); localStorage.removeItem(FIRST_NOTE); }
    } catch { /* Storage can be blocked. */ }
  }, []);

  function save(thenWrite: boolean) {
    act(thenWrite ? "write" : "save", async () => {
      const saved = await capture({ text, url: from === "note" ? "" : url, provider: from });
      if (!saved.ok) return saved;
      setText("");
      setUrl("");
      if (!thenWrite) return { ok: true as const, id: null };
      const written = await write([saved.id]);
      return written.ok ? written : { ok: false as const, error: `Your note is saved below, but the article wasn’t written. ${written.error}` };
    }, (r) => (r.id ? router.push(`/dashboard/writing/${r.id}`) : "Saved to your activity."));
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(false); }}>
      <label className="sr-only" htmlFor="capture">What you did</label>
      <textarea id="capture" className="field min-h-32 resize-y text-lg leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} maxLength={8000}
        placeholder="Attended a webinar on incident response. The part about writing the timeline first was new to me…" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <select aria-label="Where this is from" className="field min-h-11 w-auto py-2 pr-8" value={from} onChange={(e) => setFrom(e.target.value as CaptureFrom)}>
          <option value="note">A note to myself</option>
          <option value="linkedin">Pasted from LinkedIn</option>
          <option value="facebook">Pasted from Facebook</option>
        </select>
        {from !== "note" && (
          <input aria-label="Link to the post, optional" className="field min-h-11 w-full py-2 sm:w-72" type="url" placeholder="Link to the post (optional)" value={url} onChange={(e) => setUrl(e.target.value)} />
        )}
        <span className="hidden grow sm:block" />
        <button className="btn-line" disabled={pending || !text.trim()}>{busy === "save" ? "Saving…" : "Save"}</button>
        <button type="button" className="btn-pen" disabled={pending || !text.trim() || !canWrite} onClick={() => save(true)}>
          {busy === "write" ? "Writing, about a minute…" : "Write an article"}
        </button>
      </div>
      {!canWrite && <p className="mt-3 text-sm">Article writing is off until an AI key is added to the app. Saving works without it.</p>}
      <Notice message={message} className="mt-3" />
    </form>
  );
}

type Item = { id: string; provider: Provider; kind: string; title: string; body: string; url: string | null; hidden: boolean; date: string | null };

export function ActivityList({ items, canWrite, canRefresh, total }: { items: Item[]; canWrite: boolean; canRefresh: boolean; total: number }) {
  const router = useRouter();
  const { act, busy, pending, message } = useAction();
  const [filter, setFilter] = useState<Provider | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  if (!items.length) return null;

  const providers = [...new Set(items.map((i) => i.provider))];
  const shown = filter ? items.filter((i) => i.provider === filter) : items;
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <section className="panel mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">Activity</h2>
        {canRefresh && (
          <button className="btn-text" disabled={pending} onClick={() => act("refresh", refresh, (r) =>
            [r.total === 0 ? "Already checked in the last 10 minutes." : r.added ? `${r.added} new.` : "Nothing new.", r.drafted && "A draft is waiting for you.", r.failed && `${r.failed} source${r.failed > 1 ? "s" : ""} couldn’t be read. See Sources.`].filter(Boolean).join(" "))}>
            {busy === "refresh" ? "Checking…" : "Check for new activity"}
          </button>
        )}
      </div>
      <Notice message={message} className="mt-3" />

      {providers.length > 1 && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by source">
          {[null, ...providers].map((p) => (
            <button key={p ?? "all"} aria-pressed={filter === p} onClick={() => setFilter(p)}
              className={`min-h-9 rounded-full border px-3.5 text-sm font-semibold ${filter === p ? "border-ink" : "border-transparent bg-wash text-soft hover:text-ink"}`}
              style={p && filter === p ? { background: `var(--${p})` } : undefined}>
              {p ? providerName[p] : "All"}
            </button>
          ))}
        </div>
      )}

      <ul className="mt-5 divide-y divide-line border-t border-line">
        {shown.map((i) => (
          <li key={i.id} className={`grid grid-cols-[auto_auto_1fr] gap-x-4 py-5 ${i.hidden ? "opacity-60" : ""}`}>
            <input type="checkbox" className="mt-3 size-5 accent-pen" aria-label={`Select “${i.title}”`} checked={picked.includes(i.id)} disabled={i.hidden || !canWrite} onChange={() => toggle(i.id)} />
            <SourceIcon of={i.provider} className="size-11 rounded-xl" />
            <div className="min-w-0">
              <p className="hint"><span className="font-semibold text-ink">{providerName[i.provider]}</span> <span>{i.kind.charAt(0).toUpperCase() + i.kind.slice(1)}{i.date && `, ${day(i.date)}`}</span></p>
              <h3 className="mt-0.5 text-lg leading-snug font-bold break-words">{i.title}</h3>
              {i.body && i.body !== i.title && <p className="mt-1 line-clamp-2 break-words text-soft">{i.body.startsWith(i.title) ? i.body.slice(i.title.length).trim() : i.body}</p>}
              <div className="mt-1.5 flex flex-wrap gap-x-5">
                {i.url && <a className="btn-text text-sm" href={i.url} target="_blank" rel="noopener noreferrer">Open original</a>}
                <button className="btn-text text-sm" disabled={pending} onClick={() => { setPicked((p) => p.filter((x) => x !== i.id)); act(`hide-${i.id}`, () => setHidden(i.id, !i.hidden)); }}>
                  {i.hidden ? "Use this again" : "Don’t use this"}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {total > items.length && <Link scroll={false} href="/dashboard?all=1" className="btn-line mt-5">{total > 1000 ? "Show the latest 1,000" : `Show all ${total}`}</Link>}

      {picked.length > 0 && (
        <div className="rise sticky bottom-4 z-10 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink py-3 pr-3 pl-5 text-white shadow-xl">
          <p className="font-semibold">{picked.length === 1 ? "1 item selected" : `${picked.length} items, one article`}</p>
          <div className="flex items-center gap-4">
            <button className="text-[15px] font-semibold text-white/80 hover:text-white" onClick={() => setPicked([])}>Clear</button>
            <button className="btn bg-white text-ink hover:bg-wash" disabled={pending} onClick={() => act("write", () => write(picked), (r) => router.push(`/dashboard/writing/${r.id}`))}>
              {busy === "write" ? "Writing, about a minute…" : "Write an article"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
