import { Logo } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-5 sm:px-8">
      <Logo />
      <h1 className="display mt-24 text-5xl sm:text-7xl">Nothing’s published here</h1>
      <p className="mt-6 text-lg text-soft">The address may have changed, or its owner took the page down.</p>
    </main>
  );
}
