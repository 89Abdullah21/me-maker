"use client";

import { useState, useTransition } from "react";
import type { Result } from "@/lib/types";

/** Runs a server action with a pending state and one place for its message. */
export function useAction() {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  function act<T>(name: string, action: () => Promise<Result<T>>, done?: (value: T) => string | void) {
    setBusy(name);
    setMessage(null);
    start(async () => {
      try {
        const r = await action();
        if (r.ok) {
          const text = done?.(r);
          if (text) setMessage({ ok: true, text });
        } else setMessage({ ok: false, text: r.error });
      } catch (e) {
        // Next uses thrown errors for redirects. Those must pass through.
        if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_")) throw e;
        setMessage({ ok: false, text: "The connection dropped before this finished. Check your network and try again." });
      }
    });
  }
  return { act, pending, busy: pending ? busy : null, message, setMessage };
}
