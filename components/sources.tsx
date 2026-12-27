"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { connectFeed, connectGithub, disconnect, importFacebook, importLinkedIn } from "@/app/dashboard/actions";
import { day } from "@/lib/text";
import { providerName, type Provider, type Result } from "@/lib/types";
import { Notice } from "./notice";
import { SourceIcon } from "./glyph";
import { useAction } from "./use-action";

type Connected = { id: string; provider: Provider; label: string; mode: string; error: string | null; synced: string | null; items: number };
type Message = { ok: boolean; text: string } | null;

const found = (r: { added: number }) => (r.added ? `Connected. ${r.added} new item${r.added > 1 ? "s" : ""}.` : "Connected. Nothing new to add.");

export function Sources({ connected, oauth, notice }: { connected: Connected[]; oauth: Record<"github" | "gmail" | "linkedin", boolean>; notice: Message }) {
  const of = (p: Provider) => connected.filter((c) => c.provider === p);
  return (
    <>
      <Notice message={notice} className="mt-6" />
      <div className="mt-8 space-y-5">
        <Row provider="linkedin" connected={of("linkedin")} about="Posts, jobs, education, skills and certificates.">
          {oauth.linkedin && (
            <div className="mb-6">
              <a className="btn-pen" href="/api/connect/linkedin">Connect LinkedIn</a>
              <p className="hint mt-2">Updates daily. LinkedIn only allows this for members in the European Economic Area. Everyone else can upload below.</p>
            </div>
          )}
          <FileImport label="Upload LinkedIn export" read={async (f) => (await import("./read-export")).readLinkedInExport(f)} send={importLinkedIn} />
          <details className="mt-4">
            <summary className="btn-text">How to get your export</summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-soft">
              <li>Open <a className="btn-text min-h-0" href="https://www.linkedin.com/mypreferences/d/download-my-data" target="_blank" rel="noopener noreferrer">LinkedIn’s data page</a>.</li>
              <li>Choose the larger archive, which includes your posts, and request it.</li>
              <li>LinkedIn emails you when it’s ready, usually within a day. Upload the zip here as it is.</li>
            </ol>
          </details>
          <p className="hint mt-4">The zip is opened on your device. Messages, contacts, your birth date and your address are never sent. For new posts, paste them in <Link className="underline underline-offset-2" href="/dashboard">Activity</Link> as you publish.</p>
        </Row>

        <Row provider="github" connected={of("github")} about="Public projects, releases and contributions. Checked daily.">
          {oauth.github
            ? <a className="btn-pen" href="/api/connect/github">Connect GitHub</a>
            : <OneField label="GitHub username" placeholder="octocat" send={connectGithub} />}
        </Row>

        <Row provider="feed" connected={of("feed")} about="Medium, Substack, Dev.to, YouTube, or your own site. Checked daily.">
          <OneField label="Address of your blog or feed" placeholder="medium.com/@you" send={connectFeed} />
        </Row>

        <Row provider="gmail" connected={of("gmail")} about="Certificates and event registrations from the last two years.">
          {oauth.gmail ? (
            <>
              <a className="btn-pen" href="/api/connect/gmail">Connect Gmail</a>
              <p className="hint mt-3">Google will ask for permission to read your mail. The app only runs one search, for certificate and registration emails, and stores the subject, sender and preview line of each match.</p>
            </>
          ) : <p className="text-soft">Not available on this site yet. It needs a Google app, which the site owner adds in the settings file.</p>}
        </Row>

        <Row provider="facebook" connected={of("facebook")} about="Your own written posts.">
          <FileImport label="Upload Facebook export" read={async (f) => (await import("./read-export")).readFacebookExport(f)} send={importFacebook} />
          <details className="mt-4">
            <summary className="btn-text">How to get your export</summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-soft">
              <li>In Facebook’s Accounts Center, find “Download your information”.</li>
              <li>Select only Posts, and choose JSON as the format.</li>
              <li>Download the zip when it’s ready and upload it here as it is.</li>
            </ol>
          </details>
          <p className="hint mt-4">The zip is opened on your device, and only the text of your posts is sent.</p>
        </Row>
      </div>
    </>
  );
}

function Row({ provider, about, connected, children }: { provider: Provider; about: string; connected: Connected[]; children: ReactNode }) {
  const { act, busy, message } = useAction();
  return (
    <section className="grid overflow-hidden rounded-3xl bg-white md:grid-cols-[1fr_2fr]" aria-label={providerName[provider]}>
      <div className="p-6 sm:p-7" style={{ background: `var(--${provider})` }}>
        <SourceIcon of={provider} className="size-12 rounded-2xl !bg-white" />
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight">{providerName[provider]}</h2>
        <p className="mt-1 max-w-xs">{about}</p>
      </div>
      <div className="min-w-0 p-6 sm:p-7">
        {connected.map((c) => (
          <div key={c.id} className="mb-6 rounded-xl bg-wash px-5 py-3.5">
            <div className="flex flex-wrap items-center justify-between gap-x-5">
              <p className="min-w-0 font-semibold break-all">{c.mode === "import" ? "Imported from your export" : c.label === "account" ? "Your account" : c.label}</p>
              <button className="btn-danger text-sm" disabled={busy === c.id}
                onClick={() => confirm(`Disconnect ${providerName[c.provider]}? The ${c.items} items read from it will be deleted. Your portfolio and articles keep their text until you change them.`) && act(c.id, () => disconnect(c.id))}>
                {busy === c.id ? "Disconnecting…" : "Disconnect"}
              </button>
            </div>
            <p className="hint">{c.items} item{c.items === 1 ? "" : "s"}{c.synced && `, last read ${day(c.synced)}`}</p>
            {c.error && <p className="mt-1 text-sm font-semibold text-danger">{c.error}</p>}
          </div>
        ))}
        <Notice message={message} className="mb-4" />
        {children}
      </div>
    </section>
  );
}

function OneField({ label, placeholder, send }: { label: string; placeholder: string; send: (v: string) => Promise<Result<{ added: number }>> }) {
  const { act, pending, message } = useAction();
  const [value, setValue] = useState("");
  return (
    <form onSubmit={(e) => { e.preventDefault(); act("go", () => send(value), (r) => { setValue(""); return found(r); }); }}>
      <label className="label">{label}
        <span className="mt-1.5 flex flex-wrap gap-3">
          <input className="field min-w-0 flex-1 basis-52 font-normal" value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
          <button className="btn-pen" disabled={pending || !value.trim()}>{pending ? "Reading…" : "Connect"}</button>
        </span>
      </label>
      <Notice message={message} className="mt-3" />
    </form>
  );
}

function FileImport<T>({ label, read, send }: { label: string; read: (f: File) => Promise<T>; send: (v: T) => Promise<Result<{ added: number }>> }) {
  const { act, pending, message } = useAction();
  return (
    <div>
      <label className={`btn-line relative cursor-pointer focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-pen ${pending ? "pointer-events-none opacity-55" : ""}`}>
        {pending ? "Reading…" : label}
        <input type="file" accept=".zip,application/zip" className="sr-only" disabled={pending} onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          act("import", async () => {
            let data: T;
            try {
              data = await read(file);
            } catch (err) {
              return { ok: false as const, error: err instanceof Error ? err.message : "That file could not be read." };
            }
            return send(data);
          }, found);
        }} />
      </label>
      <Notice message={message} className="mt-3" />
    </div>
  );
}
