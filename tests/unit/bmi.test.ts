import { describe, expect, it } from "vitest";
import { calculateBmi, canChooseWeightLoss, goalLimit } from "../../src/domain/profile/bmi";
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

describe("goalLimit", () => {
  // 180 cm: alt sınır 59.94 kg (VKİ 18.5), üst sınır 81 kg (VKİ 25); uyarı payı 0.5 VKİ = 1.62 kg
  it.each([
    ["LOSE", 61.6, null],
    ["LOSE", 61.5, "near"],
    ["LOSE", 60, "near"],
    ["LOSE", 59.9, "crossed"],
    ["LOSE", 59, "crossed"],
    ["GAIN", 79.3, null],
    ["GAIN", 79.4, "near"],
    ["GAIN", 80.9, "near"],
    ["GAIN", 81, "crossed"],
    ["MAINTAIN", 59, null],
    ["MUSCLE", 90, null],
  ] as const)("%s, 180 cm, %d kg → %s", (goal, weight, status) => {
    expect(goalLimit(goal, weight, 180)?.status ?? null).toBe(status);
  });

  it("sınır kiloyu ve önerilen hedefi verir", () => {
    expect(goalLimit("LOSE", 59, 180)).toMatchObject({ limitKg: 60, nextGoal: "MAINTAIN" });
    expect(goalLimit("GAIN", 81, 180)).toMatchObject({ limitKg: 81, nextGoal: "MUSCLE" });
  });
});

describe("onboardingSchema: VKİ ile hedef kontrolü", () => {
  const base = {
    kvkk: true,
    disclaimer: true,
    crossBorder: true,
    sex: "MALE",
    age: 36,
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

  it.each([
    [17, false],
    [18, true],
    [75, true],
    [76, false],
  ])("yaş sınırı: %d → %s", (age, ok) => {
    expect(onboardingSchema.safeParse({ ...base, goal: "MAINTAIN", age }).success).toBe(ok);
  });

  it("aynı ölçülerle kilo korumayı kabul eder", () => {
    expect(onboardingSchema.safeParse({ ...base, goal: "MAINTAIN" }).success).toBe(true);
  });

  it("normal VKİ ile kilo vermeyi kabul eder", () => {
    expect(onboardingSchema.safeParse({ ...base, heightCm: 180, weightKg: 85 }).success).toBe(true);
  });
});