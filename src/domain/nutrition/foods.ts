import { z } from "zod";
import type { DIET_PREFS } from "../profile/enums";
import { KCAL_PER_GRAM } from "./constants";

type DietPref = (typeof DIET_PREFS)[number];

export const FOOD_CATEGORIES = [
  "BREAKFAST",
  "BREAD",
  "SOUP",
  "MEAT",
  "FISH",
  "VEGETABLE",
  "SALAD",
  "LEGUME",
  "GRAIN",
  "PASTRY",
  "DESSERT",
  "DRINK",
  "DAIRY",
  "SNACK",
  "FRUIT",
  "BASIC",
] as const;

export const SERVING_UNITS = [
  "PLATE",
  "BOWL",
  "PIECE",
  "SLICE",
  "PORTION",
  "GLASS",
  "TEA_GLASS",
  "CUP_SMALL",
  "TABLESPOON",
  "TEASPOON",
  "HANDFUL",
  "CAN",
  "SCOOP",
] as const;

export const FOOD_TAGS = ["MEAT", "FISH", "DAIRY", "EGG", "GLUTEN", "HIGH_FODMAP", "HONEY"] as const;
type FoodTag = (typeof FOOD_TAGS)[number];

/** prisma/seed-data/foods.json satırı; değerler bir porsiyon içindir */
export const foodSeedSchema = z.object({
  key: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  name: z.string().min(2),
  category: z.enum(FOOD_CATEGORIES),
  unit: z.enum(SERVING_UNITS),
  grams: z.number().int().positive(),
  kcal: z.number().int().nonnegative(),
  protein: z.number().nonnegative(),
  carb: z.number().nonnegative(),
  fat: z.number().nonnegative(),
  tags: z.array(z.enum(FOOD_TAGS)),
});
export type FoodSeed = z.infer<typeof foodSeedSchema>;

type Macros = { kcal: number; proteinG: number; carbG: number; fatG: number };

/** Makrolardan hesaplanan kalori, verilen kaloriye en fazla bu kadar uzak olabilir */
const KCAL_TOLERANCE_SHARE = 0.1;
const KCAL_TOLERANCE_MIN = 10;

/** Verideki yazım hatalarını yakalar: 4·P + 4·K + 9·Y, kaloriyle tutarlı mı? */
export function macrosMatchKcal({ kcal, proteinG, carbG, fatG }: Macros): boolean {
  const computed =
    proteinG * KCAL_PER_GRAM.protein + carbG * KCAL_PER_GRAM.carb + fatG * KCAL_PER_GRAM.fat;
  return Math.abs(computed - kcal) <= Math.max(KCAL_TOLERANCE_MIN, kcal * KCAL_TOLERANCE_SHARE);
}

/** Düşük karbonhidrat tercihinde karbonhidrattan gelen kalori payı bunu geçmemeli (taslak) */
export const LOW_CARB_MAX_CARB_SHARE = 0.3;

/** Her tercihin yasakladığı içerik etiketleri */
const FORBIDDEN_TAGS: Record<Exclude<DietPref, "LOW_CARB">, readonly FoodTag[]> = {
  VEGETARIAN: ["MEAT", "FISH"],
  VEGAN: ["MEAT", "FISH", "DAIRY", "EGG", "HONEY"],
  PESCATARIAN: ["MEAT"],
  LACTOSE_FREE: ["DAIRY"],
  GLUTEN_FREE: ["GLUTEN"],
  LOW_FODMAP: ["HIGH_FODMAP"],
};

/**
 * Bir besinin kullanıcının hangi beslenme tercihleriyle çeliştiğini döner.
 * Boş dizi: besin tüm tercihlere uygun. Etiketler tahminidir.
 */
export function dietConflicts(
  food: { tags: readonly FoodTag[]; kcal: number; carbG: number },
  prefs: readonly DietPref[],
): DietPref[] {
  return prefs.filter((pref) => {
    if (pref === "LOW_CARB") {
      if (food.kcal === 0) return false;
      return (food.carbG * KCAL_PER_GRAM.carb) / food.kcal > LOW_CARB_MAX_CARB_SHARE;
    }
    return FORBIDDEN_TAGS[pref].some((tag) => food.tags.includes(tag));
  });
}

/** Porsiyon seçiminde adım: 0.5, 1, 1.5 ... */
export const SERVING_STEP = 0.5;

/**
 * Kaydedilen miktarın besin değerleri. Miktar porsiyon (ör. 1.5 tabak)
 * veya gram olarak girilebilir; gram porsiyon gramına oranlanır.
 */
export function nutritionFor(
  food: Macros & { servingGrams: number },
  amount: { servings: number } | { grams: number },
): Macros {
  const ratio = "servings" in amount ? amount.servings : amount.grams / food.servingGrams;
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    kcal: Math.round(food.kcal * ratio),
    proteinG: round1(food.proteinG * ratio),
    carbG: round1(food.carbG * ratio),
    fatG: round1(food.fatG * ratio),
  };
}
