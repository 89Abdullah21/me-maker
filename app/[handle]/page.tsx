import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortfolioView } from "@/components/portfolio-view";
import { findPerson, publishedPosts } from "@/lib/public";

type Props = { params: Promise<{ handle: string }> };

// Built on the first visit, then served from the cache. refreshPublic() clears it when the owner changes something.
export const revalidate = 3600;
export function generateStaticParams() { return []; }

/** Only published pages. Owners look at an unpublished one at /preview. */
async function load(params: Props["params"]) {
  const person = await findPerson((await params).handle);
  return person?.profile.published && person.profile.portfolio ? { ...person, portfolio: person.profile.portfolio } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const person = await load(params);
  if (!person) return { title: "Not found", robots: { index: false } };
  const { headline, bio } = person.portfolio;
  const path = `/@${person.profile.handle}`;
  return {
    title: { absolute: headline ? `${person.name}, ${headline}` : person.name },
    description: bio.slice(0, 200) || headline,
    alternates: { canonical: path, types: { "application/rss+xml": `${path}/feed.xml` } },
  };
}

export default async function Page({ params }: Props) {
  const person = await load(params);
  if (!person) notFound();
  const posts = await publishedPosts(person.profile.userId);
  return <PortfolioView portfolio={person.portfolio} theme={person.profile.theme} posts={posts} path={`/@${person.profile.handle}`} />;
}
