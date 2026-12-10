import { supabase } from "@/integrations/supabase/client";
import type { CodeRunResult, ProgrammingLanguage, PublicCodingTest } from "@/lib/code-runner";

export type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[];
  position: number;
  pdf_number: number | null;
  question_type: "multiple_choice" | "coding";
  programming_language: ProgrammingLanguage | null;
  starter_code: string | null;
  execution_timeout_ms: number;
  public_test_cases: PublicCodingTest[];
  saved_code?: string | null;
  submission?: CodeRunResult | null;
};

export async function fetchQuestions(assessmentId: string): Promise<QuizQuestion[]> {
  const { data, error } = await supabase
    .from("questions")
    .select("id, prompt, options, position, pdf_number")
    .eq("assessment_id", assessmentId)
    .order("position", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((q) => ({
    ...q,
    options: Array.isArray(q.options) ? (q.options as string[]) : [],
    pdf_number: q.pdf_number ?? null,
    question_type: "multiple_choice" as const,
    programming_language: null,
    starter_code: null,
    execution_timeout_ms: 20000,
    public_test_cases: [],
  }));
}

export type ResultDetail = {
  prompt: string;
  pdf_number: number | null;
  options: string[];
  chosen: number | null;
  correct: number | null;
  question_type?: "multiple_choice" | "coding";
  programming_language?: ProgrammingLanguage | null;
  code_submission?: {
    passed_tests: number;
    total_tests: number;
    score_percent: number;
  } | null;
};

// Extract plain text from a .docx file in the browser using mammoth.
export async function docxToText(file: File): Promise<string> {
  const mammoth = await import("mammoth/mammoth.browser");
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value ?? "";
}

// Stable per-device identifier kept in localStorage.
export function getDeviceId(): string {
  const KEY = "quizDeviceId";
  let id = localStorage.getItem(KEY);
  if (!id) {
    id =
      (crypto.randomUUID?.() ?? `dev-${Date.now()}-${Math.random().toString(36).slice(2)}`) +
      "-" +
      Math.random().toString(36).slice(2, 8);
    localStorage.setItem(KEY, id);
  }
  return id;
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// A random permutation of indices 0..n-1.
export function permutation(n: number): number[] {
  return shuffle(Array.from({ length: n }, (_, i) => i));
}

// Reorder a question's options by `order` and remap the correct index.
export function applyOptionOrder(q: QuizQuestion, order: number[]): QuizQuestion {
  if (!order || order.length !== q.options.length) return q;
  const options = order.map((i) => q.options[i]);
  return { ...q, options };
}