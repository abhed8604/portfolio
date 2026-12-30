import type { Metadata, Viewport } from "next";
import { Anybody, Hanken_Grotesk } from "next/font/google";
import { chapters } from "@/content/chapters";
import { site } from "@/content/site";
import "./globals.css";

// The width axis lets every headline be packed into a solid block. See components/packed.tsx.
const display = Anybody({ subsets: ["latin", "latin-ext"], axes: ["wdth"], variable: "--font-display" });
const text = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-text" });

const title = `${site.name}, data analyst and ML engineer`;

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: title, template: `%s | ${site.name}` },
  description: site.description,
  authors: [{ name: site.name, url: site.url }],
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: site.name, title, description: site.description, locale: "en_IN" },
  twitter: { card: "summary_large_image", title, description: site.description },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: chapters.top.ground,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
