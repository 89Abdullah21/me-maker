import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { site } from "@/lib/site";
import { day } from "@/lib/text";
import { providerName, type Evidence, type Provider } from "@/lib/types";

export const ink = (provider: Provider) => ({ "--hl": `var(--${provider})` }) as CSSProperties;

export function Mark({ from, children, className = "" }: { from: Provider; children: ReactNode; className?: string }) {
  return <span className={`mark ${className}`} style={ink(from)}>{children}</span>;
}

/** Highlights the first half of a hyphenated name, so it reads "me", hyphen, "maker". */
export function Wordmark() {
  const [first, ...rest] = site.name.split("-");
  return <span className="whitespace-nowrap"><Mark from="feed">{first}</Mark>{rest.length > 0 && <span className="ml-[0.1em]">-{rest.join("-")}</span>}</span>;
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="text-xl font-extrabold tracking-[-0.03em]">
      <Wordmark />
    </Link>
  );
}

export function SourceTag({ provider }: { provider: Provider }) {
  return <span className="mark text-sm font-semibold" style={ink(provider)}>{providerName[provider]}</span>;
}

/** A claim that opens to show what it is based on. Works without JavaScript. */
export function Sourced({ children, evidence, className = "" }: { children: ReactNode; evidence: Evidence[]; className?: string }) {
  if (!evidence.length) return <span className={className}>{children}</span>;
  return (
    <details className={`group relative inline-block ${className}`}>
      <summary className="list-none [&::-webkit-details-marker]:hidden">
        <Mark from={evidence[0].provider}>{children}</Mark>
      </summary>
      <div className="absolute left-0 z-20 mt-2 w-72 max-w-[80vw] rounded-lg bg-ink p-4 text-left font-sans text-sm font-normal tracking-normal text-white shadow-xl">
        <EvidenceList evidence={evidence} />
      </div>
    </details>
  );
}

/** The same evidence as a plain disclosure, for cards that already carry the source's colour. */
export function Basis({ evidence }: { evidence: Evidence[] }) {
  if (!evidence.length) return null;
  return (
    <details className="relative mt-5 text-[15px]">
      <summary className="font-semibold underline underline-offset-4">Based on {providerName[evidence[0].provider]}</summary>
      <div className="absolute left-0 z-20 mt-2 w-72 max-w-full rounded-xl bg-ink p-4 text-sm text-white shadow-xl"><EvidenceList evidence={evidence} /></div>
    </details>
  );
}

export function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  return (
    <ul className="space-y-2.5">
      {evidence.map((e, i) => (
        <li key={i} className="leading-snug">
          <SourceTag provider={e.provider} /> {e.date && <span className="ml-1.5 opacity-75">{day(e.date)}</span>}
          <div className="mt-1 break-words">
            {e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{e.title}</a> : e.title}
          </div>
        </li>
      ))}
    </ul>
  );
}
