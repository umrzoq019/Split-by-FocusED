import { Analytics } from "@vercel/analytics/react";
import { SiteFooter } from "@/components/SiteFooter";
import type { Metadata, Viewport } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SPLIT — Timed Exam Drills by FocusED",
  description:
    "Minimalist, Monkeytype-style timed speed runs for Digital SAT Math and high-stakes exams. Zero login, instant splits, +10s miss penalty.",
  applicationName: "SPLIT by FocusED",
  openGraph: {
    title: "SPLIT — Timed Exam Drills by FocusED",
    description:
      "Race the clock on Digital SAT Math. Daily global seed, +10s miss penalties, and instant shareable split cards.",
    type: "website",
    siteName: "SPLIT by FocusED",
  },
  twitter: {
    card: "summary_large_image",
    title: "SPLIT — Timed Exam Drills by FocusED",
    description:
      "Race the clock on Digital SAT Math. Daily global seed, +10s miss penalties, and instant shareable split cards.",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090b",
  colorScheme: "dark",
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
      <body className="min-h-dvh bg-[#09090b] text-zinc-50 antialiased selection:bg-emerald-500/30 selection:text-emerald-100">
        {children}
              <SiteFooter />
              <Analytics />
      </body>
    </html>
  );
}
