import Link from "next/link";
import { Demo } from "@/components/demo";
import { Logo, Mark, SourceTag } from "@/components/ui";
import { site } from "@/lib/site";
import type { Provider } from "@/lib/types";

const sources: { from: Provider; reads: string; how: string }[] = [
  { from: "linkedin", reads: "Your posts, jobs, skills and certificates", how: "Upload the data export LinkedIn gives you, or paste a post as you publish it. Your messages never leave your device." },
  { from: "github", reads: "Public projects, releases and contributions", how: "Connects once, then checks every day." },
  { from: "gmail", reads: "Certificates and event registrations", how: "Runs one narrow search. Subjects never appear on your public page." },
  { from: "feed", reads: "Anything with a feed: Medium, Substack, Dev.to, YouTube", how: "Give it the address. New pieces show up daily." },
  { from: "facebook", reads: "Your own posts", how: "Upload the export Facebook gives you. Only posts are read." },
  { from: "note", reads: "Whatever happened today", how: "Type two sentences. That’s enough to start an article." },
];

export default function Home() {
  return (
    <>
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Logo />
        <nav className="flex items-center gap-5" aria-label="Main">
          <a href="#sources" className="hidden text-[15px] font-semibold hover:underline sm:inline">Sources</a>
          <Link href="/sign-in" className="text-[15px] font-semibold hover:underline">Sign in</Link>
          <Link href="/sign-up" className="btn-pen max-sm:hidden">Create your page</Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-12 pb-20 sm:px-8 sm:pt-20 sm:pb-28">
          <h1 className="display text-[clamp(2.9rem,8vw,6.9rem)]">
            You did the work.<br />
            <span className="mark mark-draw" style={{ "--hl": "var(--feed)", "--delay": "250ms" } as React.CSSProperties}>Here’s the <span className="whitespace-nowrap">write-up.</span></span>
          </h1>
          <div className="mt-9 flex flex-col gap-7 sm:mt-12 md:flex-row md:items-end md:justify-between">
            <p className="max-w-[34rem] text-xl leading-normal text-soft">
              {site.name} builds your portfolio from what you’ve already posted, shipped and finished. Then it writes an article each time you do something worth telling.
            </p>
            <Link href="/sign-up" className="btn-pen min-h-13 self-start px-7 text-base md:self-auto">Create your page</Link>
          </div>
          <div className="mt-16 sm:mt-20"><Demo /></div>
        </section>

        <section className="bg-ink text-white">
          <div className="mx-auto grid max-w-6xl gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.15fr] lg:items-center">
            <div>
              <h2 className="display text-[clamp(2.2rem,5vw,3.9rem)]">A portfolio that shows its sources</h2>
              <p className="mt-6 max-w-[30rem] text-lg leading-relaxed text-white/80">
                Anyone can list a skill. On your page, a highlighted claim opens to the project, post or certificate behind it. Projects and highlights with nothing behind them stay off the page.
              </p>
            </div>
            <figure>
              <div className="rounded-2xl bg-white p-7 text-ink sm:p-10">
                <p className="text-4xl font-extrabold tracking-[-0.035em]">Noor Haddad</p>
                <p className="mt-2 text-lg text-soft">Security engineer who writes things down</p>
                <p className="mt-7 flex flex-wrap gap-x-4 gap-y-2.5 text-lg font-semibold">
                  <Mark from="github">Python</Mark><Mark from="linkedin">Passkeys</Mark><Mark from="gmail">Incident response</Mark><Mark from="github">Threat modelling</Mark><Mark from="feed">Technical writing</Mark>
                </p>
                <div className="mt-4 max-w-sm rounded-lg bg-ink p-4 text-sm text-white">
                  <SourceTag provider="linkedin" /> <span className="ml-1.5 opacity-75">12 May 2026</span>
                  <p className="mt-1.5">“We finished moving the team to passkeys. Three things I’d do differently…”</p>
                </div>
                <div className="mt-7 border-t border-line pt-5">
                  <p className="font-bold">Latest writing</p>
                  <p className="mt-1.5 font-serif text-lg">Three weeks with no passwords</p>
                </div>
              </div>
              <figcaption className="mt-3 text-sm text-white/70">An example page. Noor isn’t a real person.</figcaption>
            </figure>
          </div>
        </section>

        <section id="sources" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20 sm:px-8 sm:py-28">
          <h2 className="display max-w-3xl text-[clamp(2.2rem,5vw,3.9rem)]">Connect what you use. Skip what you don’t.</h2>
          <dl className="mt-12 border-t border-ink">
            {sources.map((s) => (
              <div key={s.from} className="grid gap-x-8 gap-y-2 border-b border-line py-6 md:grid-cols-[11rem_1fr_1.3fr] md:items-baseline">
                <dt className="text-xl"><span className="[&_.mark]:text-xl"><SourceTag provider={s.from} /></span></dt>
                <dd className="text-lg font-semibold">{s.reads}</dd>
                <dd className="text-soft">{s.how}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-wash">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.3fr]">
            <h2 className="display text-[clamp(2.2rem,5vw,3.9rem)]">It won’t make things up about you</h2>
            <div className="space-y-8 text-lg leading-relaxed">
              <p><strong>Missing details become questions.</strong> If your post says “great webinar” and nothing else, the draft asks what stood out. Answer in a few words and it rewrites around your answer.</p>
              <p><strong>It learns how you sound.</strong> Your own posts set the vocabulary and rhythm. You can add notes, like “short sentences” or “never say leverage”.</p>
              <p><strong>You choose how much to hand over.</strong> Write only when you ask, leave drafts waiting for you each morning, or publish by itself. Even then, a draft with an open question waits for you.</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-24 sm:px-8 sm:py-36">
          <h2 className="display text-[clamp(2.6rem,7.5vw,6rem)]">What did you do <Mark from="note">this week?</Mark></h2>
          <Link href="/sign-up" className="btn-pen mt-10 min-h-13 px-7 text-base">Create your page</Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 sm:px-8">
          <Logo />
          <p className="hint">Disconnect a source and the activity read from it is deleted.</p>
        </div>
      </footer>
    </>
  );
}
