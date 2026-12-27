import { redirect } from "next/navigation";
import { Collage } from "@/components/collage";
import { Logo } from "@/components/ui";
import { getUser } from "@/lib/auth";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getUser()) redirect("/dashboard");
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.100fr]">
      <div className="px-5 py-5 sm:px-8">
        <Logo />
        <main className="mx-auto w-full max-w-md pt-[9vh] pb-16">{children}</main>
      </div>
      <div className="hidden items-center overflow-hidden bg-pen px-12 lg:flex"><Collage /></div>
    </div>
  );
}
