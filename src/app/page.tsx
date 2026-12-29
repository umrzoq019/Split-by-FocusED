import type { Metadata } from "next";
import { DrillApp } from "@/components/drill/DrillApp";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: "SPLIT — Timed SAT Math Drills by FocusED",
  description:
    "Monkeytype-style timed SAT Math speed runs. Instant splits, difficulty & subtopic filters, and clean math formatting.",
};

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Timed SAT Math drills with instant feedback</h1>
      <DrillApp />
    </>
  );
}
