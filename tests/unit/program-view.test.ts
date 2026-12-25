import { describe, expect, it } from "vitest";
import {
  estimateDayMinutes,
  planRemainingWeek,
  formatReps,
  formatSignedKcal,
  formatSignedKg,
  programWeek,
  weekdayIndex,
} from "../../src/domain/training/program-view";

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
    [-0.4, "-0,4"],
    [0.2, "+0,2"],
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

describe("estimateDayMinutes", () => {
  it("ısınma, hareket hazırlığı, çalışma ve setler arası dinlenmeyi toplar", () => {
    // 8 dk ısınma + (150 + 3×45 + 2×80) + (150 + 4×45 + 3×50) = 8 dk + 925 sn ≈ 23 dk
    expect(estimateDayMinutes([{ sets: 3, restSec: 80 }, { sets: 4, restSec: 50 }])).toBe(23);
  });

  it("5 hareket × 3 set, 90 sn dinlenme yaklaşık 47 dakika", () => {
    const day = Array.from({ length: 5 }, () => ({ sets: 3, restSec: 90 }));
    expect(estimateDayMinutes(day)).toBe(47);
  });

  it("hareket yoksa 0 döner", () => {
    expect(estimateDayMinutes([])).toBe(0);
  });
});

describe("weekdayIndex", () => {
  it("Pazartesi 0, Pazar 6 döner", () => {
    expect(weekdayIndex("2026-11-09")).toBe(0);
    expect(weekdayIndex("2026-11-15")).toBe(6);
  });
});

describe("planRemainingWeek", () => {
  const ids = ["push", "pull", "legs"];

  it("hafta başında önerilen günlere sırayla yerleştirir", () => {
    const plan = planRemainingWeek(ids, new Set(), new Set(), 0);
    expect([...plan]).toEqual([
      [0, "push"],
      [2, "pull"],
      [4, "legs"],
    ]);
  });

  it("yapılan antrenmanı ve kayıtlı günü atlar", () => {
    // Pazartesi push yapıldı, bugün çarşamba
    const plan = planRemainingWeek(ids, new Set(["push"]), new Set([0]), 2);
    expect([...plan]).toEqual([
      [2, "pull"],
      [4, "legs"],
    ]);
  });

  it("önerilen günler yetmezse diğer boş günleri kullanır", () => {
    // Bugün cuma, hiçbiri yapılmadı: cuma, cumartesi, pazar
    const plan = planRemainingWeek(ids, new Set(), new Set(), 4);
    expect([...plan]).toEqual([
      [4, "push"],
      [5, "pull"],
      [6, "legs"],
    ]);
  });

  it("hafta yetmezse sığanlar kadar planlar", () => {
    expect(planRemainingWeek(ids, new Set(), new Set(), 6).size).toBe(1);
  });

  it("hepsi yapıldıysa plan boş", () => {
    expect(planRemainingWeek(ids, new Set(ids), new Set(), 3).size).toBe(0);
  });
});
