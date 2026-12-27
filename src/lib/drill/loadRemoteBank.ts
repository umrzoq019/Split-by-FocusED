import { getSupabase } from "@/lib/supabase/client";
import type { BankFile, BankQuestion, RawDomain } from "@/types/drill";

interface RemoteQuestionRow {
  id: string;
  domain: RawDomain;
  skill: string;
  difficulty: "Easy" | "Medium" | "Hard";
  question_type: "mcq" | "spr";
  stem: string;
  choices: Record<string, string> | null;
  answer: string;
  explanation: string | null;
  desmos_tip: string | null;
  watch_out: string | null;
  requires_figure: boolean | null;
}

let cached: Promise<BankFile> | null = null;

/** One fetch per tab: revisiting the drill reuses the bank. A failure is not cached. */
export function loadBank(): Promise<BankFile> {
  cached ??= fetchBank().catch((e) => {
    cached = null;
    throw e;
  });
  return cached;
}

async function fetchBank(): Promise<BankFile> {
  const sb = getSupabase();
  if (sb) {
    try {
      const all: RemoteQuestionRow[] = [];
      const pageSize = 1000;
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await sb
          .from("split_questions")
          .select(
            "id,domain,skill,difficulty,question_type,stem,choices,answer,explanation,desmos_tip,watch_out,requires_figure"
          )
          .eq("active", true)
          .order("id", { ascending: true })
          .range(from, from + pageSize - 1);

        if (error) break;
        const batch = (data ?? []) as RemoteQuestionRow[];
        all.push(...batch);
        if (batch.length < pageSize) break;
      }

      if (all.length > 0) {
        const questions: BankQuestion[] = all.map((r) => ({
          id: r.id,
          source: r.id.startsWith("ttp_") ? "TopTierPrep" : "Split",
          // the table has no source column: College Board items keep their "cb_" id prefix
          is_official_college_board: r.id.startsWith("cb_"),
          domain: r.domain,
          skill: r.skill,
          difficulty: r.difficulty,
          question_type: r.question_type,
          stem: r.stem,
          choices: r.choices ?? {},
          answer: r.answer,
          explanation: r.explanation ?? "",
          desmos_tip: r.desmos_tip ?? "",
          watch_out: r.watch_out ?? "",
          requires_figure: Boolean(r.requires_figure),
        }));
        return {
          schema_version: "2.0-supabase",
          total_questions: questions.length,
          questions,
        };
      }
    } catch {
      // fall through to local JSON bank
    }
  }

  const res = await fetch("/data/focused_sat_math_bank.json?v=7");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as BankFile;
}
