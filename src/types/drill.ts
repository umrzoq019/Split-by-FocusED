export type RawDomain =
  | "Algebra"
  | "Advanced Math"
  | "Geometry and Trigonometry"
  | "Problem-Solving and Data Analysis";

export type DomainKey = "algebra" | "advanced" | "geometry" | "psda";

export interface BankQuestion {
  id: string;
  source: string;
  is_official_college_board: boolean;
  domain: RawDomain;
  skill: string;
  difficulty: "Easy" | "Medium" | "Hard";
  question_type: "mcq" | "spr";
  stem: string;
  choices: Record<string, string>;
  answer: string;
  explanation: string;
  desmos_tip: string;
  watch_out: string;
  requires_figure: boolean;
}

export interface BankFile {
  schema_version: string;
  total_questions: number;
  questions: BankQuestion[];
}

/** Question plus subtopic derived once at load time. */
export interface DrillQuestion extends BankQuestion {
  domainKey: DomainKey;
  subtopic: string;
  stemLen: number;
  literalTiers: boolean;
}

export type DrillMode = "time" | "questions" | "zen" | "retry";
export type DrillDifficulty = "all" | "easy-peasy" | "medium-hard" | "stressing";
export type DrillFormat = "all" | "mcq" | "spr";

export interface DrillConfig {
  mode: DrillMode;
  /** Seconds for `time` mode, question count for `questions` mode. */
  limit: number;
  difficulty: DrillDifficulty;
  domain: DomainKey | "all";
  /** Normalized subtopic label, or "all". */
  subtopic: string;
  format: DrillFormat;
  diagrams: boolean;
}

export interface AnswerRecord {
  id: string;
  subtopic: string;
  correct: boolean;
  /** Milliseconds spent on this question (active time). */
  ms: number;
  given: string;
}

export interface PersonalBest {
  score: number;
  accuracy: number;
  pace: number;
  at: string;
}
