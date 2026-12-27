import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <>
      <h1 className="display mb-9 text-5xl">Welcome back</h1>
      <AuthForm mode="in" />
    </>
  );
}
