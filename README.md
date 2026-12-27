# Afterword

Turns what someone already posts, ships and finishes into a portfolio, then writes articles as they do new things.

The name is a placeholder. Change it in `lib/site.ts` (and `package.json`).

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. No database setup is needed: without `DATABASE_URL`, the app keeps a local Postgres in `.data`.

`.env.local` needs a `BETTER_AUTH_SECRET` (see `.env.example`). To turn on writing, add an `AI_GATEWAY_API_KEY` from the Vercel dashboard under AI Gateway.

## Deploy to Vercel

1. Push to GitHub and import the repository in Vercel.
2. In the project's Storage tab, add a Postgres database such as Neon. It must provide `DATABASE_URL`.
3. Add environment variables: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (your live address) and `CRON_SECRET`.
4. Deploy, or redeploy if the first deploy ran before the database existed. Tables are created during the build.

Writing uses Vercel AI Gateway and is billed to your Vercel account. `AI_DAILY_LIMIT` caps requests per user per day. `AI_MODEL` switches to a cheaper model.

## What each source can do

| Source | Works now | Needs approval |
|---|---|---|
| LinkedIn | Export upload, pasted posts | Automatic reading: LinkedIn's Member Data Portability (3rd Party) product, business verification, EEA members only |
| GitHub | Public data by username | Nothing. Add an OAuth app so people prove the account is theirs |
| Blog or feed | Any RSS or Atom feed | Nothing |
| Gmail | Hidden until Google keys are added | Google verification for a restricted scope, with a yearly security assessment, before opening it to the public |
| Facebook | Export upload | Not offered. Meta's listed uses for reading posts don't include portfolios |

## How it's put together

- `lib/sources/` reads each source and returns the same shape: facts about the person, and dated activities.
- `lib/sync.ts` stores them. `app/api/cron/sync` runs daily, scheduled in `vercel.json`.
- `lib/ai.ts` holds every prompt. Claims the model can't tie to a stored activity are dropped in code.
- `lib/portfolio.ts` builds the portfolio, with a plain version when no AI key is set.
- `lib/posts.ts` contains autopilot: at most one article a day, never auto-published if it has open questions or came from email.
- `components/read-export.ts` opens LinkedIn and Facebook zips in the browser and sends only the listed fields.

After changing `lib/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.

## Before opening it to the public

- Password reset and email verification need an email service, which isn't connected yet.
- Add a privacy policy and terms. Google and LinkedIn both ask for them.
