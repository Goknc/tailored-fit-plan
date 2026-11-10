import type { DIET_PREFS } from "../profile/enums";
import { dietConflicts, SERVING_STEP, type FOOD_TAGS } from "./foods";
import { foldForSearch, type MEALS } from "./meal-log";

type DietPref = (typeof DIET_PREFS)[number];
type FoodTag = (typeof FOOD_TAGS)[number];
export type Meal = (typeof MEALS)[number];

/** Programla birlikte üretilen örnek günlük menü sayısı */
export const MENU_COUNT = 3;

/** Profilde seçilebilen günlük öğün sayısı: 3 ana öğün + 1–3 ara öğün */
export const MEALS_PER_DAY_OPTIONS = [4, 5, 6] as const;
export type MealsPerDay = (typeof MEALS_PER_DAY_OPTIONS)[number];
export const DEFAULT_MEALS_PER_DAY: MealsPerDay = 4;

/** Menüdeki öğün yeri; ara öğünler sırayla numaralanır */
export const MEAL_SLOTS = ["BREAKFAST", "SNACK_1", "LUNCH", "SNACK_2", "DINNER", "SNACK_3"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export type SlotPlan = {
  slot: MealSlot;
  /** Günlük kalorinin bu öğüne düşen yaklaşık payı; AI'a besin seçerken yol gösterir */
  share: number;
  /** Öğündeki besin sayısı sınırları */
  min: number;
  max: number;
};

const MAIN = { min: 2, max: 6 };
const SNACK = { min: 1, max: 3 };

/** Öğün sayısına göre gün içindeki sıra, kalori payları ve besin sınırları */
const DAY_PLANS: Record<MealsPerDay, readonly SlotPlan[]> = {
  4: [
    { slot: "BREAKFAST", share: 0.25, ...MAIN },
    { slot: "LUNCH", share: 0.35, ...MAIN },
    { slot: "SNACK_1", share: 0.1, ...SNACK },
    { slot: "DINNER", share: 0.3, ...MAIN },
  ],
  5: [
    { slot: "BREAKFAST", share: 0.24, ...MAIN },
    { slot: "SNACK_1", share: 0.1, ...SNACK },
    { slot: "LUNCH", share: 0.3, ...MAIN },
    { slot: "SNACK_2", share: 0.1, ...SNACK },
    { slot: "DINNER", share: 0.26, ...MAIN },
  ],
  6: [
    { slot: "BREAKFAST", share: 0.22, ...MAIN },
    { slot: "SNACK_1", share: 0.09, ...SNACK },
    { slot: "LUNCH", share: 0.27, ...MAIN },
    { slot: "SNACK_2", share: 0.09, ...SNACK },
    { slot: "DINNER", share: 0.24, ...MAIN },
    { slot: "SNACK_3", share: 0.09, ...SNACK },
  ],
};

export function dayPlan(mealsPerDay: number): readonly SlotPlan[] {
  return DAY_PLANS[mealsPerDay as MealsPerDay] ?? DAY_PLANS[DEFAULT_MEALS_PER_DAY];
}

/** Öğün yerinin kayıttaki karşılığı: öğün türü ve ara öğün sırası (ana öğünlerde 0) */
export function slotToMeal(slot: MealSlot): { meal: Meal; slot: number } {
  if (slot.startsWith("SNACK_")) return { meal: "SNACK", slot: Number(slot.slice(6)) };
  return { meal: slot as Meal, slot: 0 };
}

/** Kayıttan öğün yeri; eski menülerde ara öğün sırası 0'dır, ilk ara öğün sayılır */
export function mealToSlot(meal: Meal, slot: number): MealSlot {
  return meal === "SNACK" ? (`SNACK_${Math.min(3, Math.max(1, slot))}` as MealSlot) : meal;
}

export const MIN_PLAN_SERVINGS = 0.5;

/**
 * Bir besinin menüde çıkabileceği en fazla porsiyon. Kase ve tabakla ölçülenler (çorba, ana
 * yemek) 1,5'i, büyük porsiyonlar (köfte, pide) 1,5'i geçmez; zeytin, yumurta, ekmek dilimi
 * gibi küçük kalemler birkaç adet olabilir. Yüksek kalori hedefi porsiyonu büyütmek yerine
 * daha çok besin ve öğünle karşılanır.
 */
export function maxServingsFor(food: { servingUnit: string; kcal: number }): number {
  if (food.servingUnit === "CAN") return 1;
  if (food.servingUnit === "BOWL" || food.servingUnit === "PLATE") return 1.5;
  if (food.kcal < 40) return 5;
  if (food.kcal < 120) return 3;
  if (food.kcal < 300) return 2;
  return 1.5;
}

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
  servingUnit: string;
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
export type MenuItem<T extends PlanFood = PlanFood> = { slot: MealSlot; food: T; servings: number };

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
  meals: Readonly<Partial<Record<MealSlot, readonly T[]>>>,
  targets: MenuTargets,
): MenuItem<T>[] {
  const items: MenuItem<T>[] = MEAL_SLOTS.flatMap((slot) =>
    (meals[slot] ?? []).map((food) => ({ slot, food, servings: 1 })),
  );

  let current = cost(items, targets);
  for (let step = 0; step < MAX_FIT_STEPS; step++) {
    let best: { index: number; servings: number; cost: number } | null = null;
    items.forEach((item, index) => {
      for (const delta of [SERVING_STEP, -SERVING_STEP]) {
        const servings = item.servings + delta;
        if (servings < MIN_PLAN_SERVINGS || servings > maxServingsFor(item.food)) continue;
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

/** Menüdeki bir besin için gösterilecek en fazla alternatif sayısı */
export const MAX_FOOD_ALTERNATIVES = 8;

/**
 * Menüdeki bir besinin alternatifleri: aynı kategoriden, kullanıcıya uygun adaylar
 * (tercihler ve yemediği besinler önceden süzülmüş olmalı). O öğünde zaten olan besinler
 * çıkarılır; porsiyon kalorisi en yakın olanlar önce gelir.
 */
export function foodAlternatives<T extends Pick<PlanFood, "id" | "category" | "kcal">>(
  candidates: readonly T[],
  current: Pick<PlanFood, "id" | "category" | "kcal">,
  takenIds: ReadonlySet<string>,
  limit = MAX_FOOD_ALTERNATIVES,
): T[] {
  return candidates
    .filter((f) => f.category === current.category && f.id !== current.id && !takenIds.has(f.id))
    .toSorted((a, b) => Math.abs(a.kcal - current.kcal) - Math.abs(b.kcal - current.kcal))
    .slice(0, limit);
}

/**
 * Değiştirilen besinin yerine gelenin porsiyonu: kalori yaklaşık korunur, yarım porsiyona
 * yuvarlanır ve plan sınırları içinde kalır.
 */
export function replacementServings(previousKcal: number, newFood: { servingUnit: string; kcal: number }): number {
  if (newFood.kcal <= 0) return 1;
  const raw = Math.round(previousKcal / newFood.kcal / SERVING_STEP) * SERVING_STEP;
  return Math.min(maxServingsFor(newFood), Math.max(MIN_PLAN_SERVINGS, raw));
}

/**
 * "Bir daha önerme" denilen besini yemediği besinler listesine ekler. Zaten listede
 * (veya listedeki bir kelimeyle eşleşiyorsa) ya da metin sınırı aşılacaksa listeyi değiştirmez.
 */
export function addExcludedFood(
  list: readonly string[],
  foodName: string,
  limits: { maxChars: number; maxItems: number },
): string[] {
  const folded = foldForSearch(foodName);
  if (list.some((term) => foldForSearch(term) && folded.includes(foldForSearch(term)))) return [...list];
  const next = [...list, foodName.toLocaleLowerCase("tr")];
  return next.length > limits.maxItems || next.join(", ").length > limits.maxChars ? [...list] : next;
}
