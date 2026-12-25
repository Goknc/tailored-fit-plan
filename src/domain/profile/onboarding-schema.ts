import { z } from "zod";
import { SOFT_CONDITIONS, SOFT_STYLES } from "../training/soft-exercises";
import { PORTION_STYLES } from "../nutrition/meal-plan";
import { hasOneDecimal } from "../weight";
import { canChooseWeightGain, canChooseWeightLoss } from "./bmi";
import {
  ACTIVITY_LEVELS,
  DIET_PREFS,
  LIMITATIONS,
  EXPERIENCES,
  GOALS,
  PACES,
  SEXES,
  SPLIT_TYPES,
  TRAINING_ENVS,
} from "./enums";

export const MIN_AGE = 18;
/** Kalori formülü (Mifflin-St Jeor) yaklaşık 78 yaşa kadar sınandı; daha ileri yaşta genel program önerilmez */
export const MAX_AGE = 75;

/** "YYYY-MM-DD" biçimindeki doğum tarihinden bugünkü yaşı hesaplar. */
export function ageOn(birthDate: string, today: Date = new Date()): number {
  const [y, m, d] = birthDate.split("-").map(Number);
  let age = today.getFullYear() - y;
  const month = today.getMonth() + 1;
  if (month < m || (month === m && today.getDate() < d)) age--;
  return age;
}

/** Yaştan doğum tarihi üretir: o yılın 1 Ocak'ı, böylece yıl boyunca yaş aynı kalır. */
export function birthDateFromAge(age: number, today: Date = new Date()): Date {
  return new Date(Date.UTC(today.getFullYear() - age, 0, 1));
}

/** "Yemediğim besinler" sınırları: metin uzunluğu ve madde sayısı */
export const EXCLUDED_FOODS_LIMITS = { maxChars: 300, maxItems: 30 } as const;

/** "Mantar, bamya , Ciğer" → ["mantar", "bamya", "ciğer"]; satır sonu da ayırıcıdır. Madde sınırını şema denetler */
export function parseExcludedFoods(text: string): string[] {
  const items = text
    .split(/[,;\n]/)
    .map((s) => s.trim().toLocaleLowerCase("tr"))
    .filter(Boolean);
  return [...new Set(items)];
}

/** Profil alanları: onboarding ve profil düzenleme ortak kullanır */
const profileFields = {
  sex: z.enum(SEXES, { message: "Cinsiyetini seç" }),
  age: z
    .number({ message: "Yaşını gir" })
    .int("Tam sayı gir")
    .min(MIN_AGE, "TailoredFit'i kullanmak için en az 18 yaşında olmalısın")
    .max(MAX_AGE, `TailoredFit ${MAX_AGE} yaşa kadar program hazırlıyor; daha ileri yaşta doktorunla ya da bir diyetisyenle plan yapmanı öneririz`),
  heightCm: z
    .number({ message: "Boyunu gir" })
    .int("Tam sayı gir")
    .min(120, "Boy 120–230 cm arasında olmalı")
    .max(230, "Boy 120–230 cm arasında olmalı"),
  weightKg: z
    .number({ message: "Kilonu gir" })
    .min(35, "Kilo 35–250 kg arasında olmalı")
    .max(250, "Kilo 35–250 kg arasında olmalı")
    .refine(hasOneDecimal, "Virgülden sonra en fazla bir basamak yaz (ör. 70,5)"),
  trackMeasurements: z.boolean({ message: "Bir seçenek seç" }),

  goal: z.enum(GOALS, { message: "Bir hedef seç" }),
  pace: z.enum(PACES),
  activityLevel: z.enum(ACTIVITY_LEVELS, { message: "Aktivite seviyeni seç" }),

  trainingEnv: z.enum(TRAINING_ENVS, { message: "Nerede çalışacağını seç" }),
  daysPerWeek: z.number({ message: "Haftada kaç gün çalışacağını seç" }).int().min(2).max(6),
  experience: z.enum(EXPERIENCES, { message: "Seviyeni seç" }),
  splitType: z.enum(SPLIT_TYPES),
  limitations: z.array(z.enum(LIMITATIONS)),

  dietPrefs: z.array(z.enum(DIET_PREFS)),
  excludedFoods: z
    .string()
    .max(EXCLUDED_FOODS_LIMITS.maxChars, "En fazla 300 karakter yazabilirsin")
    .refine(
      (text) => parseExcludedFoods(text).length <= EXCLUDED_FOODS_LIMITS.maxItems,
      `En fazla ${EXCLUDED_FOODS_LIMITS.maxItems} besin yazabilirsin; birkaçını çıkar`,
    ),
  mealsPerDay: z.number({ message: "Günde kaç öğün yemek istediğini seç" }).int().min(4).max(6),
  portionStyle: z.enum(PORTION_STYLES, { message: "Porsiyon tercihini seç" }),
};

/**
 * Tek tek geçerli alanların birlikte geçersiz olduğu durum:
 * 230 cm ve 36 kg ayrı ayrı aralıkta, ama birlikte kilo vermek tehlikeli
 */
function checkWeightLossAllowed(
  data: { goal: string; weightKg: number; heightCm: number },
  ctx: z.RefinementCtx,
) {
  if (data.goal === "LOSE" && !canChooseWeightLoss(data.weightKg, data.heightCm)) {
    ctx.addIssue({
      code: "custom",
      path: ["goal"],
      message:
        "Vücut kitle indeksin 18,5'in altında; kilo vermek sağlıklı olmaz. Kilonu korumayı ya da kas kazanmayı seçebilirsin.",
    });
  }
  if (data.goal === "GAIN" && !canChooseWeightGain(data.weightKg, data.heightCm)) {
    ctx.addIssue({
      code: "custom",
      path: ["goal"],
      message: "Vücut kitle indeksin 25 veya üstünde; kilo almak yerine kas kazanmayı seçebilirsin.",
    });
  }
}

/** Tek program tarzı seçilir; "fiziksel rahatsızlık" tarzında rahatsızlığın kendisi de gerekir */
function checkSoftProgram({ limitations }: { limitations: readonly string[] }, ctx: z.RefinementCtx) {
  const styles = SOFT_STYLES.filter((s) => limitations.includes(s));
  if (styles.length > 1) ctx.addIssue({ code: "custom", path: ["limitations"], message: "Tek bir program tarzı seç" });
  if (styles.includes("SOFT_CARE") && !SOFT_CONDITIONS.some((c) => limitations.includes(c))) {
    ctx.addIssue({ code: "custom", path: ["limitations"], message: "Sana uygun hareketleri seçebilmemiz için en az bir durum işaretle" });
  }
}

export const profileSchema = z.object(profileFields).superRefine(checkWeightLossAllowed).superRefine(checkSoftProgram);

export const onboardingSchema = z
  .object({
    kvkk: z.boolean().refine((v) => v, "Devam etmek için KVKK açık rıza metnini onaylamalısın"),
    disclaimer: z.boolean().refine((v) => v, "Devam etmek için bu uyarıyı onaylamalısın"),
    crossBorder: z
      .boolean()
      .refine((v) => v, "Program oluşturabilmemiz için yurt dışı aktarım onayı gerekiyor"),
    ...profileFields,
  })
  .superRefine(checkWeightLossAllowed)
  .superRefine(checkSoftProgram);

export type ProfileValues = z.infer<typeof profileSchema>;

/** Form değerlerini Profile tablosunun alanlarına çevirir (kilo ayrı tabloda tutulur). */
export function toProfileData(d: ProfileValues) {
  return {
    sex: d.sex,
    birthDate: birthDateFromAge(d.age),
    heightCm: d.heightCm,
    activityLevel: d.activityLevel,
    goal: d.goal,
    pace: d.goal === "LOSE" || d.goal === "GAIN" ? d.pace : ("SLOW" as const),
    trainingEnv: d.trainingEnv,
    daysPerWeek: d.daysPerWeek,
    experience: d.experience,
    splitType: d.splitType,
    limitations: d.limitations,
    dietPrefs: d.dietPrefs,
    excludedFoods: parseExcludedFoods(d.excludedFoods),
    mealsPerDay: d.mealsPerDay,
    portionStyle: d.portionStyle,
    trackMeasurements: d.trackMeasurements,
  };
}

export type OnboardingValues = z.infer<typeof onboardingSchema>;