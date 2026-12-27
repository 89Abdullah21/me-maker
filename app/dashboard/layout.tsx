import type { Metadata } from "next";
import { DashNav, SignOut } from "@/components/dash-nav";
import { Logo } from "@/components/ui";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  return (
    <div className="mx-auto max-w-5xl px-5 sm:px-8">
      <header className="border-b border-line pt-5 pb-4">
        <div className="mb-4 flex items-center justify-between gap-4">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-5">
            {profile.published && <a className="btn-text" href={`/@${profile.handle}`}>View my page</a>}
            <SignOut />
          </div>
        </div>
        <DashNav />
      </header>
      <main className="py-10 sm:py-14">{children}</main>
    </div>
  );
}
