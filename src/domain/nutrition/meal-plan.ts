import type { DIET_PREFS } from "../profile/enums";
import { dietConflicts, SERVING_STEP, type FOOD_TAGS } from "./foods";
import { foldForSearch, MEALS } from "./meal-log";

type DietPref = (typeof DIET_PREFS)[number];
type FoodTag = (typeof FOOD_TAGS)[number];
export type Meal = (typeof MEALS)[number];

/** Programla birlikte üretilen örnek günlük menü sayısı */
export const MENU_COUNT = 3;

/** Günlük kalorinin öğünlere yaklaşık dağılımı; AI'a besin seçerken yol gösterir */
export const MEAL_KCAL_SHARE: Record<Meal, number> = {
  BREAKFAST: 0.25,
  LUNCH: 0.35,
  DINNER: 0.3,
  SNACK: 0.1,
};

/** Öğün başına besin sayısı */
export const MEAL_ITEM_LIMITS: Record<Meal, { min: number; max: number }> = {
  BREAKFAST: { min: 2, max: 5 },
  LUNCH: { min: 2, max: 4 },
  DINNER: { min: 2, max: 4 },
  SNACK: { min: 1, max: 2 },
};

export const MIN_PLAN_SERVINGS = 0.5;
export const MAX_PLAN_SERVINGS = 3;

/** Menünün kalorisi hedefe en fazla bu oranda uzak olabilir */
export const MENU_KCAL_TOLERANCE = 0.1;
/** Menünün proteini hedefin en az bu oranı olmalı */
export const MENU_MIN_PROTEIN_SHARE = 0.8;

/** Plan menülerine girmeyen kategoriler */
const EXCLUDED_CATEGORIES = new Set(["DESSERT"]);

export type PlanFood = {
  id: string;
  nameTr: string;
  searchName: string;
  category: string;
  tags: readonly FoodTag[];
  kcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
};

/**
 * AI'a aday olarak verilecek besinler: kullanıcının beslenme tercihleriyle çelişenler ve
 * "yemediğim besinler" listesindeki kelimeleri adında geçirenler çıkarılır.
 */
export function mealPlanCandidates<T extends PlanFood>(
  foods: readonly T[],
  prefs: readonly DietPref[],
  excludedFoods: readonly string[],
): T[] {
  const excluded = excludedFoods.map(foldForSearch).filter(Boolean);
  return foods.filter(
    (f) =>
      !EXCLUDED_CATEGORIES.has(f.category) &&
      dietConflicts(f, prefs).length === 0 &&
      !excluded.some((term) => f.searchName.includes(term)),
  );
}

export type MenuTargets = { kcal: number; proteinG: number; carbG: number; fatG: number };
export type MenuItem<T extends PlanFood = PlanFood> = { meal: Meal; food: T; servings: number };

export function menuTotals(items: readonly MenuItem[]): MenuTargets {
  return items.reduce(
    (acc, { food, servings }) => ({
      kcal: acc.kcal + food.kcal * servings,
      proteinG: acc.proteinG + food.proteinG * servings,
      carbG: acc.carbG + food.carbG * servings,
      fatG: acc.fatG + food.fatG * servings,
    }),
    { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 },
  );
}

/**
 * Porsiyonun 1'den her uzaklaşması için ceza: hesap, hedefe ulaşmak için ana yemeği yarım
 * porsiyona indirip ekmeği dört dilime çıkarmak yerine porsiyonları gerçekçi tutar.
 */
const SERVING_REALISM_WEIGHT = 0.0015;

/** Hedeften uzaklık; kalori en ağır, proteindeki eksik fazlasından ağır basar */
function cost(items: readonly MenuItem[], targets: MenuTargets): number {
  const totals = menuTotals(items);
  const rel = (value: number, target: number) => (target > 0 ? (value - target) / target : 0);
  const protein = rel(totals.proteinG, targets.proteinG);
  const realism = items.reduce((sum, { servings }) => sum + (servings - 1) ** 2, 0);
  return (
    3 * rel(totals.kcal, targets.kcal) ** 2 +
    (protein < 0 ? 4 : 0.5) * protein ** 2 +
    rel(totals.carbG, targets.carbG) ** 2 +
    rel(totals.fatG, targets.fatG) ** 2 +
    SERVING_REALISM_WEIGHT * realism
  );
}

const MAX_FIT_STEPS = 200;

/**
 * AI'ın seçtiği besinlere porsiyon verir. Her besin 1 porsiyonla başlar; hedefe en çok
 * yaklaştıran yarım porsiyonluk değişiklikler, iyileşme kalmayana kadar tek tek uygulanır.
 */
export function fitServings<T extends PlanFood>(
  meals: Readonly<Record<Meal, readonly T[]>>,
  targets: MenuTargets,
): MenuItem<T>[] {
  const items: MenuItem<T>[] = MEALS.flatMap((meal) =>
    meals[meal].map((food) => ({ meal, food, servings: 1 })),
  );

  let current = cost(items, targets);
  for (let step = 0; step < MAX_FIT_STEPS; step++) {
    let best: { index: number; servings: number; cost: number } | null = null;
    items.forEach((item, index) => {
      for (const delta of [SERVING_STEP, -SERVING_STEP]) {
        const servings = item.servings + delta;
        if (servings < MIN_PLAN_SERVINGS || servings > MAX_PLAN_SERVINGS) continue;
        const trial = items.map((it, i) => (i === index ? { ...it, servings } : it));
        const c = cost(trial, targets);
        if (c < (best?.cost ?? current) - 1e-12) best = { index, servings, cost: c };
      }
    });
    if (!best) break;
    const { index, servings, cost: c } = best;
    items[index] = { ...items[index], servings };
    current = c;
  }
  return items;
}

/** Güvenlik kontrolü: kalori hedefin ±%10'unda, protein hedefin en az %80'i mi? */
export function menuWithinLimits(totals: MenuTargets, targets: MenuTargets): boolean {
  const kcalOk =
    Math.abs(totals.kcal - targets.kcal) <= targets.kcal * MENU_KCAL_TOLERANCE + 1e-9;
  const proteinOk = totals.proteinG >= targets.proteinG * MENU_MIN_PROTEIN_SHARE - 1e-9;
  return kcalOk && proteinOk;
}
