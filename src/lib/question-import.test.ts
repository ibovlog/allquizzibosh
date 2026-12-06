import { describe, expect, it } from "vitest";
import { parseCsvRows, parseQuestionRows, QUESTION_TEMPLATE_HEADERS } from "./question-import";

describe("Excel/CSV sual şablonu", () => {
  it("şablon sütunlarından sualı və düzgün cavabı oxuyur", () => {
    const result = parseQuestionRows([
      [...QUESTION_TEMPLATE_HEADERS],
      [12, "2 + 2 neçə edir?", "3", "4", "5", "", "", "B"],
    ]);
    expect(result.errors).toEqual([]);
    expect(result.questions).toEqual([
      { prompt: "2 + 2 neçə edir?", options: ["3", "4", "5"], correct_index: 1, pdf_number: 12 },
    ]);
  });

  it("yanlış cavab hərfinin olduğu sətri bildirir", () => {
    const result = parseQuestionRows([
      [...QUESTION_TEMPLATE_HEADERS],
      [1, "Sual", "A", "B", "", "", "", "E"],
    ]);
    expect(result.questions).toEqual([]);
    expect(result.errors).toEqual([
      "Sətir 2: düzgün cavab doldurulmuş variantın hərfi olmalıdır (məs. A, B, C).",
    ]);
  });

  it("təkrarlanan sual nömrəsini qəbul etmir", () => {
    const result = parseQuestionRows([
      [...QUESTION_TEMPLATE_HEADERS],
      [7, "Birinci", "A", "B", "", "", "", "A"],
      [7, "İkinci", "A", "B", "", "", "", "B"],
    ]);
    expect(result.questions).toHaveLength(1);
    expect(result.errors[0]).toContain("7 nömrəli sual sətir 2-də artıq var");
  });

  it("nöqtəli vergüllü CSV-də vergül və dırnağı düzgün oxuyur", () => {
    const rows = parseCsvRows(
      'Sual nömrəsi;Sual mətni;Variant A;Variant B;Düzgün cavab\n1;"Bakı, Azərbaycan";"Bəli";"Xeyr";A',
    );
    expect(rows[1]).toEqual(["1", "Bakı, Azərbaycan", "Bəli", "Xeyr", "A"]);
  });
});
