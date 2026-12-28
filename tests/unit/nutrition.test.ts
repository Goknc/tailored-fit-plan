import { describe, expect, it } from "vitest";
import {
  applyCalorieFloor,
  calculateBmr,
  calculateMacros,
  calculateNutritionPlan,
  calculateTdee,
  plannedWeeklyChangeKg,
  proteinWeightKg,
  trainingKcalPerDay,
} from "../../src/domain/nutrition/calculate";
import { MAX_DEFICIT_SHARE, MIN_KCAL } from "../../src/domain/nutrition/constants";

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
  it.each([
    ["SEDENTARY", 1.35],
    ["LIGHT", 1.45],
    ["MODERATE", 1.55],
    ["HIGH", 1.7],
    ["VERY_HIGH", 1.85],
  ] as const)("antrenmansız %s çarpanı %d", (level, factor) => {
    expect(calculateTdee(1000, level, 0)).toBeCloseTo(1000 * factor);
  });

  it("antrenman ayrıca eklenir: haftada 4 saat, net 4 MET", () => {
    // 2400 / 24 = 100 kcal/saat · 4 · 4 saat / 7 gün = 228.6
    expect(trainingKcalPerDay(2400, 4)).toBeCloseTo(228.57, 1);
    expect(calculateTdee(2400, "SEDENTARY", 4)).toBeCloseTo(3240 + 228.57, 1);
  });
});

describe("proteinWeightKg", () => {
  it("VKİ 25'e kadar gerçek kilo, üstünde fazlalığın dörtte biri", () => {
    expect(proteinWeightKg(80, 180)).toBe(80);
    expect(proteinWeightKg(81, 180)).toBe(81);
    // 81 + 0.25 · (160 − 81) = 100.75
    expect(proteinWeightKg(160, 180)).toBeCloseTo(100.75);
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

  it("düşük karbonhidratta kalori ve protein aynı kalır, karbonhidrat %20'ye iner, kalan yağdan gelir", () => {
    // 2000 kcal: protein 70 · 1.6 = 112 g (448 kcal), karbonhidrat 400 / 4 = 100 g, yağ (2000 − 400 − 448) / 9 = 128 g
    expect(calculateMacros(2000, 70, "MAINTAIN", true)).toEqual({ proteinG: 112, carbG: 100, fatG: 128 });
    expect(calculateMacros(2000, 70, "MAINTAIN").proteinG).toBe(112);
  });

  it("düşük karbonhidratta protein tavana dayansa da yağ kalorinin %40'ının altına inmez", () => {
    expect(calculateMacros(1500, 200, "LOSE", true).fatG).toBe(Math.round((1500 * 0.4) / 9));
  });
});

describe("calculateNutritionPlan", () => {
  const base = {
    sex: "MALE",
    age: 30,
    heightCm: 180,
    weightKg: 80,
    activityLevel: "MODERATE",
    daysPerWeek: 4,
    goal: "LOSE",
    pace: "SLOW",
  } as const;

  it("30 yaş erkek, 180 cm, 80 kg, orta aktif, 4 gün, yavaş kayıp", () => {
    // BMR 1780 → 1780 · 1.55 + 169.5 = 2928.5 → açık 0.4 · 7700 / 7 = 440 → sınır %15 = 439.3
    expect(calculateNutritionPlan(base)).toEqual({
      bmr: 1780,
      tdee: 2929,
      targetKcal: 2489,
      proteinG: 160,
      fatG: 69,
      carbG: 307,
      expectedWeeklyChangeKg: -0.4,
      clampedToFloor: false,
    });
  });

  it.each([
    ["SLOW", 3169, -0.51],
    ["MEDIUM", 2890, -0.76],
    ["FAST", 2629, -1],
  ] as const)("160 kg, hareketsiz, 4 gün antrenman, %s → %d kcal", (pace, kcal, change) => {
    // BMR 2580 → 2580 · 1.35 + 245.7 = 3728.7
    const plan = calculateNutritionPlan({ ...base, weightKg: 160, activityLevel: "SEDENTARY", pace });
    expect(plan.tdee).toBe(3729);
    expect(plan.targetKcal).toBe(kcal);
    expect(plan.expectedWeeklyChangeKg).toBe(change);
    // 100.75 kg düzeltilmiş kilo · 2 g
    expect(plan.proteinG).toBe(202);
  });

  it("hedef alt sınırın altına düşerse 1200'e çekilir ve beklenen kayıp yeniden hesaplanır", () => {
    // BMR 1000 → 1350 + 47.6 = 1397.6 → ham hedef ≈ 978; beklenen (1200 − 1397.6) · 7 / 7700
    const plan = calculateNutritionPlan({
      ...base, sex: "FEMALE", age: 60, heightCm: 153.76, weightKg: 50, activityLevel: "SEDENTARY", daysPerWeek: 2, pace: "FAST",
    });
    expect(plan.targetKcal).toBe(1200);
    expect(plan.clampedToFloor).toBe(true);
    expect(plan.expectedWeeklyChangeKg).toBe(-0.18);
  });

  it("kalori ayarı hedefe eklenir, formüldeki harcama değişmez", () => {
    const plan = calculateNutritionPlan({ ...base, weightKg: 70 }, 200);
    const plain = calculateNutritionPlan({ ...base, weightKg: 70 });
    expect(plan.targetKcal - plain.targetKcal).toBe(200);
    expect(plan.tdee).toBe(plain.tdee);
    expect(plan.expectedWeeklyChangeKg).toBe(plain.expectedWeeklyChangeKg);
  });

  it("ayarlı hedef de alt sınırın altına inmez", () => {
    const plan = calculateNutritionPlan(base, -1300);
    expect(plan.targetKcal).toBe(1500);
    expect(plan.clampedToFloor).toBe(true);
  });

  it("koruma hedefinde hedef kalori TDEE'ye eşit", () => {
    const plan = calculateNutritionPlan({ ...base, goal: "MAINTAIN" });
    expect(plan.targetKcal).toBe(plan.tdee);
    expect(plan.expectedWeeklyChangeKg).toBe(0);
  });

  it("bütün profil birleşimlerinde kurallar tutar", () => {
    const levels = ["SEDENTARY", "LIGHT", "MODERATE", "HIGH", "VERY_HIGH"] as const;
    const paces = ["SLOW", "MEDIUM", "FAST"] as const;
    const goals = ["LOSE", "MAINTAIN", "MUSCLE", "GAIN"] as const;
    const problems: string[] = [];
    let checked = 0;
    for (const sex of ["MALE", "FEMALE"] as const)
      for (const age of [18, 30, 45, 60, 75])
        for (const heightCm of [120, 150, 165, 180, 195, 230])
          for (let weightKg = 35; weightKg <= 250; weightKg += 10)
            for (const goal of goals) {
              const bmi = weightKg / (heightCm / 100) ** 2;
              if ((goal === "LOSE" && bmi < 18.5) || (goal === "GAIN" && bmi >= 25)) continue;
              for (const pace of paces) {
                const at = (level: (typeof levels)[number], daysPerWeek: number, p = pace) =>
                  calculateNutritionPlan({ sex, age, heightCm, weightKg, goal, pace: p, activityLevel: level, daysPerWeek });
                levels.forEach((level, l) => {
                  for (const days of [2, 4, 6]) {
                    checked++;
                    const r = at(level, days);
                    const fail = (rule: string) =>
                      problems.push(`${rule}: ${sex} ${age}y ${heightCm}cm ${weightKg}kg ${level} ${days}g ${goal} ${pace} ${JSON.stringify(r)}`);
                    if (!Object.values(r).every((v) => typeof v === "boolean" || Number.isFinite(v))) fail("sayı değil");
                    if (r.targetKcal < MIN_KCAL[sex]) fail("alt sınır");
                    if (Math.min(r.proteinG, r.carbG, r.fatG) <= 0) fail("makro yok");
                    if (Math.abs(r.proteinG * 4 + r.carbG * 4 + r.fatG * 9 - r.targetKcal) > 10) fail("makro toplamı");
                    if (l > 0 && r.targetKcal < at(levels[l - 1], days).targetKcal) fail("hareket artınca hedef düştü");
                    if (days > 2 && r.targetKcal < at(level, days - 2).targetKcal) fail("antrenman artınca hedef düştü");
                    if (goal !== "LOSE") continue;
                    if (r.expectedWeeklyChangeKg < -1) fail("haftada 1 kg'dan fazla");
                    if (!r.clampedToFloor && r.tdee - r.targetKcal > r.tdee * MAX_DEFICIT_SHARE[pace] + 1) fail("açık çok büyük");
                    if (!r.clampedToFloor && pace !== "SLOW" && r.targetKcal >= at(level, days, pace === "FAST" ? "MEDIUM" : "SLOW").targetKcal)
                      fail("hızlar aynı");
                  }
                });
              }
            }
    expect(problems.slice(0, 5)).toEqual([]);
    expect(checked).toBeGreaterThan(30_000);
  });
});
