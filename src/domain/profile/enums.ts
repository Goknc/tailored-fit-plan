import { SOFT_CONDITIONS, SOFT_STYLES } from "../training/soft-exercises";

export const SEXES = ["MALE", "FEMALE"] as const;
export const ACTIVITY_LEVELS = ["SEDENTARY", "LIGHT", "MODERATE", "HIGH", "VERY_HIGH"] as const;
export const GOALS = ["LOSE", "MAINTAIN", "MUSCLE", "GAIN"] as const;
/** Hız sorusu sorulan hedefler; diğerlerinde hız kullanılmaz */
export const PACED_GOALS = ["LOSE", "GAIN"] as const;
export const PACES = ["SLOW", "MEDIUM", "FAST"] as const;
export const TRAINING_ENVS = ["GYM", "HOME", "BODYWEIGHT"] as const;
/** Kullanıcının belirttiği hareket kısıtları; uygun olmayan hareketler programa girmez */
export const CLASSIC_LIMITATIONS = ["GENTLE", "BACK", "KNEE", "SHOULDER"] as const;
/** Profilde saklanan tüm değerler: klasik kısıtlar, hafif program tarzı ve hafif programda sorulan durumlar */
export const LIMITATIONS = [
  ...CLASSIC_LIMITATIONS,
  ...SOFT_STYLES,
  ...SOFT_CONDITIONS.filter((c): c is Exclude<(typeof SOFT_CONDITIONS)[number], "KNEE" | "SHOULDER"> => c !== "KNEE" && c !== "SHOULDER"),
] as const;
export const EXPERIENCES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
export const SPLIT_TYPES = ["AUTO", "FULL_BODY", "UPPER_LOWER", "PPL", "BRO_SPLIT"] as const;
export const DIET_PREFS = [
  "VEGETARIAN",
  "VEGAN",
  "PESCATARIAN",
  "LACTOSE_FREE",
  "GLUTEN_FREE",
  "LOW_FODMAP",
  "LOW_CARB",
] as const;
export const DAYS_PER_WEEK = ["2", "3", "4", "5", "6"] as const;