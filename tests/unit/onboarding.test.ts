import { describe, expect, it } from "vitest";
import {
  ageOn,
  onboardingSchema,
  parseExcludedFoods,
  profileSchema,
  toProfileData,
} from "../../src/domain/profile/onboarding-schema";

describe("ageOn", () => {
  const today = new Date(2026, 9, 27); // 27 Ekim 2026 (aylar 0'dan başlar)

  // Sınır değer analizi: 18. doğum gününün bir gün öncesi, kendisi, bir gün sonrası
  it.each([
    ["2008-10-28", 17], // doğum günü yarın
    ["2008-10-27", 18], // doğum günü bugün
    ["2008-10-26", 18], // doğum günü dündü
    ["2008-11-01", 17], // doğum ayı henüz gelmedi
    ["2008-01-15", 18], // doğum ayı geçti
  ])("%s doğumlu → %d yaş", (birthDate, expected) => {
    expect(ageOn(birthDate, today)).toBe(expected);
  });
});

describe("parseExcludedFoods", () => {
  it("virgülle ayırır, boşlukları temizler, küçük harfe çevirir", () => {
    expect(parseExcludedFoods("Mantar, bamya ,Ciğer")).toEqual(["mantar", "bamya", "ciğer"]);
  });

  it("Türkçe büyük İ ve I harflerini doğru küçültür", () => {
    expect(parseExcludedFoods("IŞKEMBE, İSPANAK")).toEqual(["ışkembe", "ispanak"]);
  });

  it("tekrarları ve boş öğeleri atar", () => {
    expect(parseExcludedFoods("mantar,, Mantar , ")).toEqual(["mantar"]);
  });

  it("boş metin boş liste döner", () => {
    expect(parseExcludedFoods("")).toEqual([]);
  });

  it("en fazla 30 öğe tutar", () => {
    const many = Array.from({ length: 40 }, (_, i) => `besin${i}`).join(",");
    expect(parseExcludedFoods(many)).toHaveLength(30);
  });
});
describe("profileSchema", () => {
  const valid = {
    sex: "MALE",
    birthDate: "1995-05-10",
    heightCm: 180,
    weightKg: 80,
    trackMeasurements: true,
    goal: "LOSE",
    pace: "SLOW",
    activityLevel: "MODERATE",
    trainingEnv: "GYM",
    daysPerWeek: 4,
    experience: "BEGINNER",
    splitType: "AUTO",
    dietPrefs: [],
    excludedFoods: "",
    mealsPerDay: 4,
    portionStyle: "VARIED" as const,
    limitations: [],
  } as const;

  it("onay kutuları olmadan geçerli profili kabul eder", () => {
    expect(profileSchema.safeParse(valid).success).toBe(true);
  });

  it("onboarding şeması aynı profili onaylar olmadan reddeder", () => {
    expect(onboardingSchema.safeParse(valid).success).toBe(false);
  });

  it("VKİ 18.5 altında kilo verme hedefini reddeder (230 cm / 36 kg)", () => {
    const result = profileSchema.safeParse({ ...valid, heightCm: 230, weightKg: 36 });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].path).toEqual(["goal"]);
  });

  it("VKİ 18.5 altında kilo koruma hedefini kabul eder", () => {
    const result = profileSchema.safeParse({ ...valid, heightCm: 230, weightKg: 36, goal: "MAINTAIN" });
    expect(result.success).toBe(true);
  });
});

describe("toProfileData", () => {
  it("koruma hedefinde hızı SLOW olarak kaydeder", () => {
    const data = toProfileData({
      sex: "FEMALE",
      birthDate: "1990-01-01",
      heightCm: 165,
      weightKg: 60,
      trackMeasurements: false,
      goal: "MAINTAIN",
      pace: "FAST",
      activityLevel: "LIGHT",
      trainingEnv: "HOME",
      daysPerWeek: 3,
      experience: "BEGINNER",
      splitType: "AUTO",
      dietPrefs: ["VEGAN"],
      excludedFoods: "Mantar, bamya",
      mealsPerDay: 5,
      portionStyle: "VARIED",
      limitations: [],
    });
    expect(data.pace).toBe("SLOW");
    expect(data.excludedFoods).toEqual(["mantar", "bamya"]);
    expect(data).not.toHaveProperty("weightKg");
  });
});
