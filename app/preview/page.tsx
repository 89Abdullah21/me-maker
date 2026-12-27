import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PortfolioView } from "@/components/portfolio-view";
import { requireProfile } from "@/lib/auth";
import { publishedPosts } from "@/lib/public";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

/** The owner's own page, as visitors will see it, before it is published. */
export default async function Page() {
  const { user, profile } = await requireProfile();
  if (!profile.portfolio) redirect("/dashboard/portfolio");
  return (
    <PortfolioView
      portfolio={profile.portfolio} theme={profile.theme} posts={await publishedPosts(user.id)}
      path={`/@${profile.handle}`} preview={!profile.published}
    />
  );
}
