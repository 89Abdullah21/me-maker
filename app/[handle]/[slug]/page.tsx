import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { findPerson, findPost } from "@/lib/public";
import { day, readingMinutes } from "@/lib/text";

type Props = { params: Promise<{ handle: string; slug: string }> };

// Cached like the portfolio page. See refreshPublic().
export const revalidate = 3600;
export function generateStaticParams() { return []; }

async function load(params: Props["params"]) {
  const { handle, slug } = await params;
  const person = await findPerson(handle);
  const post = person && (await findPost(person.profile.userId, slug));
  return person && post ? { person, post } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load(params);
  if (!found) return { title: "Not found", robots: { index: false } };
  const { person, post } = found;
  return {
    title: { absolute: `${post.title}, by ${person.name}` },
    description: post.summary,
    alternates: { canonical: `/@${person.profile.handle}/${post.slug}` },
    openGraph: { type: "article", title: post.title, description: post.summary, authors: [person.name], publishedTime: post.publishedAt?.toISOString(), tags: post.tags },
  };
}

export default async function Page({ params }: Props) {
  const found = await load(params);
  if (!found) notFound();
  const { person, post } = found;
  const { profile, name } = person;
  const home = profile.published && profile.portfolio ? `/@${profile.handle}` : null;
  return (
    <div data-theme={profile.theme} className="min-h-dvh">
      <main>
        <article>
        <header className="bg-[var(--band)] text-[var(--band-fg)]"><div className="mx-auto max-w-[56rem] px-5 pt-8 pb-12 sm:px-8 sm:pb-16">
        <p className="text-lg font-bold tracking-tight">{home ? <Link href={home} className="hover:underline">{name}</Link> : name}</p>
          <h1 className="mt-16 sm:mt-24 text-[clamp(2.3rem,6.5vw,3.9rem)] leading-[1.03] font-extrabold tracking-[-0.035em] break-words">{post.title}</h1>
          <p className="mt-6 font-semibold">{day(post.publishedAt)}, {readingMinutes(post.body)} minute read</p>
        </div></header>
        <div className="mx-auto max-w-[56rem] px-5 pt-12 pb-20 sm:px-8"><div className="max-w-[42rem]">
          <Markdown>{post.body}</Markdown>
        {post.tags.length > 0 && <p className="mt-14 border-t border-[var(--rule)] pt-5 text-[15px] text-[var(--quiet)]">Topics: {post.tags.join(", ")}</p>}
        {home && <p className="mt-6"><Link href={home} className="font-semibold underline underline-offset-4">More from {name}</Link></p>}
        </div></div>
        </article>
      </main>
    </div>
  );
}
