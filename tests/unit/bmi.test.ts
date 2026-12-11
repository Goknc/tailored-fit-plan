import { describe, expect, it } from "vitest";
import { calculateBmi, canChooseWeightLoss } from "../../src/domain/profile/bmi";
import { onboardingSchema } from "../../src/domain/profile/onboarding-schema";

describe("calculateBmi", () => {
  it("80 kg, 180 cm → 24.7", () => {
    expect(calculateBmi(80, 180)).toBeCloseTo(24.69, 2);
  });

  it("dünkü test verisi: 36 kg, 230 cm → 6.8", () => {
    expect(calculateBmi(36, 230)).toBeCloseTo(6.8, 1);
  });
});

describe("canChooseWeightLoss", () => {
  // Sınır değer analizi: 200 cm'de VKİ 18.5 tam olarak 74 kg'a denk gelir
  it.each([
    [73.9, false],
    [74, true],
    [74.1, true],
  ])("200 cm, %d kg → %s", (weight, expected) => {
    expect(canChooseWeightLoss(weight, 200)).toBe(expected);
  });
});

describe("onboardingSchema: VKİ ile hedef kontrolü", () => {
  const base = {
    kvkk: true,
    disclaimer: true,
    crossBorder: true,
    sex: "MALE",
    birthDate: "1990-01-01",
    heightCm: 230,
    weightKg: 36,
    goal: "LOSE",
    pace: "SLOW",
    activityLevel: "LIGHT",
    trainingEnv: "GYM",
    daysPerWeek: 3,
    experience: "BEGINNER",
    splitType: "AUTO",
    dietPrefs: [],
    excludedFoods: "",
    mealsPerDay: 4,
    portionStyle: "VARIED" as const,
    trackMeasurements: false,
    limitations: [],
  } as const;

  it("zayıf VKİ ile kilo verme hedefini reddeder, hata goal alanında", () => {
    const result = onboardingSchema.safeParse(base);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["goal"]);
  });

  it("aynı ölçülerle kilo korumayı kabul eder", () => {
    expect(onboardingSchema.safeParse({ ...base, goal: "MAINTAIN" }).success).toBe(true);
  });

  it("normal VKİ ile kilo vermeyi kabul eder", () => {
    expect(onboardingSchema.safeParse({ ...base, heightCm: 180, weightKg: 85 }).success).toBe(true);
  });
});