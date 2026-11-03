import { describe, expect, it } from "vitest";
import { formatReps, formatSignedKcal, formatSignedKg, programWeek } from "../../src/domain/training/program-view";

describe("formatReps", () => {
  it("aralığı tire ile gösterir", () => {
    expect(formatReps(8, 12)).toBe("8–12");
  });

  it("alt ve üst aynıysa tek sayı gösterir", () => {
    expect(formatReps(10, 10)).toBe("10");
  });
});

describe("programWeek", () => {
  const start = new Date("2026-10-01");

  it.each([
    ["2026-09-30", 1], // başlangıçtan önce
    ["2026-10-01", 1], // ilk gün
    ["2026-10-07", 1], // ilk haftanın son günü
    ["2026-10-08", 2], // ikinci haftanın ilk günü
    ["2026-10-28", 4], // 28. gün, son gün
    ["2026-11-15", 4], // bitişten sonra
  ])("%s → %d. hafta", (today, expected) => {
    expect(programWeek(start, new Date(today))).toBe(expected);
  });
});

describe("formatSignedKg", () => {
  it.each([
    [-0.4, "-0.4"],
    [0.2, "+0.2"],
    [0, "0"],
  ])("%d → %s", (kg, expected) => {
    expect(formatSignedKg(kg)).toBe(expected);
  });
});

describe("formatSignedKcal", () => {
  it.each([
    [-150, "-150"],
    [100, "+100"],
    [0, "0"],
  ])("%s → %s", (kcal, expected) => {
    expect(formatSignedKcal(kcal)).toBe(expected);
  });
});
