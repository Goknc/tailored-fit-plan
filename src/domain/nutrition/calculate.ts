import type { ACTIVITY_LEVELS, GOALS, PACES, SEXES } from "../profile/enums";
import { calculateBmi, OBESE_BMI, OVERWEIGHT_BMI } from "../profile/bmi";
import {
  ACTIVITY_FACTORS,
  EXCESS_WEIGHT_SHARE,
  FAT_MIN_SHARE,
  GAIN_RATE,
  KCAL_PER_GRAM,
  KCAL_PER_KG,
  LOSS_RATE,
  LOW_CARB_KCAL_SHARE,
  MAX_DEFICIT_SHARE,
  MAX_WEEKLY_LOSS_KG,
  MIN_KCAL,
  MUSCLE_RATE,
  PROTEIN_G_PER_KG,
  PROTEIN_MAX_SHARE,
  SOFT_TRAINING_HOURS,
  SOFT_TRAINING_MET,
  TRAINING_HOURS,
  TRAINING_MET,
} from "./constants";

type Sex = (typeof SEXES)[number];
type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];
type Goal = (typeof GOALS)[number];
type Pace = (typeof PACES)[number];

export type NutritionInput = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  /** Antrenman dışındaki günlük hareket */
  activityLevel: ActivityLevel;
  /** Haftalık antrenman günü */
  daysPerWeek: number;
  /** Hafif ev programı: seanslar daha kısa ve daha az yakar */
  softTraining?: boolean;
  goal: Goal;
  pace: Pace;
  /** Düşük karbonhidrat tercihi: kalori aynı kalır, karbonhidratın yerini yağ alır */
  lowCarb?: boolean;
};

export type NutritionPlan = {
  bmr: number;
  tdee: number;
  targetKcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  /** Negatif: kayıp, pozitif: kazanç (kg/hafta) */
  expectedWeeklyChangeKg: number;
  /** Hedef kalori alt sınıra çekildiyse true; arayüzde açıklama gösterilir */
  clampedToFloor: boolean;
};

/** Mifflin-St Jeor bazal metabolizma hızı (kcal/gün) */
export function calculateBmr({
  sex,
  weightKg,
  heightCm,
  age,
}: Pick<NutritionInput, "sex" | "weightKg" | "heightCm" | "age">): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "MALE" ? base + 5 : base - 161;
}

/** Haftalık antrenmanların güne düşen net yakımı (dinlenme harcaması çarpanda zaten var) */
export function trainingKcalPerDay(bmr: number, daysPerWeek: number, soft = false): number {
  const [met, hours] = soft ? [SOFT_TRAINING_MET, SOFT_TRAINING_HOURS] : [TRAINING_MET, TRAINING_HOURS];
  return ((met - 1) * (bmr / 24) * hours * daysPerWeek) / 7;
}

/** Günlük toplam enerji harcaması (kcal/gün): günlük yaşam + antrenman */
export function calculateTdee(bmr: number, activityLevel: ActivityLevel, daysPerWeek: number, soft = false): number {
  return bmr * ACTIVITY_FACTORS[activityLevel] + trainingKcalPerDay(bmr, daysPerWeek, soft);
}

/** Protein hesabında kullanılan kilo; VKİ 25'e kadar gerçek kilo, üstünde düzeltilmiş kilo */
export function proteinWeightKg(weightKg: number, heightCm: number): number {
  const reference = OVERWEIGHT_BMI * (heightCm / 100) ** 2;
  return weightKg <= reference ? weightKg : reference + EXCESS_WEIGHT_SHARE * (weightKg - reference);
}

/** Kas kazanmada VKİ'ye göre haftalık değişim oranı */
export function muscleRate(weightKg: number, heightCm: number): number {
  const bmi = calculateBmi(weightKg, heightCm);
  if (bmi >= OBESE_BMI) return MUSCLE_RATE.OBESE;
  if (bmi >= OVERWEIGHT_BMI) return MUSCLE_RATE.OVERWEIGHT;
  return MUSCLE_RATE.NORMAL;
}

/**
 * Hedef ve hıza göre planlanan haftalık kilo değişimi (kg). Kayıp en fazla 1 kg.
 * Kas kazanmada hız yerine VKİ kullanılır; boy verilmezse normal kilo varsayılır.
 */
export function plannedWeeklyChangeKg(goal: Goal, pace: Pace, weightKg: number, heightCm?: number): number {
  switch (goal) {
    case "LOSE":
      return -Math.min(weightKg * LOSS_RATE[pace], MAX_WEEKLY_LOSS_KG[pace]);
    case "GAIN":
      return weightKg * GAIN_RATE[pace];
    case "MUSCLE":
      return weightKg * (heightCm ? muscleRate(weightKg, heightCm) : MUSCLE_RATE.NORMAL);
    case "MAINTAIN":
      return 0;
  }
}

/** Kalori hedefini cinsiyete göre alt sınırın altına düşürmez. */
export function applyCalorieFloor(kcal: number, sex: Sex): { kcal: number; clamped: boolean } {
  const floor = MIN_KCAL[sex];
  return kcal < floor ? { kcal: floor, clamped: true } : { kcal, clamped: false };
}

/**
 * Kalori hedefinden protein, yağ ve karbonhidrat gramlarını hesaplar. `weightKg` protein için
 * kullanılacak kilodur (bkz. proteinWeightKg).
 */
export function calculateMacros(
  kcal: number,
  weightKg: number,
  goal: Goal,
  lowCarb = false,
): { proteinG: number; fatG: number; carbG: number } {
  const proteinByWeight = weightKg * PROTEIN_G_PER_KG[goal];
  const proteinCap = (kcal * PROTEIN_MAX_SHARE) / KCAL_PER_GRAM.protein;
  const protein = Math.min(proteinByWeight, proteinCap);
  const fatKcal = lowCarb
    ? kcal * (1 - LOW_CARB_KCAL_SHARE) - protein * KCAL_PER_GRAM.protein
    : kcal * FAT_MIN_SHARE;
  const fat = fatKcal / KCAL_PER_GRAM.fat;
  const remaining = kcal - protein * KCAL_PER_GRAM.protein - fat * KCAL_PER_GRAM.fat;
  const carb = Math.max(0, remaining / KCAL_PER_GRAM.carb);

  return {
    proteinG: Math.round(protein),
    fatG: Math.round(fat),
    carbG: Math.round(carb),
  };
}

/**
 * Profil bilgilerinden tam beslenme planını hesaplar. Ara değerler yuvarlanmadan kullanılır.
 * `kcalAdjustment`, önceki döngülerde gözlenen kilo değişimine göre harcama tahminini düzeltir.
 */
export function calculateNutritionPlan(input: NutritionInput, kcalAdjustment = 0): NutritionPlan {
  const bmr = calculateBmr(input);
  const tdee = calculateTdee(bmr, input.activityLevel, input.daysPerWeek, input.softTraining);
  const adjustedTdee = tdee + kcalAdjustment;
  const planned = plannedWeeklyChangeKg(input.goal, input.pace, input.weightKg, input.heightCm);
  // Açık, harcamanın güvenli oranını aşmaz (kas kazanmada hafif açık olduğundan orta hızın sınırı geçerli)
  const maxDeficit = adjustedTdee * MAX_DEFICIT_SHARE[input.goal === "LOSE" ? input.pace : "MEDIUM"];
  const rawTarget = adjustedTdee + Math.max((planned * KCAL_PER_KG) / 7, -maxDeficit);
  const { kcal, clamped } = applyCalorieFloor(rawTarget, input.sex);

  // Alt sınıra ya da açık sınırına çekildiyse beklenen değişim de buna göre yeniden hesaplanır
  const expected = ((kcal - adjustedTdee) * 7) / KCAL_PER_KG;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    targetKcal: Math.round(kcal),
    ...calculateMacros(kcal, proteinWeightKg(input.weightKg, input.heightCm), input.goal, input.lowCarb),
    expectedWeeklyChangeKg: Math.round(expected * 100) / 100,
    clampedToFloor: clamped,
  };
}