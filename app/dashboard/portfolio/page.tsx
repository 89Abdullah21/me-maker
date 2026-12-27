import type { Metadata } from "next";
import { PortfolioEditor } from "@/components/portfolio-editor";
import { aiReady } from "@/lib/ai";
import { requireProfile } from "@/lib/auth";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Portfolio" };
export const maxDuration = 300;

export default async function Page() {
  const { profile } = await requireProfile();
  return (
    <PortfolioEditor
      // A rebuild replaces the content, so the form starts again from the new version.
      key={profile.portfolioBuiltAt?.getTime() ?? 0}
      portfolio={profile.portfolio} theme={profile.theme} published={profile.published}
      url={`${siteUrl()}/@${profile.handle}`} handle={profile.handle} ai={aiReady()}
    />
  );
}
