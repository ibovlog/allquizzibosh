import { describe, expect, it } from "vitest";
import { calculateCodeScore, formatEarnedScore, normalizeProgramOutput, outputsMatch } from "@/lib/code-runner";

describe("kod çıxışının yoxlanması", () => {
  it("sətir sonu boşluqları və yeni sətir fərqləri nəticəni dəyişmir", () => {
    expect(normalizeProgramOutput("5  \r\n6\t\r\n")).toBe("5\n6");
    expect(outputsMatch("5\n", "5")).toBe(true);
  });

  it("mətnin əvvəlindəki və içindəki fərqlər yanlış cavab sayılır", () => {
    expect(outputsMatch(" 5", "5")).toBe(false);
    expect(outputsMatch("5 6", "56")).toBe(false);
  });
});

describe("kod balı", () => {
  it("3 testdən 2-si keçəndə 66.67 faiz verir", () => {
    expect(calculateCodeScore(2, 3)).toBe(66.67);
  });

  it("test yoxdursa bal sıfır olur", () => {
    expect(calculateCodeScore(0, 0)).toBe(0);
    expect(calculateCodeScore(5, 0)).toBe(0);
  });

  it("yekun balı lazımsız sıfırlar olmadan göstərir", () => {
    expect(formatEarnedScore(1.5)).toBe("1.5");
    expect(formatEarnedScore(2)).toBe("2");
  });
});
