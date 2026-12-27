import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { getUser } from "@/lib/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getUser()) redirect("/dashboard");
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="px-5 py-5 sm:px-8"><Logo /></header>
      <main className="mx-auto w-full max-w-md px-5 pt-[8vh] pb-20">{children}</main>
    </div>
  );
}
