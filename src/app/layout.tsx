import { Analytics } from "@vercel/analytics/react";
import { SiteFooter } from "@/components/SiteFooter";
import type { Metadata, Viewport } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";
import { SITE_URL } from "@/lib/site";

const description =
  "Keyboard-first timed SAT Math drills: pick time or question count, difficulty and domain. No login needed.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "SPLIT: Timed SAT Math Drills by FocusED",
  description,
  applicationName: "SPLIT by FocusED",
  openGraph: { title: "SPLIT: Timed SAT Math Drills", description, type: "website", siteName: "SPLIT by FocusED" },
  twitter: { card: "summary_large_image", title: "SPLIT: Timed SAT Math Drills", description },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark light",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-[var(--bg)] text-zinc-50 antialiased selection:bg-emerald-500/30 selection:text-emerald-100">
        {children}
              <SiteFooter />
              <Analytics />
      </body>
    </html>
  );
}
