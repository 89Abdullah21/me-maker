"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FIRST_NOTE } from "@/lib/first-note";
import { authClient } from "@/lib/auth-client";

export function AuthForm({ mode }: { mode: "in" | "up" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const up = mode === "up";

  // This page is served as a fixed file, so it is the browser that sends signed-in visitors on.
  const { data: session } = authClient.useSession();
  useEffect(() => { if (session && !busy) router.replace("/dashboard"); }, [session, busy, router]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const { error } = up
      ? await authClient.signUp.email({ name: data.name.trim(), email: data.email, password: data.password })
      : await authClient.signIn.email({ email: data.email, password: data.password });
    if (error) {
      setBusy(false);
      setError(error.status === 429 ? "Too many attempts. Wait a minute and try again."
        : error.status >= 500 || !error.message ? "We couldn’t reach the server. Try again in a moment." : error.message);
      return;
    }
    let waiting = false;
    try { waiting = Boolean(localStorage.getItem(FIRST_NOTE)); } catch { /* Storage can be blocked. */ }
    router.push(up && !waiting ? "/dashboard/sources" : "/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {up && (
        <div>
          <label className="label" htmlFor="name">Your name</label>
          <input className="field" id="name" name="name" autoComplete="name" required maxLength={80} />
        </div>
      )}
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input className="field" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <input className="field" id="password" name="password" type="password" autoComplete={up ? "new-password" : "current-password"} minLength={up ? 8 : undefined} required aria-describedby={up ? "pw" : undefined} />
        {up && <p id="pw" className="hint mt-1.5">At least 8 characters</p>}
      </div>
      {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
      <button className="btn-pen w-full" disabled={busy}>{busy ? "One moment…" : up ? "Create account" : "Sign in"}</button>
      <p className="text-soft">
        {up ? "Already have an account? " : "New here? "}
        <Link className="btn-text" href={up ? "/sign-in" : "/sign-up"}>{up ? "Sign in" : "Create an account"}</Link>
      </p>
    </form>
  );
}
