import { describe, expect, it } from "vitest";
import { earliestStartedAt, remainingExamSeconds } from "./exam-timer";

describe("qorunan imtahan taymeri", () => {
  it("yenidən girişdə ilk başlama vaxtını dəyişmir", () => {
    const first = "2026-12-05T20:00:00.000Z";
    const laterLogin = new Date("2026-12-05T20:02:00.000Z");
    expect(remainingExamSeconds(first, 10, laterLogin)).toBe(480);
  });

  it("vaxt bitdikdə sıfır qaytarır", () => {
    expect(
      remainingExamSeconds("2026-12-05T20:00:00.000Z", 2, new Date("2026-12-05T20:03:00.000Z")),
    ).toBe(0);
  });

  it("limitsiz imtahanda taymer qaytarmır", () => {
    expect(remainingExamSeconds("2026-12-05T20:00:00.000Z", 0)).toBeNull();
  });

  it("sıra və açar vaxtları fərqlidirsə ən erkən vaxtı seçir", () => {
    expect(earliestStartedAt(["2026-12-05T20:03:00.000Z", "2026-12-05T20:01:00.000Z"])).toBe(
      "2026-12-05T20:01:00.000Z",
    );
  });
});
