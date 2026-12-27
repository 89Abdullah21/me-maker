import Link from "next/link";
import { Collage } from "@/components/collage";
import { Demo } from "@/components/demo";
import { SourceIcon } from "@/components/glyph";
import { AskDemo, LookPicker, StartHere } from "@/components/landing";
import { Logo } from "@/components/ui";
import { site } from "@/lib/site";
import { providerName, type Provider } from "@/lib/types";

const h2 = "display text-[clamp(2.4rem,5.4vw,4.4rem)]";

const sources: { from: Provider; reads: string; how: string; wide?: boolean }[] = [
  { from: "linkedin", wide: true, reads: "Your posts, jobs, skills and certificates", how: "Upload the data export LinkedIn gives you, or paste a post as you publish it. Your messages never leave your device." },
  { from: "github", reads: "Public projects, releases and contributions", how: "Connects once, then checks daily." },
  { from: "gmail", reads: "Certificates and event registrations", how: "One narrow search. Subjects are never made public." },
  { from: "feed", reads: "Medium, Substack, Dev.to, YouTube", how: "Give it the address. New pieces show up daily." },
  { from: "facebook", reads: "Your own posts", how: "Upload Facebook’s export. Only posts are read." },
  { from: "note", wide: true, reads: "Whatever happened today", how: "Type two sentences. That’s enough to start an article." },
];

export default function Home() {
  return (
    <>
      <div className="on-dark overflow-hidden bg-pen text-white">
        <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Logo />
          <nav className="flex items-center gap-6 text-[15px] font-semibold" aria-label="Main">
            <a href="#sources" className="hidden hover:underline sm:inline">Sources</a>
            <a href="#looks" className="hidden hover:underline sm:inline">Looks</a>
            <Link href="/sign-in" className="hover:underline">Sign in</Link>
          </nav>
        </header>
        <section className="mx-auto grid max-w-7xl items-center gap-x-10 gap-y-14 px-5 pt-10 pb-20 sm:px-8 lg:grid-cols-[1.080fr_1fr] lg:pt-6 lg:pb-24">
          <div>
            <h1 className="display text-[clamp(3.1rem,6.7vw,6rem)]">
              You did the work.<br />
              <span className="mark mark-draw" style={{ "--hl": "var(--feed)", "--delay": "250ms" } as React.CSSProperties}>Here’s the <span className="whitespace-nowrap">write-up.</span></span>
            </h1>
            <p className="mt-8 max-w-[33rem] text-xl leading-normal text-white/90">
              {site.name} gathers what you’ve already posted, shipped and finished into a portfolio. Then it writes an article each time you do something worth telling.
            </p>
            <Link href="/sign-up" className="btn mt-9 min-h-14 bg-white px-8 text-lg text-ink hover:bg-[var(--feed)]">Create your page</Link>
          </div>
          <Collage />
        </section>
      </div>

      <main className="draw-later">
        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <h2 className={`${h2} max-w-4xl`}>Two lines in. An article out.</h2>
          <div className="mt-10"><Demo /></div>
        </section>

        <section id="looks" className="on-dark bg-ink text-white">
          <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.200fr] lg:items-center">
            <div>
              <h2 className={h2}>A portfolio that shows its sources</h2>
              <p className="mt-6 max-w-[30rem] text-lg leading-relaxed text-white/80">
                Anyone can list a skill. On your page, a highlighted claim opens to the project, post or certificate behind it. Projects and highlights with nothing behind them stay off the page.
              </p>
            </div>
            <LookPicker />
          </div>
        </section>

        <section id="sources" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <h2 className={`${h2} max-w-4xl`}>Connect what you use. Skip what you don’t.</h2>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {sources.map((s) => (
              <li key={s.from} className={`relative flex min-h-72 flex-col overflow-hidden rounded-3xl p-6 ${s.wide ? "sm:col-span-2" : ""}`} style={{ background: `var(--${s.from})` }}>
                <SourceIcon of={s.from} className="size-14 rounded-2xl !bg-white" />
                {s.wide && <SourceIcon of={s.from} className="absolute -top-8 -right-8 size-64 rotate-12 !bg-transparent opacity-15" />}
                <h3 className="mt-auto pt-8 text-2xl font-extrabold tracking-tight">{providerName[s.from]}</h3>
                <p className="mt-1.5 max-w-sm font-semibold">{s.reads}</p>
                <p className="mt-1.5 max-w-md text-[15px]">{s.how}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-wash">
          <div className="mx-auto grid max-w-7xl gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1fr_1.150fr] lg:items-center">
            <div>
              <h2 className={h2}>It asks. It doesn’t invent.</h2>
              <p className="mt-6 text-lg leading-relaxed">When a detail is missing, the draft leaves a gap and asks you about it. Pick an answer and see the sentence appear.</p>
              <p className="mt-4 text-lg leading-relaxed">Your own posts set the tone, so the article sounds like you wrote it.</p>
            </div>
            <AskDemo />
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <h2 className={`${h2} max-w-4xl`}>You decide how much to hand over</h2>
          <ul className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {[
              { name: "Only when I ask", about: "Pick something you did and press a button.", show: <span className="rounded-full bg-pen px-5 py-2.5 font-semibold text-white">Write an article</span> },
              { name: "Leave me drafts", about: "It checks daily. If something is worth telling, a draft waits for you.", show: <span className="w-full max-w-60 rounded-xl bg-white p-4 shadow-lg"><span className="block font-serif font-semibold">Write the timeline first</span><span className="hint">2 questions for you</span></span> },
              { name: "Publish for me", about: "Finished articles go live by themselves. Any with an open question still wait.", show: <span className="flex items-center gap-2.5 rounded-xl bg-ink px-5 py-3.5 font-semibold text-white"><span className="size-2.5 rounded-full bg-[var(--github)]" />Published at 05:10</span> },
            ].map((m, i) => (
              <li key={m.name}>
                <div className="flex h-44 items-center justify-center rounded-3xl p-5" style={{ background: `var(--${(["linkedin", "note", "github"] as const)[i]})` }} aria-hidden>{m.show}</div>
                <h3 className="mt-5 text-xl font-bold tracking-tight">{m.name}</h3>
                <p className="mt-1.5 text-soft">{m.about}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-[var(--feed)]">
          <div className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32">
            <h2 className="display text-[clamp(3rem,9vw,7.5rem)]">What did you do this week?</h2>
            <StartHere />
          </div>
        </section>
      </main>

      <footer className="on-dark bg-ink text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-10 sm:px-8">
          <Logo />
          <p className="text-sm text-white/75">Disconnect a source and the activity read from it is deleted.</p>
        </div>
      </footer>
    </>
  );
}
