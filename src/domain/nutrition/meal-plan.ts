import type { DIET_PREFS } from "../profile/enums";
import { dietConflicts, SERVING_STEP, type FOOD_TAGS } from "./foods";
import { foldForSearch, type MEALS } from "./meal-log";

type DietPref = (typeof DIET_PREFS)[number];
type FoodTag = (typeof FOOD_TAGS)[number];
export type Meal = (typeof MEALS)[number];

/** Programla birlikte üretilen örnek günlük menü sayısı */
export const MENU_COUNT = 4;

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

type Portioned = { key?: string; servingUnit: string; kcal: number; category?: string; tags?: readonly string[] };

/**
 * Diyet listelerindeki alışılmış miktarlar: [en az, olağan, en fazla]. "1 zeytin" ya da "1 kuru
 * kayısı" önerilmez; burada olmayan besinlerde olağan miktar 1 porsiyondur.
 */
const USUAL_PORTIONS: Record<string, readonly [number, number, number]> = {
  "siyah-zeytin": [4, 5, 8],
  "yesil-zeytin": [5, 5, 10],
  "lor-peyniri": [2, 3, 5],
  "az-yagli-beyaz-peynir": [1, 2, 3],
  "beyaz-peynir": [1, 1, 2],
  "kasar-peyniri": [1, 1, 2],
  "haslanmis-yumurta": [1, 1, 2],
  menemen: [1, 1, 1],
  domates: [1, 1, 2],
  salatalik: [1, 1, 2],
  bal: [1, 1, 1],
  recel: [1, 1, 1],
  pekmez: [1, 1, 1],
  tahin: [1, 1, 2],
  "kuru-kayisi": [3, 4, 5],
  hurma: [2, 3, 4],
  "kuru-incir": [1, 2, 2],
  mandalina: [1, 2, 3],
  kivi: [1, 2, 2],
  erik: [3, 4, 6],
  "taze-incir": [1, 2, 3],
  ananas: [1, 2, 3],
};
const usualPortion = (food: Portioned) => (food.key ? USUAL_PORTIONS[food.key] : undefined);

/** Profildeki porsiyon tercihi: VARIED her besinden en fazla 1 porsiyon (çeşit artar), LARGE büyük porsiyonlar */
export const PORTION_STYLES = ["VARIED", "LARGE"] as const;
export type PortionStyle = (typeof PORTION_STYLES)[number];
/**
 * Porsiyon hesabında kullanılan stil. VARIED_FLEX: çeşitli porsiyonla hedef tutmazsa kullanılan
 * ara stil; yine yarım porsiyon yok, ama bir besin 2 porsiyona çıkabilir.
 */
export type FitStyle = PortionStyle | "VARIED_FLEX";
const wholePortions = (style: FitStyle) => style === "VARIED" || style === "VARIED_FLEX";
export const DEFAULT_PORTION_STYLE: PortionStyle = "VARIED";

/** Tane ile sayılan birimler: yarım adet (yarım sigara böreği, yarım yumurta) önerilmez */
const COUNTABLE_UNITS = new Set(["PIECE", "SLICE", "CAN", "SCOOP"]);
/** Ana yemekler yarım porsiyona düşürülmez */
const MAIN_CATEGORIES = new Set(["MEAT", "FISH"]);

/** Yumurtalı yemekler (omlet, menemen): yarım omlet önerilmez */
const isEggDish = (food: Portioned) => food.servingUnit === "PORTION" && (food.tags?.includes("EGG") ?? false);

/** Porsiyon adımı: çeşitli porsiyonda ve tane ile sayılanlarda 1, diğerlerinde yarım */
export function servingStepFor(food: Portioned, style: FitStyle = "LARGE"): number {
  return wholePortions(style) || COUNTABLE_UNITS.has(food.servingUnit) ? 1 : SERVING_STEP;
}

/** En az porsiyon: çeşitli porsiyonda hep 1; büyük porsiyonda tane ile sayılanlar, ana ve yumurtalı yemekler 1, diğerleri yarım */
export function minServingsFor(food: Portioned, style: FitStyle = "LARGE"): number {
  const usual = usualPortion(food);
  if (usual) return usual[0];
  return wholePortions(style) || COUNTABLE_UNITS.has(food.servingUnit) || MAIN_CATEGORIES.has(food.category ?? "") || isEggDish(food)
    ? 1
    : SERVING_STEP;
}

/**
 * Bir besinin menüde çıkabileceği en fazla porsiyon. Kase ve tabakla ölçülenler (çorba, ana
 * yemek) ile büyük porsiyonlar 1,5'i, avuçla ölçülenler 1,5'i, kaşıkla ölçülenler (bal, tahin)
 * 2'yi geçmez; zeytin, yumurta, ekmek dilimi gibi küçük kalemler birkaç adet olabilir.
 * Yüksek kalori hedefi porsiyonu büyütmek yerine daha çok besin ve öğünle karşılanır.
 */
export function maxServingsFor(food: Portioned, style: FitStyle = "LARGE"): number {
  const usual = usualPortion(food);
  if (usual) return usual[2];
  if (style === "VARIED_FLEX") return Math.max(maxServingsFor(food, "VARIED"), Math.min(2, Math.floor(maxServingsFor(food, "LARGE"))));
  // Çeşitli porsiyon: her besinden 1 porsiyon; ekmek dilimi, yumurta ve kaşıkla ölçülenler 2'ye kadar
  if (style === "VARIED") {
    const smallItem =
      food.category === "BREAD" || food.servingUnit === "TABLESPOON" || food.servingUnit === "TEASPOON" ||
      (food.servingUnit === "PIECE" && food.tags?.includes("EGG") && food.kcal < 100);
    // Çok küçük dilim/adet (hindi füme dilimi, zeytin): tek dilim anlamsız, 3'e kadar
    const tinyItem = (food.servingUnit === "SLICE" || food.servingUnit === "PIECE") && food.kcal < 40;
    return tinyItem ? 3 : smallItem ? 2 : 1;
  }
  const raw = (() => {
    if (food.servingUnit === "CAN") return 1;
    // Meyve en fazla 2 adet; sebze/salata ve tabakla ölçülen pilav, makarna 1 (1,5 tabak makarna olmaz)
    if (food.category === "FRUIT") return 2;
    if (food.category === "VEGETABLE" || food.category === "SALAD") return 1;
    if (food.servingUnit === "PLATE") return MAIN_CATEGORIES.has(food.category ?? "") || food.category === "LEGUME" ? 1.5 : 1;
    if (food.servingUnit === "BOWL" || food.servingUnit === "HANDFUL") return 1.5;
    if (food.servingUnit === "TABLESPOON" || food.servingUnit === "TEASPOON" || food.servingUnit === "GLASS") return 2;
    if (food.kcal < 40) return 5;
    if (food.kcal < 120) return 3;
    if (food.kcal < 300) return 2;
    return 1.5;
  })();
  return COUNTABLE_UNITS.has(food.servingUnit) ? Math.max(1, Math.floor(raw)) : raw;
}

/** Menünün kalorisi hedefe en fazla bu oranda uzak olabilir */
export const MENU_KCAL_TOLERANCE = 0.05;
/** Son denemede kabul edilen gevşek kalori sapması */
export const MENU_KCAL_TOLERANCE_LOOSE = 0.1;
/** Karbonhidrat hedefin en az bu oranı, yağ en fazla bu oranı olmalı (sıkı kontrol) */
export const MENU_MIN_CARB_SHARE = 0.7;
export const MENU_MAX_FAT_SHARE = 1.35;
/** Menünün proteini hedefin en az bu oranı olmalı */
export const MENU_MIN_PROTEIN_SHARE = 0.8;

/** Plan menülerine girmeyen kategoriler */
const EXCLUDED_CATEGORIES = new Set(["DESSERT"]);

/**
 * Takviyeler menüye girmez: planlar takviye kullanılmadığı varsayılarak hazırlanır.
 * Yemek günlüğünde aranıp kaydedilebilirler.
 */
const SUPPLEMENT_TERMS = ["protein tozu", "whey", "protein bar"];

/**
 * Örnek menülerde önerilmeyen besinler (yemek günlüğünde kaydedilebilirler): hamur işi ve
 * kızartmalar, evde hazırlaması zahmetli ya da lokanta/sokak yemekleri, şekerli içecekler
 * ve kalorisi olmayan içecekler.
 */
const PLAN_EXCLUDED_CATEGORIES = new Set(["PASTRY"]);
const PLAN_EXCLUDED_KEYS = new Set([
  // hamur işi, kızartma, işlenmiş et
  "peynirli-pogaca", "acma", "su-boregi", "sigara-boregi", "peynirli-gozleme", "patatesli-gozleme", "pisi",
  "misir-gevregi", "sucuk", "sucuklu-yumurta", "kaymak", "patates-kizartmasi", "hamsi-tava", "mucver",
  // zahmetli ya da lokanta/sokak yemekleri
  "kuzu-tandir", "iskender-kebap", "beyti-kebap", "ali-nazik", "patlican-kebabi", "hunkar-begendi", "et-kavurma",
  "manti", "karniyarik", "musakka", "adana-kebap", "urfa-kebap", "et-doner", "tavuk-doner", "et-durum", "tavuk-durum",
  "kokorec-yarim-ekmek", "tantuni-durum", "islak-hamburger", "kadinbudu-kofte", "balik-ekmek", "midye-dolma",
  "etli-yaprak-sarma", "etli-biber-dolma", "zeytinyagli-yaprak-sarma", "zeytinyagli-biber-dolma", "zeytinyagli-enginar",
  "imam-bayildi", "cig-kofte-etsiz", "cig-kofte-durum", "iskembe-corbasi", "dugun-corbasi",
  // içecekler ve yan lezzetler
  "kola", "limonata", "boza", "salep", "kup-seker", "cay-sekersiz", "turk-kahvesi-sekersiz", "salgam-suyu",
  "portakal-suyu", "tursu", "acili-ezme", "haydari",
]);

export type PlanFood = {
  id: string;
  /** Besinin kalıcı anahtarı (seed); plan dışı besinler bununla belirlenir */
  key: string;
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
      !PLAN_EXCLUDED_CATEGORIES.has(f.category) &&
      !PLAN_EXCLUDED_KEYS.has(f.key) &&
      !SUPPLEMENT_TERMS.some((term) => f.searchName.includes(term)) &&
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
 * Porsiyonun olağan miktardan her uzaklaşması için ceza: hesap, hedefe ulaşmak için ana yemeği yarım
 * porsiyona indirip ekmeği dört dilime çıkarmak yerine porsiyonları gerçekçi tutar.
 */
const SERVING_REALISM_WEIGHT = 0.004;

/** Bir öğünde en fazla bir tane olabilecek yemek türleri */
const SINGLE_PER_MEAL: readonly { categories: readonly string[]; label: string }[] = [
  { categories: ["MEAT", "FISH", "LEGUME"], label: "main dish (MEAT/FISH/LEGUME)" },
  { categories: ["SOUP"], label: "soup" },
  { categories: ["GRAIN"], label: "rice/pasta dish (GRAIN)" },
];
/** Ara öğüne girmeyen kategoriler: yemek değil, atıştırmalık olmalı */
const NOT_FOR_SNACK = new Set(["MEAT", "FISH", "LEGUME", "SOUP", "GRAIN", "VEGETABLE", "SALAD", "PASTRY"]);

/**
 * Öğündeki besinler birlikte yenebilir mi? Balık + dolma + nohutlu pilav gibi birbirinden
 * bağımsız yemek yığınlarını engeller: bir öğünde tek ana yemek, tek çorba, tek pilav/makarna;
 * ara öğünde yemek olmaz. Sorun yoksa null, varsa AI'a geri bildirilecek açıklama döner.
 */
export function mealCombinationIssue(slot: MealSlot, foods: readonly Pick<PlanFood, "category">[]): string | null {
  if (slot.startsWith("SNACK_")) {
    return foods.some((f) => NOT_FOR_SNACK.has(f.category)) ? "snack contains a dish; use fruit, nuts, dairy or a light breakfast item" : null;
  }
  for (const { categories, label } of SINGLE_PER_MEAL) {
    if (foods.filter((f) => categories.includes(f.category)).length > 1) return `more than one ${label}`;
  }
  return null;
}

/** Hedeften uzaklık; kalori en ağır, proteindeki eksik fazlasından ağır basar */
function cost(items: readonly MenuItem[], targets: MenuTargets): number {
  const totals = menuTotals(items);
  const rel = (value: number, target: number) => (target > 0 ? (value - target) / target : 0);
  const protein = rel(totals.proteinG, targets.proteinG);
  const realism = items.reduce((sum, { food, servings }) => {
    const usual = usualPortion(food)?.[1] ?? 1;
    return sum + ((servings - usual) / usual) ** 2;
  }, 0);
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
 * AI'ın seçtiği besinlere porsiyon verir. Her besin olağan miktarıyla (çoğunda 1 porsiyon) başlar; hedefe en çok
 * yaklaştıran yarım porsiyonluk değişiklikler, iyileşme kalmayana kadar tek tek uygulanır.
 */
export function fitServings<T extends PlanFood>(
  meals: Readonly<Partial<Record<MealSlot, readonly T[]>>>,
  targets: MenuTargets,
  style: FitStyle = "LARGE",
): MenuItem<T>[] {
  const items: MenuItem<T>[] = MEAL_SLOTS.flatMap((slot) =>
    (meals[slot] ?? []).map((food) => ({ slot, food, servings: usualPortion(food)?.[1] ?? 1 })),
  );

  let current = cost(items, targets);
  for (let step = 0; step < MAX_FIT_STEPS; step++) {
    let best: { index: number; servings: number; cost: number } | null = null;
    items.forEach((item, index) => {
      const stepSize = servingStepFor(item.food, style);
      for (const delta of [stepSize, -stepSize]) {
        const servings = item.servings + delta;
        if (servings < minServingsFor(item.food, style) || servings > maxServingsFor(item.food, style)) continue;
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

/**
 * Menü hedefe yeterince yakın mı? Sıkı kontrol: kalori ±%5, protein en az %80, karbonhidrat
 * en az %70 ve yağ en fazla %135 (ör. kas kazanırken düşük karbonhidratlı, yağlı menü olmaz).
 * Gevşek kontrol (son deneme): yalnızca kalori ±%10 ve protein. Sorun yoksa null, varsa AI'a
 * gidecek İngilizce açıklama döner.
 */
export function menuLimitIssue(totals: MenuTargets, targets: MenuTargets, strict = true): string | null {
  const tolerance = strict ? MENU_KCAL_TOLERANCE : MENU_KCAL_TOLERANCE_LOOSE;
  const kcal = Math.round(totals.kcal);
  if (Math.abs(totals.kcal - targets.kcal) > targets.kcal * tolerance + 1e-9) {
    return `got ${kcal} of ${targets.kcal} kcal; choose ${totals.kcal < targets.kcal ? "more or more calorie-dense" : "fewer or lighter"} foods`;
  }
  if (totals.proteinG < targets.proteinG * MENU_MIN_PROTEIN_SHARE - 1e-9) {
    return `got ${Math.round(totals.proteinG)} of ${targets.proteinG} g protein; add protein-dense foods`;
  }
  if (!strict) return null;
  if (totals.carbG < targets.carbG * MENU_MIN_CARB_SHARE - 1e-9) {
    return `got ${Math.round(totals.carbG)} of ${targets.carbG} g carbs; add carb sources (bread, rice, bulgur, oats, potato, fruit) and fewer fatty foods`;
  }
  if (totals.fatG > targets.fatG * MENU_MAX_FAT_SHARE + 1e-9) {
    return `got ${Math.round(totals.fatG)} g fat, target ${targets.fatG} g; use leaner foods (fewer nuts, cheese, oily dishes)`;
  }
  return null;
}

/** Güvenlik kontrolü (gevşek): kalori hedefin ±%10'unda, protein hedefin en az %80'i mi? */
export function menuWithinLimits(totals: MenuTargets, targets: MenuTargets): boolean {
  return menuLimitIssue(totals, targets, false) === null;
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
export function replacementServings(previousKcal: number, newFood: Portioned, style: FitStyle = "LARGE"): number {
  if (newFood.kcal <= 0) return 1;
  const stepSize = servingStepFor(newFood, style);
  const raw = Math.round(previousKcal / newFood.kcal / stepSize) * stepSize;
  return Math.min(maxServingsFor(newFood, style), Math.max(minServingsFor(newFood, style), raw));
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
