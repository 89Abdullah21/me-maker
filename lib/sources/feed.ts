import "server-only";
import { XMLParser } from "fast-xml-parser";
import { safeFetchText } from "../safe-fetch";
import { clip, httpUrl, stripHtml } from "../text";
import type { Facts, NewActivity } from "../types";

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@", processEntities: true, htmlEntities: true });

type Node = Record<string, unknown>;
const list = (v: unknown): Node[] => (Array.isArray(v) ? v : v ? [v] : []) as Node[];
const str = (v: unknown): string => {
  if (typeof v === "string" || typeof v === "number") return String(v);
  if (v && typeof v === "object" && "#text" in v) return str((v as Node)["#text"]);
  return "";
};

export function parseFeed(xml: string): { title: string; items: NewActivity[] } | null {
  let doc: Node;
  try {
    doc = parser.parse(xml);
  } catch {
    return null;
  }
  const channel = ((doc.rss as Node)?.channel ?? doc["rdf:RDF"] ?? doc.feed) as Node | undefined;
  if (!channel) return null;
  const entries = list(channel.item ?? (doc["rdf:RDF"] as Node)?.item ?? channel.entry);

  const items = entries.flatMap((e): NewActivity[] => {
    const links = list(e.link);
    const atom = links.find((l) => typeof l === "object" && (!l["@rel"] || l["@rel"] === "alternate"));
    const url = httpUrl(str(e.link) || str(atom?.["@href"]));
    const media = e["media:group"] as Node | undefined;
    const html = str(e["content:encoded"]) || str(e.content) || str(e.description) || str(e.summary) || str(media?.["media:description"]);
    const title = stripHtml(str(e.title));
    const when = new Date(str(e.pubDate) || str(e.published) || str(e["dc:date"]) || str(e.updated));
    if (!title || Number.isNaN(when.getTime())) return [];
    return [{
      externalId: str(e.guid) || str(e.id) || url || title,
      kind: "article",
      title: clip(title, 200),
      body: clip(stripHtml(html), 6000),
      url,
      occurredAt: when,
    }];
  });
  return { title: stripHtml(str(channel.title)), items: items.slice(0, 100) };
}

function guess(input: string) {
  const url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  if (/^(www\.)?medium\.com$/.test(url.hostname) && url.pathname.startsWith("/@")) url.pathname = `/feed${url.pathname}`;
  return url.href;
}

/** Accepts a feed address or an ordinary page that links to one. */
export async function readFeed(input: string) {
  const page = await safeFetchText(guess(input.trim()));
  let feedUrl = page.url;
  let feed = parseFeed(page.text);
  if (!feed) {
    const tag = page.text.match(/<link\b[^>]*>/gi)?.find((t) => /rel=["']?alternate/i.test(t) && /application\/(rss|atom)\+xml/i.test(t));
    const href = tag?.match(/href=["']([^"']+)["']/i)?.[1]?.replace(/&amp;/g, "&");
    if (!href) throw new Error("No feed found at that address. Try the address of the RSS feed itself.");
    const found = await safeFetchText(new URL(href, page.url).href);
    feedUrl = found.url;
    feed = parseFeed(found.text);
  }
  if (!feed) throw new Error("That address has a feed, but it could not be read.");
  const facts: Facts = { links: [{ label: feed.title || new URL(feedUrl).hostname, url: new URL(feedUrl).origin }] };
  return { label: feedUrl, facts, activities: feed.items };
}
