import type { Metadata } from "next";
import { DrillApp } from "@/components/drill/DrillApp";

export const metadata: Metadata = {
  title: "SPLIT Drill — SAT Math Bank by FocusED",
  description: "Monkeytype-style SAT Math drills: time or question mode, difficulty, domain & subtopic filters.",
};

export default function DrillPage() {
  return <DrillApp />;
}
