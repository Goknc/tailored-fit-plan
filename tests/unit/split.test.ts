import { describe, expect, it } from "vitest";
import { recommendSplit, resolveSplit, SPLIT_DAYS } from "../../src/domain/training/split";
import { buildWeekLayout } from "../../src/domain/training/week-layout";

describe("recommendSplit", () => {
  it.each([
    [2, "BEGINNER", "FULL_BODY"],
    [3, "ADVANCED", "FULL_BODY"],
    [4, "BEGINNER", "UPPER_LOWER"],
    [5, "INTERMEDIATE", "UPPER_LOWER"],
    [5, "ADVANCED", "PPL"],
    [6, "BEGINNER", "UPPER_LOWER"],
    [6, "INTERMEDIATE", "PPL"],
  ] as const)("%d gün, %s → %s", (days, experience, expected) => {
    expect(recommendSplit(days, experience)).toBe(expected);
  });
});

describe("resolveSplit", () => {
  it("uyumlu seçime dokunmaz", () => {
    expect(resolveSplit("PPL", 6, "INTERMEDIATE")).toEqual({ split: "PPL", adjusted: false });
  });

  it("uyumsuz seçimde önerilene geçer ve bildirir (2 günlük PPL)", () => {
    expect(resolveSplit("PPL", 2, "BEGINNER")).toEqual({ split: "FULL_BODY", adjusted: true });
  });

  it("ekipmansız ortamda PPL ve Bro Split yerine uygun bölüme geçer", () => {
    expect(resolveSplit("PPL", 6, "ADVANCED", "BODYWEIGHT")).toEqual({ split: "UPPER_LOWER", adjusted: true });
    expect(resolveSplit("BRO_SPLIT", 5, "BEGINNER", "BODYWEIGHT")).toEqual({ split: "UPPER_LOWER", adjusted: true });
    expect(resolveSplit("AUTO", 6, "INTERMEDIATE", "BODYWEIGHT")).toEqual({ split: "UPPER_LOWER", adjusted: false });
  });

  it("AUTO seçiminde öneri kullanılır, bu bir düzeltme sayılmaz", () => {
    expect(resolveSplit("AUTO", 4, "BEGINNER")).toEqual({ split: "UPPER_LOWER", adjusted: false });
  });

  it("önerilen split her gün sayısı için gün sayısıyla uyumlu", () => {
    for (const days of [2, 3, 4, 5, 6]) {
      for (const exp of ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const) {
        const split = recommendSplit(days, exp);
        expect(SPLIT_DAYS[split]).toContain(days);
      }
    }
  });
});

describe("buildWeekLayout", () => {
  const keys = (split: Parameters<typeof buildWeekLayout>[0], days: number) =>
    buildWeekLayout(split, days).map((d) => d.key);

  it("PPL 5 gün: dönüşümlü push, pull, legs, push, pull", () => {
    expect(keys("PPL", 5)).toEqual(["push", "pull", "legs", "push", "pull"]);
    expect(resolveSplit("PPL", 5, "INTERMEDIATE")).toEqual({ split: "PPL", adjusted: false });
    expect(resolveSplit("PPL", 4, "BEGINNER")).toEqual({ split: "PPL", adjusted: false });
  });

  it("PPL 6 gün: push, pull, legs iki tur", () => {
    expect(keys("PPL", 6)).toEqual(["push", "pull", "legs", "push", "pull", "legs"]);
  });

  it("Upper/Lower 5 gün: upper ile başlar, dönüşümlü gider", () => {
    expect(keys("UPPER_LOWER", 5)).toEqual(["upper", "lower", "upper", "lower", "upper"]);
  });

  it("Full Body 3 gün: A, B, A", () => {
    expect(keys("FULL_BODY", 3)).toEqual(["full_body_a", "full_body_b", "full_body_a"]);
  });

  it("Bro Split 5 gün: göğüs, sırt, bacak, omuz, kol", () => {
    expect(keys("BRO_SPLIT", 5)).toEqual(["chest", "back", "legs", "shoulders", "arms"]);
  });

  it("her uyumlu split ve gün sayısı için gün sayısı kadar gün üretir", () => {
    for (const [split, allowed] of Object.entries(SPLIT_DAYS)) {
      for (const days of allowed) {
        expect(buildWeekLayout(split as keyof typeof SPLIT_DAYS, days)).toHaveLength(days);
      }
    }
  });

  it("her günün en az bir hedef kası var", () => {
    for (const day of buildWeekLayout("BRO_SPLIT", 6)) {
      expect(day.focus.length).toBeGreaterThan(0);
    }
  });
});