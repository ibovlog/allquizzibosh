export type ImportedQuestion = {
  prompt: string;
  options: string[];
  correct_index: number;
  pdf_number: number | null;
};

export type QuestionImportResult = {
  questions: ImportedQuestion[];
  errors: string[];
  coding?: import("./coding-import").CodingImportResult;
};

export const QUESTION_TEMPLATE_HEADERS = [
  "Sual nömrəsi",
  "Sual mətni",
  "Variant A",
  "Variant B",
  "Variant C",
  "Variant D",
  "Variant E",
  "Düzgün cavab",
] as const;

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase("az-AZ")
    .replace(/[əƏ]/g, "e")
    .replace(/[ıI]/g, "i")
    .replace(/[öÖ]/g, "o")
    .replace(/[üÜ]/g, "u")
    .replace(/[şŞ]/g, "s")
    .replace(/[çÇ]/g, "c")
    .replace(/[ğĞ]/g, "g")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function cellText(value: unknown): string {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value).trim();
}

function findColumn(headers: string[], aliases: string[]): number {
  return headers.findIndex((header) => aliases.includes(header));
}

export function parseQuestionRows(input: unknown[][]): QuestionImportResult {
  const rows = input.filter((row) => Array.isArray(row));
  const headerIndex = rows.findIndex((row) => row.some((cell) => cellText(cell) !== ""));
  if (headerIndex < 0) return { questions: [], errors: ["Fayl boşdur."] };

  const headers = (rows[headerIndex] ?? []).map(normalizeHeader);
  const numberCol = findColumn(headers, [
    "sual nomresi",
    "sual no",
    "nomre",
    "no",
    "question number",
  ]);
  const promptCol = findColumn(headers, ["sual metni", "sual", "question", "question text"]);
  const correctCol = findColumn(headers, [
    "duzgun cavab",
    "dogru cavab",
    "correct",
    "correct answer",
  ]);
  const optionCols = ["a", "b", "c", "d", "e"].map((letter) =>
    findColumn(headers, [`variant ${letter}`, letter, `option ${letter}`, `cavab ${letter}`]),
  );

  const missing: string[] = [];
  if (promptCol < 0) missing.push("Sual mətni");
  if (correctCol < 0) missing.push("Düzgün cavab");
  optionCols.slice(0, 2).forEach((column, index) => {
    if (column < 0) missing.push(`Variant ${String.fromCharCode(65 + index)}`);
  });
  if (missing.length > 0) {
    return {
      questions: [],
      errors: [`Çatışmayan sütunlar: ${missing.join(", ")}. Nümunə şablonu endirib istifadə edin.`],
    };
  }

  const questions: ImportedQuestion[] = [];
  const errors: string[] = [];
  const seenNumbers = new Map<number, number>();

  rows.slice(headerIndex + 1).forEach((row, offset) => {
    const sheetRow = headerIndex + offset + 2;
    if (row.every((cell) => cellText(cell) === "")) return;
    const prompt = cellText(row[promptCol]);
    const rawOptions = optionCols.map((column) => (column < 0 ? "" : cellText(row[column])));
    const correctRaw = cellText(row[correctCol]);
    const numberRaw = numberCol < 0 ? "" : cellText(row[numberCol]);

    if (!prompt) {
      errors.push(`Sətir ${sheetRow}: sual mətni boşdur.`);
      return;
    }
    if (!rawOptions[0] || !rawOptions[1]) {
      errors.push(`Sətir ${sheetRow}: ən azı A və B variantları doldurulmalıdır.`);
      return;
    }
    const firstEmpty = rawOptions.findIndex((option) => !option);
    if (firstEmpty >= 0 && rawOptions.slice(firstEmpty).some(Boolean)) {
      errors.push(
        `Sətir ${sheetRow}: variantlar aralıqsız doldurulmalıdır (boş variantdan sonra dolu variant var).`,
      );
      return;
    }
    const options = rawOptions.filter(Boolean);
    const answerMatch = correctRaw
      .toLocaleUpperCase("az-AZ")
      .match(/^(?:VARIANT\s+)?([A-E])(?:[.)])?$/);
    const numericAnswer = /^[1-5]$/.test(correctRaw) ? Number(correctRaw) - 1 : -1;
    const correctIndex = answerMatch ? (answerMatch[1] ?? "A").charCodeAt(0) - 65 : numericAnswer;
    if (correctIndex < 0 || correctIndex >= options.length) {
      errors.push(
        `Sətir ${sheetRow}: düzgün cavab doldurulmuş variantın hərfi olmalıdır (məs. A, B, C).`,
      );
      return;
    }

    let pdfNumber: number | null = null;
    if (numberRaw) {
      const parsed = Number(numberRaw);
      if (!Number.isInteger(parsed) || parsed < 1) {
        errors.push(`Sətir ${sheetRow}: sual nömrəsi müsbət tam ədəd olmalıdır.`);
        return;
      }
      pdfNumber = parsed;
      const previousRow = seenNumbers.get(parsed);
      if (previousRow !== undefined) {
        errors.push(`Sətir ${sheetRow}: ${parsed} nömrəli sual sətir ${previousRow}-də artıq var.`);
        return;
      }
      seenNumbers.set(parsed, sheetRow);
    }
    questions.push({ prompt, options, correct_index: correctIndex, pdf_number: pdfNumber });
  });

  if (questions.length === 0 && errors.length === 0)
    errors.push("Şablonda heç bir sual sətri yoxdur.");
  if (questions.length > 2000) errors.push("Bir faylda ən çox 2000 sual ola bilər.");
  return { questions, errors };
}

export function parseCsvRows(text: string): unknown[][] {
  const source = text.replace(/^\uFEFF/, "");
  const firstLine = source.split(/\r?\n/, 1)[0] ?? "";
  const delimiters = [";", ",", "\t"];
  const delimiter = delimiters.reduce(
    (best, candidate) =>
      candidate.split("").length > 0 &&
      firstLine.split(candidate).length > firstLine.split(best).length
        ? candidate
        : best,
    ";",
  );
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < source.length; index++) {
    const char = source[index] ?? "";
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && source[index + 1] === "\n") index++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export async function parseQuestionFile(file: File): Promise<QuestionImportResult> {
  if (file.size > 10 * 1024 * 1024)
    return { questions: [], errors: ["Faylın ölçüsü 10 MB-dan çox ola bilməz."] };
  const name = file.name.toLocaleLowerCase("az-AZ");
  try {
    if (name.endsWith(".xlsx")) {
      const { readSheet } = await import("read-excel-file/browser");
      const rows = (await readSheet(file)) as unknown[][];
      const { isCodingTemplate, parseCodingRows } = await import("./coding-import");
      if (isCodingTemplate(rows)) {
        const coding = parseCodingRows(rows);
        return { questions: [], errors: coding.errors, coding };
      }
      return parseQuestionRows(rows);
    }
    if (name.endsWith(".csv")) return parseQuestionRows(parseCsvRows(await file.text()));
    return { questions: [], errors: ["Yalnız .xlsx və ya .csv faylı seçin."] };
  } catch {
    return {
      questions: [],
      errors: ["Fayl oxunmadı. Faylın korlanmadığını və şablona uyğun olduğunu yoxlayın."],
    };
  }
}

export async function downloadQuestionTemplate(): Promise<void> {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  await writeExcelFile([
    [...QUESTION_TEMPLATE_HEADERS],
    [1, "Paytaxtımız hansı şəhərdir?", "Gəncə", "Bakı", "Şuşa", "Sumqayıt", "Naxçıvan", "B"],
    [2, "2 + 2 neçə edir?", "3", "4", "5", "6", "", "B"],
  ]).toFile("quiz-sual-sablonu.xlsx");
}
