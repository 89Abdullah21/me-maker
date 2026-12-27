"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

const items = [
  ["/dashboard", "Activity"], ["/dashboard/sources", "Sources"], ["/dashboard/portfolio", "Portfolio"],
  ["/dashboard/writing", "Writing"], ["/dashboard/settings", "Settings"],
] as const;

/** Tabs are fetched ahead of the click, so switching between them is instant. */
export function DashNav() {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="-mx-5 flex gap-1 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0">
      {items.map(([href, label]) => {
        const on = href === "/dashboard" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} prefetch aria-current={on ? "page" : undefined}
            className={`flex min-h-11 items-center rounded-full px-4 text-[15px] font-semibold ${on ? "bg-[var(--feed)] text-ink" : "text-white/80 hover:text-white"}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SignOut() {
  const router = useRouter();
  return (
    <button type="button" className="text-[15px] font-semibold text-white/80 hover:text-white"
      onClick={async () => { await authClient.signOut(); router.push("/"); router.refresh(); }}>
      Sign out
    </button>
  );
}
