"use client";

import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Provider } from "@/lib/types";
import { Glyph } from "./glyph";

const squares = [1, 0, 2, 3, 1, 0, 2, 1, 3, 2, 0, 1, 3, 3, 0, 2, 1, 3, 2, 1, 0, 3, 2, 3];

/** "small: false" leaves a scrap out on phones, where five would cover the page behind them. */
type Scrap = { small?: boolean; from: Provider; box: CSSProperties; turn: number; depth: number; enter: string; body: ReactNode };
const scraps: Scrap[] = [
  { from: "linkedin", box: { left: "0%", top: "0%", width: "43%" }, turn: -5, depth: 16, enter: "-40%,-60%", body: <><Head of="linkedin">LinkedIn post</Head><p className="mt-[1.500cqw]">We finished moving the team to passkeys. Three things I’d do differently…</p></> },
  { from: "github", box: { right: "0%", top: "5%", width: "36%" }, turn: 5, depth: 24, enter: "60%,-50%", body: <><Head of="github">log-timeline</Head><div className="mt-[2cqw] grid grid-cols-8 gap-[0.700cqw]">{squares.map((n, i) => <span key={i} className="aspect-square rounded-[2px] bg-ink" style={{ opacity: 0.1 + n * 0.28 }} />)}</div></> },
  { from: "gmail", small: false, box: { left: "0%", bottom: "24%", width: "37%" }, turn: 4, depth: 28, enter: "-70%,30%", body: <><Head of="gmail">Certificate</Head><p className="mt-[1.200cqw]">Incident response, course completed</p><svg viewBox="0 0 40 40" className="absolute -right-[3cqw] -bottom-[3cqw] w-[11cqw]" aria-hidden><path d="m12 22-3 16 7-4 4 5 4-5 7 4-3-16z" fill="#2a38e0" stroke="#fff" /><circle cx="20" cy="15" r="13" fill="#ffe45c" stroke="#151938" strokeWidth="1.500" /><path d="m14 15 4 4 8-8" fill="none" stroke="#151938" strokeWidth="2.500" /></svg></> },
  { from: "feed", small: false, box: { right: "0%", bottom: "23%", width: "33%" }, turn: -6, depth: 20, enter: "70%,20%", body: <><Head of="feed">Blog</Head><p className="mt-[1.200cqw] font-serif font-semibold">Three weeks with no passwords</p></> },
  { from: "note", box: { left: "36%", bottom: "0%", width: "43%" }, turn: -2, depth: 32, enter: "0%,90%", body: <><Head of="note">Note to myself</Head><p className="mt-[1.200cqw]">Ran our first threat model with everyone in the room!</p></> },
];

function Head({ of, children }: { of: Provider; children: ReactNode }) {
  return <p className="flex items-center gap-[1.200cqw] font-bold"><Glyph of={of} className="size-[max(14px,3.600cqw)] shrink-0" />{children}</p>;
}

/** Scraps of activity gather around a portfolio page. Pointing at one lights up the claim it supports. */
export function Collage() {
  const stage = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState<Provider | null>(null);

  function move(e: React.PointerEvent) {
    if (e.pointerType !== "mouse" || !stage.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = stage.current.getBoundingClientRect();
    stage.current.style.setProperty("--mx", String((e.clientX - r.left) / r.width - 0.5));
    stage.current.style.setProperty("--my", String((e.clientY - r.top) / r.height - 0.5));
  }
  const claim = (from: Provider, text: string, i: number) => (
    <span className={`mark mark-draw transition-shadow ${lit === from ? "shadow-[0_0_0_2px_#151938]" : ""}`} style={{ "--hl": `var(--${from})`, "--delay": `${900 + i * 170}ms` } as CSSProperties}>{text}</span>
  );

  return (
    <div ref={stage} onPointerMove={move} aria-hidden className="collage relative mx-auto aspect-[1/1.060] w-full max-w-[600px] text-ink">
      <div className="@container absolute inset-0">
        <div className="absolute top-[7%] left-[17%] h-[86%] w-[66%] rounded-[2.500cqw] bg-white px-[6cqw] pt-[21cqw] shadow-[0_30px_60px_-20px_rgb(10_14_60/0.55)]">
          <p className="text-[8.200cqw] leading-none font-extrabold tracking-[-0.045em]">Noor Haddad</p>
          <p className="mt-[2cqw] text-[3cqw] leading-tight font-semibold text-soft">Security engineer who writes things down</p>
          <p className="mt-[4cqw] flex flex-wrap gap-x-[2.500cqw] gap-y-[1.600cqw] text-[3.300cqw] font-bold">
            {claim("linkedin", "Passkeys", 0)}{claim("github", "Python", 1)}{claim("gmail", "Incidents", 2)}{claim("note", "Threat models", 3)}{claim("feed", "Writing", 4)}
          </p>
        </div>
        {scraps.map((s, i) => (
          <div key={s.from} className={`scrap absolute ${s.small === false ? "max-sm:hidden" : ""}`} style={{ ...s.box, "--depth": `${s.depth}px` } as CSSProperties}>
            <div className="scrap-in" style={{ "--from": s.enter, "--turn": `${s.turn}deg`, "--delay": `${120 + i * 110}ms` } as CSSProperties}>
              <div onPointerEnter={() => setLit(s.from)} onPointerLeave={() => setLit(null)}
                className="relative rounded-[1.200cqw] p-[2.800cqw] text-[max(10.500px,2.700cqw)] leading-snug shadow-[0_14px_28px_-12px_rgb(10_14_60/0.6)] transition-transform duration-200 hover:scale-105"
                style={{ background: `var(--${s.from})` }}>{s.body}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
