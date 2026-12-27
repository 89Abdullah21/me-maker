import type { Metadata } from "next";
import { SettingsForm } from "@/components/settings-form";
import { requireProfile } from "@/lib/auth";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = { title: "Settings" };

export default async function Page() {
  const { user, profile } = await requireProfile();
  return (
    <>
      <h1 className="display text-4xl sm:text-5xl">Settings</h1>
      <SettingsForm email={user.email} host={siteUrl().replace(/^https?:\/\//, "")} initial={{ handle: profile.handle, voice: profile.voice, autopilot: profile.autopilot }} />
    </>
  );
}
