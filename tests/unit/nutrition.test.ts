import { describe, expect, it } from "vitest";
import {
  applyCalorieFloor,
  calculateBmr,
  calculateMacros,
  calculateNutritionPlan,
  calculateTdee,
  plannedWeeklyChangeKg,
} from "../../src/domain/nutrition/calculate";

describe("calculateBmr (Mifflin-St Jeor)", () => {
  it("erkek: 10·80 + 6.25·180 − 5·30 + 5 = 1780", () => {
    expect(calculateBmr({ sex: "MALE", weightKg: 80, heightCm: 180, age: 30 })).toBe(1780);
  });

  it("kadın: 10·60 + 6.25·165 − 5·30 − 161 = 1320.25", () => {
    expect(calculateBmr({ sex: "FEMALE", weightKg: 60, heightCm: 165, age: 30 })).toBeCloseTo(1320.25);
  });

  it("aynı ölçülerde erkek ile kadın arasındaki fark 166 kcal", () => {
    const body = { weightKg: 70, heightCm: 170, age: 40 };
    const diff =
      calculateBmr({ sex: "MALE", ...body }) - calculateBmr({ sex: "FEMALE", ...body });
    expect(diff).toBe(166);
  });
});

describe("calculateTdee", () => {
  it("1780 · 1.55 (orta aktivite) = 2759", () => {
    expect(calculateTdee(1780, "MODERATE")).toBeCloseTo(2759);
  });

  it.each([
    ["SEDENTARY", 1.2],
    ["LIGHT", 1.375],
    ["MODERATE", 1.55],
    ["HIGH", 1.725],
    ["VERY_HIGH", 1.9],
  ] as const)("%s çarpanı %d", (level, factor) => {
    expect(calculateTdee(1000, level)).toBeCloseTo(1000 * factor);
  });
});

describe("plannedWeeklyChangeKg", () => {
  it("koruma hedefinde değişim 0", () => {
    expect(plannedWeeklyChangeKg("MAINTAIN", "FAST", 80)).toBe(0);
  });

  it("80 kg, yavaş kayıp: %0.5 → −0.4 kg", () => {
    expect(plannedWeeklyChangeKg("LOSE", "SLOW", 80)).toBeCloseTo(-0.4);
  });

  it("80 kg, hızlı kilo alma: %0.5 → +0.4 kg", () => {
    expect(plannedWeeklyChangeKg("GAIN", "FAST", 80)).toBeCloseTo(0.4);
  });

  // Sınır değer analizi: hızlı kayıpta %1 ile 1 kg tavanının kesiştiği nokta 100 kg
  it.each([
    [99, -0.99],
    [100, -1],
    [101, -1],
    [150, -1],
  ])("%d kg, hızlı kayıp → %d kg (en fazla 1 kg)", (weight, expected) => {
    expect(plannedWeeklyChangeKg("LOSE", "FAST", weight)).toBeCloseTo(expected);
  });
});

describe("applyCalorieFloor", () => {
  // Sınır değer analizi: alt sınırın bir altı, tam sınır, bir üstü
  it.each([
    ["FEMALE", 1199, 1200, true],
    ["FEMALE", 1200, 1200, false],
    ["FEMALE", 1201, 1201, false],
    ["MALE", 1499, 1500, true],
    ["MALE", 1500, 1500, false],
    ["MALE", 1501, 1501, false],
  ] as const)("%s, %d kcal → %d (sınıra çekildi: %s)", (sex, input, expected, clamped) => {
    expect(applyCalorieFloor(input, sex)).toEqual({ kcal: expected, clamped });
  });
});

describe("calculateMacros", () => {
  it("2319 kcal, 80 kg, kayıp: protein 160 g, yağ 64 g, karbonhidrat 275 g", () => {
    // protein: 80 · 2.0 = 160 g (640 kcal)
    // yağ: 2319 · 0.25 / 9 = 64.4 g (579.75 kcal)
    // karbonhidrat: (2319 − 640 − 579.75) / 4 = 274.8 g
    expect(calculateMacros(2319, 80, "LOSE")).toEqual({ proteinG: 160, fatG: 64, carbG: 275 });
  });

  it("yüksek kiloda protein kalorinin %40'ıyla sınırlanır", () => {
    // 150 · 2.0 = 300 g olurdu; tavan: 2000 · 0.4 / 4 = 200 g
    expect(calculateMacros(2000, 150, "LOSE").proteinG).toBe(200);
  });

  it("makroların kalorisi toplam hedefe yakın (yuvarlama payı ±10 kcal)", () => {
    const { proteinG, fatG, carbG } = calculateMacros(2500, 75, "GAIN");
    expect(Math.abs(proteinG * 4 + fatG * 9 + carbG * 4 - 2500)).toBeLessThanOrEqual(10);
  });
});

describe("calculateNutritionPlan", () => {
  it("30 yaş erkek, 180 cm, 80 kg, orta aktif, yavaş kayıp", () => {
    // BMR 1780 → TDEE 2759 → açık 0.4 · 7700 / 7 = 440 → hedef 2319
    expect(
      calculateNutritionPlan({
        sex: "MALE",
        age: 30,
        heightCm: 180,
        weightKg: 80,
        activityLevel: "MODERATE",
        goal: "LOSE",
        pace: "SLOW",
      }),
    ).toEqual({
      bmr: 1780,
      tdee: 2759,
      targetKcal: 2319,
      proteinG: 160,
      fatG: 64,
      carbG: 275,
      expectedWeeklyChangeKg: -0.4,
      clampedToFloor: false,
    });
  });

  it("hedef alt sınırın altına düşerse 1200'e çekilir ve beklenen kayıp yeniden hesaplanır", () => {
    // BMR 1320.25 → TDEE 1584.3 → açık 0.6 · 7700 / 7 = 660 → ham hedef 924 < 1200
    // beklenen: (1200 − 1584.3) · 7 / 7700 = −0.35 kg
    const plan = calculateNutritionPlan({
      sex: "FEMALE",
      age: 30,
      heightCm: 165,
      weightKg: 60,
      activityLevel: "SEDENTARY",
      goal: "LOSE",
      pace: "FAST",
    });
    expect(plan.targetKcal).toBe(1200);
    expect(plan.clampedToFloor).toBe(true);
    expect(plan.expectedWeeklyChangeKg).toBe(-0.35);
  });

  describe("kalori ayarı", () => {
    const input = {
      sex: "MALE" as const,
      age: 30,
      heightCm: 180,
      weightKg: 80,
      activityLevel: "MODERATE" as const,
      goal: "LOSE" as const,
      pace: "SLOW" as const,
    };

    it("ayar hedefe eklenir, beklenen değişim ve TDEE değişmez", () => {
      // TDEE 2759 (formül) − 200 → hedef 2319 − 200 = 2119
      const plan = calculateNutritionPlan(input, -200);
      expect(plan.targetKcal).toBe(2119);
      expect(plan.tdee).toBe(2759);
      expect(plan.expectedWeeklyChangeKg).toBe(-0.4);
    });

    it("ayarlı hedef alt sınırın altına inmez; beklenen değişim ayarlı harcamaya göre", () => {
      // TDEE 2759 − 1100 = 1659 → ham hedef 1219 < 1500; beklenen (1500 − 1659) · 7 / 7700
      const plan = calculateNutritionPlan(input, -1100);
      expect(plan.targetKcal).toBe(1500);
      expect(plan.clampedToFloor).toBe(true);
      expect(plan.expectedWeeklyChangeKg).toBe(-0.14);
    });
  });

  it("koruma hedefinde hedef kalori TDEE'ye eşit", () => {
    const plan = calculateNutritionPlan({
      sex: "MALE",
      age: 30,
      heightCm: 180,
      weightKg: 80,
      activityLevel: "MODERATE",
      goal: "MAINTAIN",
      pace: "SLOW",
    });
    expect(plan.targetKcal).toBe(plan.tdee);
    expect(plan.expectedWeeklyChangeKg).toBe(0);
  });
});