import type { ProgrammingLanguage } from "./code-runner";

export type ImportedCodingQuestion = {
  number: number | null;
  prompt: string;
  programming_language: ProgrammingLanguage;
  starter_code: string;
  solution_code: string;
  test_cases: { input: string; expected_output: string | null; is_hidden: boolean }[];
};

export type CodingImportResult = { questions: ImportedCodingQuestion[]; errors: string[] };

function norm(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("az-AZ")
    .replace(/[əƏ]/g, "e").replace(/[ıI]/g, "i").replace(/[öÖ]/g, "o").replace(/[üÜ]/g, "u")
    .replace(/[şŞ]/g, "s").replace(/[çÇ]/g, "c").replace(/[ğĞ]/g, "g")
    .replace(/[^a-z0-9№]+/g, " ")
    .replace(/\bixtiyari\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function text(value: unknown): string {
  if (value == null) return "";
  return String(value).replace(/\r\n/g, "\n").replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
}

/** True when the header row belongs to the coding-task template. */
export function isCodingTemplate(rows: unknown[][]): boolean {
  const header = rows.find((row) => Array.isArray(row) && row.some((c) => text(c).trim() !== ""));
  return !!header && header.map(norm).includes("duzgun kod");
}

export function parseCodingRows(input: unknown[][]): CodingImportResult {
  const rows = input.filter((row) => Array.isArray(row));
  const headerIndex = rows.findIndex((row) => row.some((c) => text(c).trim() !== ""));
  if (headerIndex < 0) return { questions: [], errors: ["Fayl boşdur."] };
  const headers = (rows[headerIndex] ?? []).map(norm);
  const col = (name: string) => headers.indexOf(name);
  const c = {
    number: headers.findIndex((h) => h === "№" || h === "no" || h === "nomre"),
    lang: col("dil"),
    kind: col("nov"),
    title: col("basliq az"),
    desc: col("tesvir az"),
    starter: col("baslangic kod"),
    solution: col("duzgun kod"),
    sampleIn: col("numune giris"),
    sampleOut: col("numune cixis"),
    hiddenIn: [1, 2, 3].map((n) => col(`gizli test ${n} giris`)),
    hiddenOut: [1, 2, 3].map((n) => col(`gizli test ${n} cixis`)),
  };
  const missing: string[] = [];
  if (c.lang < 0) missing.push("Dil");
  if (c.title < 0) missing.push("Başlıq (az)");
  if (c.desc < 0) missing.push("Təsvir (az)");
  if (c.solution < 0) missing.push("Düzgün kod");
  if (c.sampleIn < 0) missing.push("Nümunə giriş");
  if (c.hiddenIn[0]! < 0) missing.push("Gizli test 1 giriş");
  if (missing.length) return { questions: [], errors: [`Çatışmayan sütunlar: ${missing.join(", ")}.`] };

  const questions: ImportedCodingQuestion[] = [];
  const errors: string[] = [];
  const get = (row: unknown[], i: number) => (i < 0 ? "" : text(row[i]));

  rows.slice(headerIndex + 1).forEach((row, offset) => {
    const line = headerIndex + offset + 2;
    if (row.every((cell) => text(cell).trim() === "")) return;
    const langRaw = get(row, c.lang).trim().toLowerCase().replace("c++", "cpp");
    const lang = (["python", "java", "cpp"] as const).find((l) => langRaw.startsWith(l));
    const kind = get(row, c.kind).trim().toLowerCase();
    const title = get(row, c.title).trim();
    const desc = get(row, c.desc).trim();
    const solution = get(row, c.solution);
    if (!lang) return void errors.push(`Sətir ${line}: dil python, java və ya cpp olmalıdır.`);
    if (kind && kind !== "stdin") return void errors.push(`Sətir ${line}: yalnız "stdin" növü dəstəklənir.`);
    if (!title) return void errors.push(`Sətir ${line}: başlıq (az) boşdur.`);
    if (!desc) return void errors.push(`Sətir ${line}: təsvir (az) boşdur.`);
    if (!solution.trim()) return void errors.push(`Sətir ${line}: düzgün kod boşdur.`);
    const sampleIn = get(row, c.sampleIn);
    if (!sampleIn.trim()) return void errors.push(`Sətir ${line}: nümunə giriş boşdur.`);
    const hidden = c.hiddenIn
      .map((ci, i) => ({ input: get(row, ci), out: get(row, c.hiddenOut[i]!) }))
      .filter((t) => t.input.trim() !== "");
    if (hidden.length === 0) return void errors.push(`Sətir ${line}: ən azı 1 gizli test girişi lazımdır.`);
    const numRaw = get(row, c.number).trim();
    const num = /^\d+$/.test(numRaw) ? Number(numRaw) : null;
    const sampleOut = get(row, c.sampleOut);
    questions.push({
      number: num,
      prompt: `## ${title}\n\n${desc}`,
      programming_language: lang,
      starter_code: get(row, c.starter),
      solution_code: solution,
      test_cases: [
        { input: sampleIn, expected_output: sampleOut.trim() ? sampleOut : null, is_hidden: false },
        ...hidden.map((t) => ({ input: t.input, expected_output: t.out.trim() ? t.out : null, is_hidden: true })),
      ],
    });
  });
  if (!questions.length && !errors.length) errors.push("Şablonda heç bir tapşırıq yoxdur.");
  if (questions.length > 200) errors.push("Bir faylda ən çox 200 tapşırıq ola bilər.");
  return { questions, errors };
}
