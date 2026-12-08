export const PROGRAMMING_LANGUAGES = ["python", "java", "cpp"] as const;
export type ProgrammingLanguage = (typeof PROGRAMMING_LANGUAGES)[number];

export const LANGUAGE_LABELS: Record<ProgrammingLanguage, string> = {
  python: "Python 3.12",
  java: "Java 21",
  cpp: "C++ (GCC 13.2)",
};

export const DEFAULT_STARTER_CODE: Record<ProgrammingLanguage, string> = {
  python: "# Girişi input() ilə oxuyun və nəticəni print() ilə yazın\n\n",
  java: "import java.util.*;\n\n// Qayda: Main sinfini public yazmayın\nclass Main {\n    public static void main(String[] args) {\n        Scanner scanner = new Scanner(System.in);\n        // Kodunuzu buraya yazın\n    }\n}\n",
  cpp: "#include <iostream>\n\nint main() {\n    // Kodunuzu buraya yazın\n    return 0;\n}\n",
};

export type CodingTestCaseInput = {
  input: string;
  expected_output: string;
  is_hidden: boolean;
};

export type PublicCodingTest = CodingTestCaseInput & {
  id: string;
  position: number;
};

export type CodeTestStatus = "passed" | "wrong_answer" | "runtime_error" | "compile_error" | "timeout" | "service_error";

export type CodeTestResult = {
  index: number;
  is_hidden: boolean;
  passed: boolean;
  status: CodeTestStatus;
  input?: string;
  expected_output?: string;
  actual_output?: string;
  error?: string;
};

export type CodeRunResult = {
  mode: "test" | "submit";
  passed_tests: number;
  total_tests: number;
  score_percent: number;
  results: CodeTestResult[];
  created_at?: string;
};

export function normalizeProgramOutput(value: string): string {
  return value.replace(/\r\n?/g, "\n").replace(/[ \t]+$/gm, "").trimEnd();
}

export function outputsMatch(actual: string, expected: string): boolean {
  return normalizeProgramOutput(actual) === normalizeProgramOutput(expected);
}

export function calculateCodeScore(passed: number, total: number): number {
  if (total <= 0 || passed <= 0) return 0;
  return Math.round((Math.min(passed, total) / total) * 10000) / 100;
}

export function formatEarnedScore(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}
