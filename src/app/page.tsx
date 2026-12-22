import type { Metadata } from "next";
import { DrillApp } from "@/components/drill/DrillApp";

export const metadata: Metadata = {
  title: "SPLIT — Timed SAT Math Drills by FocusED",
  description:
    "Monkeytype-style timed SAT Math speed runs. Instant splits, difficulty & subtopic filters, and clean math formatting.",
};

export default function HomePage() {
  return <DrillApp />;
}
