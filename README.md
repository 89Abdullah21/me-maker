<p align="center">
  <img src="docs/banner.png" alt="me-maker. You did the work. Here's the write-up." width="100%">
</p>

<h3 align="center">Your portfolio, built from what you've already done.<br>Your blog, written as you do more.</h3>

<p align="center">
  <a href="#see-it">See it</a> &nbsp;•&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;•&nbsp;
  <a href="#sources">Sources</a> &nbsp;•&nbsp;
  <a href="#run-it">Run it</a> &nbsp;•&nbsp;
  <a href="#deploy-to-vercel">Deploy</a>
</p>

---

You attend a webinar, finish a course, ship a side project. You post two lines about it, and a week later nobody can find them.

**me-maker** collects those traces from the accounts you connect. It turns them into a portfolio, then writes an article when you do something worth telling.

## See it

<table>
  <tr><td><img src="docs/home.png" alt="The me-maker home page, showing a short LinkedIn post next to the article written from it"></td></tr>
  <tr><td align="center"><b>Two lines in, an article out.</b> Matching highlights show which facts came from the original post.</td></tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/portfolio.png" alt="A portfolio page where the skill Passkeys is open, listing the two LinkedIn items behind it"></td>
    <td width="50%"><img src="docs/editor.png" alt="The article editor, with questions about missing details beside the draft"></td>
  </tr>
  <tr>
    <td valign="top"><b>A portfolio that shows its sources.</b> Select a highlighted skill to see the posts and projects behind it.</td>
    <td valign="top"><b>Drafts that ask instead of inventing.</b> If a detail is missing, you get a question.</td>
  </tr>
</table>

<sub>Screenshots use a made-up person and example text.</sub>

## How it works

```mermaid
flowchart LR
    A["Your accounts<br/>and notes"] --> B["Activity<br/>one dated list"]
    B --> C["Portfolio<br/>claims linked to their sources"]
    B --> D{"Worth an<br/>article?"}
    D -- yes --> E["Draft<br/>with questions for you"]
    D -- no --> F["Nothing is written"]
    E --> G["Published<br/>on your page"]
    C --> G

    classDef in fill:#b9dcff,stroke:#151938,color:#151938
    classDef mid fill:#ffe45c,stroke:#151938,color:#151938
    classDef out fill:#b2efca,stroke:#151938,color:#151938
    class A in
    class B,D,E,F mid
    class C,G out
```

You choose how much happens without you:

| Mode | What it does |
|---|---|
| **Only when I ask** | Writes nothing on its own |
| **Leave me drafts** | Checks daily and leaves a draft when something is worth telling |
| **Publish for me** | Publishes finished articles. Drafts with open questions, or based on email, still wait for you |

## Sources

| | Source | What it reads | How it connects |
|:-:|---|---|---|
| 🟦 | **LinkedIn** | Posts, jobs, skills, certificates | Upload your data export, or paste a post |
| 🟩 | **GitHub** | Public projects, releases, contributions | Username, checked daily |
| 🟨 | **Blog or feed** | Medium, Substack, Dev.to, YouTube, any RSS | Address, checked daily |
| 🟥 | **Gmail** | Certificates and event registrations | Google sign-in, once you add Google keys |
| 🟪 | **Facebook** | Your own posts | Upload your data export |
| 🟧 | **Note** | Whatever you did today | Type it in |

**Private by default.** LinkedIn and Facebook exports are opened in your browser, so messages and contacts never leave your device. Gmail access is limited to one search, and email subjects never appear on public pages.

<details>
<summary><b>Why LinkedIn needs an upload</b></summary>
<br>

LinkedIn lets outside apps read a member's posts only through its [Member Data Portability programme](https://learn.microsoft.com/en-us/linkedin/dma/member-data-portability/member-data-portability-3rd-party/). That requires a verified business, and only members in the European Economic Area can agree to it. The connection is built in, and appears once you add approved LinkedIn keys.

Gmail has its own hurdle: Google must [verify the app](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification) before it opens to the public.

</details>

## Run it

You need [Node.js](https://nodejs.org) 22 or later.

```bash
git clone https://github.com/89Abdullah21/me-maker.git
cd me-maker
npm install
cp .env.example .env.local
npm run dev
```

In `.env.local`, set `BETTER_AUTH_SECRET` to any long random string. Then open **http://localhost:3000**.

You don't need to set up a database: a local one is created in `.data`. To turn on writing, add an `AI_GATEWAY_API_KEY` from [Vercel AI Gateway](https://vercel.com/docs/ai-gateway).

## Deploy to Vercel

1. Import this repository in Vercel.
2. In the project's **Storage** tab, add a Postgres database such as Neon.
3. Add the settings below, then deploy. Tables are created during the build.

| Setting | Value |
|---|---|
| `DATABASE_URL` | Added by the database |
| `BETTER_AUTH_SECRET` | A long random string |
| `BETTER_AUTH_URL` | Your live address, such as `https://me-maker.vercel.app` |
| `CRON_SECRET` | At least 16 random characters. Protects the daily check |

Writing is billed to your Vercel account. `AI_DAILY_LIMIT` caps requests per person per day (20 by default), and `AI_MODEL` switches models. Every option is explained in [`.env.example`](.env.example).

## Under the hood

**Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Postgres with Drizzle · Better Auth · Vercel AI SDK**

```text
app/          Pages, server actions and the daily check
components/   Interface, including the in-browser export reader
lib/sources/  One file per source, all returning the same shape
lib/ai.ts     Every prompt, and the check that drops unsupported claims
lib/db/       Database tables
drizzle/      Migrations
```

After changing `lib/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

## Still to do

- [ ] Password reset and email verification, which need an email service
- [ ] Privacy policy and terms, which Google and LinkedIn both ask for

---

<p align="center"><b>What did you do this week?</b></p>
