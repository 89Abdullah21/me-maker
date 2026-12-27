"use client";

import { useState } from "react";
import { saveSettings } from "@/app/dashboard/actions";
import { authClient } from "@/lib/auth-client";
import type { Autopilot } from "@/lib/types";
import { Notice } from "./notice";
import { useAction } from "./use-action";

const modes: { id: Autopilot; name: string; about: string }[] = [
  { id: "off", name: "Only when I ask", about: "Nothing is written on its own." },
  { id: "draft", name: "Leave me drafts", about: "New activity is checked daily. If something is worth an article, a draft waits for you." },
  { id: "publish", name: "Publish for me", about: "Finished articles go live by themselves. Drafts with open questions, or based on email, still wait for you." },
];

export function SettingsForm({ initial, email, host }: { initial: { handle: string; voice: string; autopilot: Autopilot }; email: string; host: string }) {
  const { act, pending, message } = useAction();
  const [v, setV] = useState(initial);
  return (
    <>
      <form className="mt-10 max-w-2xl space-y-10" onSubmit={(e) => { e.preventDefault(); act("save", () => saveSettings(v), () => "Saved."); }}>
        <fieldset>
          <legend className="mb-3 text-xl font-bold tracking-tight">Writing articles</legend>
          <div className="divide-y divide-line border-y border-line">
            {modes.map((m) => (
              <label key={m.id} className="flex cursor-pointer gap-4 py-4">
                <input type="radio" name="autopilot" className="mt-1 size-5 shrink-0 accent-pen" checked={v.autopilot === m.id} onChange={() => setV({ ...v, autopilot: m.id })} />
                <span><span className="block font-semibold">{m.name}</span><span className="text-soft">{m.about}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className="label" htmlFor="voice">How should it sound?</label>
          <textarea id="voice" className="field min-h-28" value={v.voice} onChange={(e) => setV({ ...v, voice: e.target.value })} maxLength={1500} placeholder="Short sentences. Dry humour is fine. Never say “leverage”." />
          <p className="hint mt-1.5">Your own posts already set the tone. Use this for anything they don’t show.</p>
        </div>
        <div>
          <label className="label" htmlFor="handle">Your address</label>
          <div className="flex items-center rounded-lg border border-ink/25 focus-within:border-pen focus-within:outline-2 focus-within:outline-pen">
            <span className="pl-3.5 text-soft">{host}/@</span>
            <input id="handle" className="min-w-0 flex-1 rounded-r-lg py-2.5 pr-3 outline-none focus-visible:outline-none" value={v.handle} onChange={(e) => setV({ ...v, handle: e.target.value })} maxLength={30} autoCapitalize="none" spellCheck={false} />
          </div>
          <p className="hint mt-1.5">Links to your old address stop working when you change this.</p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <button className="btn-pen" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
          <Notice message={message} />
        </div>
      </form>
      <DeleteAccount email={email} />
    </>
  );
}

function DeleteAccount({ email }: { email: string }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <section className="mt-16 max-w-2xl border-t border-line pt-8">
      <h2 className="text-xl font-bold tracking-tight">Delete account</h2>
      <p className="mt-2 text-soft">Removes {email}, your page, every article and everything read from your sources. This can’t be undone.</p>
      <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        const { error } = await authClient.deleteUser({ password });
        if (error) { setError(error.message ?? "The account wasn’t deleted. Try again."); setBusy(false); } else location.href = "/";
      }}>
        <label className="label mb-0 flex-1 basis-60">Password<input type="password" className="field mt-1.5 font-normal" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <button className="btn border border-danger text-danger hover:bg-danger hover:text-white" disabled={busy || !password}>{busy ? "Deleting…" : "Delete my account"}</button>
      </form>
      {error && <p role="alert" className="mt-3 font-semibold text-danger">{error}</p>}
    </section>
  );
}
