import { findPerson, publishedPosts } from "@/lib/public";
import { siteUrl } from "@/lib/site";

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function GET(_: Request, { params }: { params: Promise<{ handle: string }> }) {
  const person = await findPerson((await params).handle);
  if (!person?.profile.published) return new Response("Not found", { status: 404 });
  const home = `${siteUrl()}/@${person.profile.handle}`;
  const items = (await publishedPosts(person.profile.userId, 30)).map((p) => {
    const link = `${home}/${encodeURIComponent(p.slug)}`;
    return `<item><title>${esc(p.title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${p.publishedAt?.toUTCString() ?? ""}</pubDate><description>${esc(p.summary)}</description></item>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(person.name)}</title><link>${home}</link><description>${esc(person.profile.portfolio?.headline || `Articles by ${person.name}`)}</description>${items.join("")}</channel></rss>`,
    { headers: { "content-type": "application/rss+xml; charset=utf-8" } },
  );
}
