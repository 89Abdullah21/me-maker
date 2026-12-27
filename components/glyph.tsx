import type { Provider } from "@/lib/types";

const paths: Record<Provider, React.ReactNode> = {
  linkedin: <><path d="M5 10v9M10.500 19v-9M10.500 14.500c0-3 1.600-4.500 4-4.500s4 1.500 4 4.500V19" /><circle cx="5" cy="5.500" r="1" fill="currentColor" /></>,
  github: <><circle cx="6" cy="5" r="2.300" /><circle cx="6" cy="19" r="2.300" /><circle cx="18" cy="8" r="2.300" /><path d="M6 7.300v9.400M18 10.300c0 4-6 3-11.500 6.500" /></>,
  gmail: <><rect x="3" y="5" width="18" height="14" rx="1.500" /><path d="m3.500 6.500 8.500 7 8.500-7" /></>,
  facebook: <path d="M4 5h16v11h-8.500L7 20v-4H4z" />,
  feed: <><circle cx="6" cy="18" r="1.300" fill="currentColor" /><path d="M5 11.500A7.500 7.500 0 0 1 12.500 19M5 5a14 14 0 0 1 14 14" /></>,
  note: <><path d="M4 20l1-4.500L16 4.500 19.500 8 8.500 19z" /><path d="m13.500 7 3.500 3.500" /></>,
};

export function Glyph({ of, className = "size-6" }: { of: Provider; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{paths[of]}</svg>;
}

/** The source's colour with its symbol, used wherever a source is listed. */
export function SourceIcon({ of, className = "size-10 rounded-xl" }: { of: Provider; className?: string }) {
  return <span className={`flex shrink-0 items-center justify-center text-ink ${className}`} style={{ background: `var(--${of})` }}><Glyph of={of} className="size-[55%]" /></span>;
}
