import type { Metadata } from "next";

export const metadata: Metadata = { title: "Leaderboard · SPLIT", alternates: { canonical: "/leaderboard" } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
