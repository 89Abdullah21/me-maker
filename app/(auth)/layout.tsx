import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Collage } from "@/components/collage";
import { Logo } from "@/components/ui";
import { getUser } from "@/lib/auth";
import { missingSettings } from "@/lib/setup";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const missing = missingSettings();
  if (!missing.length && (await getUser())) redirect("/dashboard");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.100fr]">
      <div className="px-5 py-5 sm:px-8">
        <Logo />
        <main className="mx-auto w-full max-w-md pt-[9vh] pb-16">{missing.length ? <NotSetUp missing={missing} /> : children}</main>
      </div>
      <div className="hidden items-center overflow-hidden bg-pen px-12 lg:flex"><Collage /></div>
    </div>
  );
}

function NotSetUp({ missing }: { missing: string[] }) {
  return (
    <>
      <h1 className="display text-5xl">Almost ready</h1>
      <p className="mt-5 text-lg text-soft">Accounts aren’t switched on yet. If this is your site, add {missing.length > 1 ? "these settings" : "this setting"} in Vercel, then redeploy:</p>
      <ul className="mt-6 space-y-2">{missing.map((m) => <li key={m} className="rounded-xl bg-wash px-4 py-3 font-mono font-semibold">{m}</li>)}</ul>
    </>
  );
}
