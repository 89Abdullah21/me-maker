import type { Metadata } from "next";
import { DashNav, SignOut } from "@/components/dash-nav";
import { Logo } from "@/components/ui";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireProfile();
  return (
    <div className="min-h-dvh bg-wash">
      <header className="on-dark bg-ink text-white"><div className="mx-auto max-w-5xl px-5 pt-5 pb-4 sm:px-8">
        <div className="mb-4 flex items-center justify-between gap-4">
          <Logo href="/dashboard" />
          <div className="flex items-center gap-5">
            {profile.published && <a className="text-[15px] font-semibold underline underline-offset-4" href={`/@${profile.handle}`}>View my page</a>}
            <SignOut />
          </div>
        </div>
        <DashNav />
      </div></header>
      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 sm:py-12">{children}</main>
    </div>
  );
}
