import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Create your page" };

export default function Page() {
  return (
    <>
      <h1 className="display mb-4 text-5xl">Create your page</h1>
      <p className="mb-9 text-lg text-soft">Next you’ll connect a source or two. Nothing is public until you publish it.</p>
      <AuthForm mode="up" />
    </>
  );
}
