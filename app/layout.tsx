import type { Metadata, Viewport } from "next";
import { Literata, Schibsted_Grotesk } from "next/font/google";
import { site, siteUrl } from "@/lib/site";
import "./globals.css";

// Sans is for the interface and raw material. Serif is only for finished writing.
// Only the interface font is fetched up front. Other alphabets and the reading font load when a page needs them.
const sans = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-schibsted" });
const serif = Literata({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-literata", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { siteName: site.name, type: "website" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
