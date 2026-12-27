"use client";

import { useState, type CSSProperties } from "react";
import { providerName, type Provider } from "@/lib/types";

/** Text with linked phrases: a string is plain, [n, text] is phrase n. The same n on both sides is the same fact. */
type Run = string | [number, string];
type Sample = { from: Provider; tab: string; when: string; raw: Run[]; title: string; article: Run[][]; question: string };

const samples: Sample[] = [
  {
    from: "linkedin", tab: "A LinkedIn post", when: "Posted Tuesday, 18:42",
    raw: ["Sat in on a ", [1, "webinar about phishing-resistant MFA"], " today. Biggest surprise: ", [2, "SMS codes still pass most audits"], ". We’re moving ", [3, "all 14 of us to passkeys next month"], "."],
    title: "A text message code passes the audit and fails the attack",
    article: [
      ["I spent Tuesday evening at a ", [1, "webinar on phishing-resistant MFA"], ", and one point has stayed with me: ", [2, "most audits still accept SMS codes"], "."],
      ["A code sent by text can be typed into a fake login page as easily as a real one. A passkey can’t, because it only answers to the site that created it. That is why ", [3, "our team of fourteen switches to passkeys next month"], "."],
    ],
    question: "Who hosted the webinar? Add the name and it gets credited.",
  },
  {
    from: "github", tab: "A GitHub release", when: "Released Saturday, 09:10",
    raw: [[1, "tinyqueue v2.0"], "\n– ", [2, "removes the Redis dependency"], "\n– ", [3, "jobs now retry with backoff"], "\n– requires Node 22"],
    title: "Taking Redis out of a job queue",
    article: [
      ["I released ", [1, "version 2 of tinyqueue"], " on Saturday. The largest change is something that’s gone: ", [2, "it no longer needs Redis"], "."],
      ["The other change is quieter. ", [3, "Failed jobs now wait before retrying, and wait longer each time"], ". Backoff gives a struggling service room to recover, where instant retries would keep knocking it over."],
    ],
    question: "What replaced Redis for storing jobs? Readers will want to know.",
  },
  {
    from: "gmail", tab: "A certificate email", when: "Received Friday, 14:05",
    raw: ["Subject: ", [1, "Your certificate of completion"], "\n\nCongratulations! You have completed ", [2, "Project Scheduling, Advanced"], ". ", [3, "Final assessment: passed"], "."],
    title: "What a critical path is really telling you",
    article: [
      ["On Friday I ", [1, "received my certificate"], " for ", [2, "an advanced course in project scheduling"], ", having ", [3, "passed the final assessment"], "."],
      ["The critical path is the longest chain of dependent tasks in a plan. Its length is the project’s length, so a day lost there is a day lost at the end. A day lost anywhere else may cost nothing at all."],
    ],
    question: "Which project will you use this on first?",
  },
];

export function Demo() {
  const [at, setAt] = useState(0);
  const [lit, setLit] = useState<number | null>(null);
  const s = samples[at];

  const render = (runs: Run[], drawn: boolean) => runs.map((r, i) =>
    typeof r === "string" ? r : (
      <span
        key={`${at}-${i}`}
        onPointerEnter={() => setLit(r[0])}
        onPointerLeave={() => setLit(null)}
        className={`mark transition-shadow ${drawn ? "mark-draw" : ""} ${lit === r[0] ? "shadow-[0_3px_0_0_var(--color-ink)]" : ""}`}
        style={{ "--hl": `var(--${s.from})`, "--delay": `${200 + r[0] * 260}ms` } as CSSProperties}
      >{r[1]}</span>
    ));

  return (
    <div>
      <div className="flex flex-wrap gap-x-2 gap-y-2" role="group" aria-label="Choose an example">
        {samples.map((x, i) => (
          <button
            key={x.tab} type="button" aria-pressed={i === at} onClick={() => { setAt(i); setLit(null); }}
            className={`min-h-11 rounded-full border px-4 text-[15px] font-semibold transition-colors ${i === at ? "border-ink text-ink" : "border-transparent bg-wash text-soft hover:text-ink"}`}
            style={i === at ? { background: `var(--${x.from})` } : undefined}
          >{x.tab}</button>
        ))}
      </div>

      <div className="mt-5 grid overflow-hidden rounded-2xl border border-ink md:grid-cols-[5fr_7fr]" aria-live="polite">
        <div className="bg-wash p-6 sm:p-8">
          <p className="hint">From {providerName[s.from]}. {s.when}</p>
          <p key={at} className="rise mt-5 text-[17px] leading-[1.75] whitespace-pre-line">{render(s.raw, false)}</p>
        </div>
        <div className="border-t border-ink bg-white p-6 sm:p-10 md:min-h-[27rem] md:border-t-0 md:border-l">
          <div key={at} className="rise">
            <h3 className="text-[1.7rem] leading-[1.12] font-bold tracking-[-0.025em]">{s.title}</h3>
            <div className="mt-5 space-y-4 font-serif text-[1.0625rem] leading-[1.75]">
              {s.article.map((p, i) => <p key={i}>{render(p, true)}</p>)}
            </div>
            <p className="mt-6 border-t border-line pt-4 text-[15px]"><strong className="font-semibold">It asks:</strong> {s.question}</p>
          </div>
        </div>
      </div>
      <p className="hint mt-3">Written as examples. Highlighted phrases match on both sides. Everything else is general knowledge about the subject.</p>
    </div>
  );
}
