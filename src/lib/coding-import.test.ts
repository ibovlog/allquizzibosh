import { describe, expect, it } from "vitest";
import { isCodingTemplate, parseCodingRows } from "./coding-import";

const H = ["№", "Dil", "Bal", "Növ", "Başlıq (az)", "Təsvir (az)", "Başlanğıc kod (ixtiyari)", "Düzgün kod", "Nümunə giriş", "Nümunə çıxış (ixtiyari)", "Gizli test 1 giriş", "Gizli test 2 giriş", "Gizli test 1 çıxış (ixtiyari)", "Gizli test 2 çıxış (ixtiyari)"];

describe("Kod tapşırığı şablonu", () => {
  it("şablonu tanıyır və açıq + gizli testləri oxuyur", () => {
    const rows = [H, [1, "java", 3, "stdin", "Son söz", "Təsvir", "", "class Main{}", "Hello World", "5", "a", "b b", "1", ""]];
    expect(isCodingTemplate(rows)).toBe(true);
    const r = parseCodingRows(rows);
    expect(r.errors).toEqual([]);
    expect(r.questions[0]!.test_cases).toEqual([
      { input: "Hello World", expected_output: "5", is_hidden: false },
      { input: "a", expected_output: "1", is_hidden: true },
      { input: "b b", expected_output: null, is_hidden: true },
    ]);
  });

  it("sinif növünü və yanlış dili rədd edir", () => {
    const r = parseCodingRows([H, [1, "python", 3, "sinif", "T", "D", "", "x", "1", "", "2", "", "", ""], [2, "ruby", 3, "stdin", "T", "D", "", "x", "1", "", "2", "", "", ""]]);
    expect(r.questions).toHaveLength(0);
    expect(r.errors).toHaveLength(2);
  });
});
