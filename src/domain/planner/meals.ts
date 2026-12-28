import {
  dayPlan,
  fitServings,
  MENU_COUNT,
  menuLimitIssue,
  menuTotals,
  type MealSlot,
  type MenuItem,
  type MenuTargets,
  type PlanFood,
  type PortionStyle,
} from "../nutrition/meal-plan";
import { courseKeys, goesTogether, GROUP_FOODS, type Course } from "../nutrition/food-groups";
import type { Rng } from "./workout";

/**
 * Kurallı menü planlayıcısı. Öğünler rastgele besinlerden değil, diyet listelerindeki standart
 * kalıplardan kurulur. Kalıplar Türkiye Beslenme Rehberi (TÜBER) Ek 5'teki yetişkin örnek
 * menüleri ve yaygın diyetisyen listeleri karşılaştırılarak seçildi:
 * - Kahvaltı: yumurta + peynir + zeytin + söğüş + ekmek; ya da yulaf + meyve + kuruyemiş; ya da tost
 * - Öğle/akşam: et, tavuk, balık ya da baklagil + pilav veya ekmek + salata + yoğurt; çorbalı ya da sebzeli
 * - Ara öğün: meyve + kuruyemiş, yoğurt + ceviz, süt/kefir + meyve
 * Yumurta yalnızca kahvaltıda önerilir; bir günde öğle ve akşam yemeği farklı türden olur.
 */

export type MealProfile = {
  goal: string;
  targetKcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  mealsPerDay: number;
  portionStyle: PortionStyle;
};

/**
 * Kalıbın bir parçası. CORE: uygun besin yoksa kalıp kullanılmaz. USUAL: varsa hep eklenir.
 * EXTRA: günlük kalori hedefi yükseldikçe daha sık eklenir.
 */
type Part = { course: Course; need: "CORE" | "USUAL" | "EXTRA"; only?: readonly string[] };
type Template = { weight: number; parts: readonly Part[] };

const core = (course: Course, only?: readonly string[]): Part => ({ course, need: "CORE", only });
const usual = (course: Course): Part => ({ course, need: "USUAL" });
const extra = (course: Course): Part => ({ course, need: "EXTRA" });
const template = (weight: number, ...parts: Part[]): Template => ({ weight, parts });

const BREAKFASTS: readonly Template[] = [
  template(6, core("EGG"), usual("CHEESE"), usual("OLIVE"), usual("GREENS"), usual("BREAD"), extra("SPREAD"), extra("MILK")),
  template(2, core("OATS"), core("FRUIT"), usual("NUTS"), { course: "EGG", need: "EXTRA", only: ["haslanmis-yumurta"] }),
  template(1, core("SANDWICH"), usual("GREENS"), usual("OLIVE"), extra("MILK")),
];
/** Ekmek yenmiyorsa (glutensiz, düşük karbonhidrat): ekmeğin yerini avokado ve meyve alır */
const BREAKFASTS_WITHOUT_BREAD: readonly Template[] = [
  template(3, core("EGG"), usual("CHEESE"), usual("OLIVE"), usual("GREENS"), extra("AVOCADO"), extra("FRUIT"), extra("NUTS")),
];
/** Yumurta yenmiyorsa (vegan, yumurta istemeyen) */
const BREAKFASTS_WITHOUT_EGG: readonly Template[] = [
  template(3, core("CHEESE"), usual("OLIVE"), usual("GREENS"), usual("BREAD"), extra("SPREAD"), extra("MILK")),
  template(2, core("BREAD"), core("SPREAD"), usual("OLIVE"), usual("GREENS"), usual("AVOCADO"), extra("FRUIT")),
  template(2, core("OATS"), core("FRUIT"), usual("NUTS")),
  template(0.2, core("FRUIT"), core("NUTS"), usual("AVOCADO")),
  template(0.2, core("AVOCADO"), core("OLIVE"), usual("GREENS"), usual("NUTS")),
];

/** Vegan kahvaltı: yukarıdakiler ve protein için tofulu menemen */
const PLANT_BREAKFASTS: readonly Template[] = [
  ...BREAKFASTS_WITHOUT_EGG,
  template(4, core("EGG", ["tofulu-menemen"]), usual("OLIVE"), usual("GREENS"), usual("BREAD"), extra("MILK")),
];
/** Vegan ara öğün: kuruyemişin yanında edamame, leblebi ve soya yoğurdu */
const PLANT_SNACKS: readonly Template[] = [
  template(3, core("NUTS", ["edamame", "leblebi", "firinda-nohut", "kabak-cekirdegi"]), core("FRUIT")),
  template(3, core("YOGURT"), core("NUTS", ["leblebi", "kabak-cekirdegi", "badem", "ceviz"])),
  template(2, core("MILK", ["soya-sutu"]), core("NUTS", ["leblebi", "firinda-nohut"])),
];

/** Öğle ve akşam yemeğinin türü */
const DISHES = ["CHICKEN", "RED_MEAT", "FISH", "LEGUME", "SOY", "VEGETABLE"] as const;
type Dish = (typeof DISHES)[number];

function mainTemplates(dish: Dish): readonly Template[] {
  switch (dish) {
    case "CHICKEN":
    case "RED_MEAT":
      return [
        template(3, core(dish), usual("GRAIN"), usual("SALAD"), usual("SIDE_DAIRY"), extra("SOUP")),
        template(3, usual("SOUP"), core(dish), usual("SALAD"), usual("BREAD"), extra("SIDE_DAIRY")),
        template(2, core(dish), usual("VEGETABLE"), usual("BREAD"), usual("SIDE_DAIRY"), extra("SOUP")),
      ];
    case "SOY":
      return [
        template(3, core("SOY"), usual("GRAIN"), usual("SALAD"), usual("SIDE_DAIRY"), extra("SOUP")),
        template(2, usual("SOUP"), core("SOY"), usual("SALAD"), usual("BREAD"), usual("SIDE_DAIRY")),
      ];
    case "FISH":
      return [
        template(3, core("FISH"), usual("SALAD"), usual("BREAD"), extra("SOUP")),
        template(1, core("FISH"), usual("SALAD"), usual("GRAIN"), extra("SOUP")),
      ];
    case "LEGUME":
      return [
        template(4, core("LEGUME"), usual("GRAIN"), usual("SIDE_DAIRY"), usual("SALAD"), extra("SOUP")),
        template(1, core("LEGUME"), usual("BREAD"), usual("SALAD"), usual("SIDE_DAIRY")),
      ];
    case "VEGETABLE":
      return [template(1, usual("SOUP"), core("VEGETABLE"), usual("SIDE_DAIRY"), usual("BREAD"), extra("SALAD"))];
  }
}
/**
 * Ekmek de pilav da yenmiyorsa (düşük karbonhidrat) onların kalorisini avokado ve kuruyemiş karşılar;
 * bitkisel beslenmede başka yağ kaynağı olmadığı için her zaman, diğerlerinde kalori hedefi yüksekse gelir.
 */
function withFatSides(templates: readonly Template[], plantBased: boolean): readonly Template[] {
  const side = plantBased ? usual : extra;
  return templates.map((t) => template(t.weight, ...t.parts, side("AVOCADO"), side("NUTS")));
}
/** Tercihler çok daraldığında (ör. vegan + düşük karbonhidrat) son çare */
const LAST_RESORT_MAINS: readonly Template[] = [
  template(1, core("SALAD"), usual("AVOCADO"), usual("NUTS")),
  template(1, core("GRAIN"), usual("SALAD"), usual("AVOCADO")),
];

const SNACKS: readonly Template[] = [
  template(4, core("FRUIT"), core("NUTS")),
  template(3, core("YOGURT"), core("NUTS")),
  template(3, core("YOGURT"), core("FRUIT")),
  template(2, core("MILK"), core("FRUIT")),
  template(1, core("DRIED_FRUIT"), core("NUTS")),
  template(1, core("FRUIT")),
  template(1, core("YOGURT")),
];
/** Yüksek kalorili planda ara öğün için (TÜBER ikindi örneği: peynirli tost) */
const BIG_SNACKS: readonly Template[] = [
  template(3, core("SANDWICH", ["peynirli-tam-bugday-sandvic"]), core("MILK")),
  template(3, core("FRUIT"), core("NUTS"), core("DRIED_FRUIT")),
  template(3, core("YOGURT"), core("FRUIT"), core("NUTS")),
];
const BIG_SNACK_KCAL = 260;
const LAST_RESORT_SNACKS: readonly Template[] = [template(1, core("NUTS")), template(1, core("AVOCADO")), template(1, core("MILK"))];

/**
 * Dört menünün öğle ve akşam yemekleri. Rehberin haftalık önerisine uygun: balık ve baklagil
 * düzenli gelir, kırmızı et her gün olmaz, öğle ve akşam aynı tür tekrarlanmaz.
 */
const DAY_DISHES: readonly (readonly [Dish, Dish])[] = [
  ["CHICKEN", "FISH"],
  ["LEGUME", "RED_MEAT"],
  ["RED_MEAT", "CHICKEN"],
  ["LEGUME", "CHICKEN"],
];

/** Vegan menüde her gün bir baklagil ve bir soya yemeği: protein hedefi baklagille tek başına tutmuyor */
const PLANT_DAY_DISHES: readonly (readonly [Dish, Dish])[] = [
  ["LEGUME", "SOY"],
  ["SOY", "LEGUME"],
  ["LEGUME", "SOY"],
  ["SOY", "LEGUME"],
];
const ANIMAL_TAGS = new Set<string>(["MEAT", "FISH", "DAIRY", "EGG"]);

/** Bir günde grup başına en fazla kaç kez (yumurta yalnızca kahvaltıda) */
const DAILY_LIMIT: Partial<Record<Course, number>> = { SOUP: 1, NUTS: 1, YOGURT: 1, MILK: 1, DRIED_FRUIT: 1, SANDWICH: 1 };
/** Yüksek kalori hedefinde çorba, kuruyemiş ve süt günde iki kez olabilir */
const HIGH_KCAL = 2700;

const planned = new Set((Object.keys(GROUP_FOODS) as Course[]).flatMap(courseKeys));
/** Örnek menüde önerilebilir mi: elle hazırlanmış besin gruplarından birinde olmalı */
export function isPlannable(food: Pick<PlanFood, "key">): boolean {
  return planned.has(food.key);
}

type Pick_<T> = { course: Course; food: T };
type Meals<T> = Partial<Record<MealSlot, Pick_<T>[]>>;

function weighted<T>(list: readonly T[], weight: (item: T, index: number) => number, rng: Rng): T | undefined {
  const weights = list.map(weight);
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) {
    r -= weights[i];
    if (r <= 0) return list[i];
  }
  return list.at(-1);
}

/** Kullanıcıya uygun besinleri gruplara ayırır */
class Pantry<T extends PlanFood> {
  private readonly byKey: Map<string, T>;
  constructor(foods: readonly T[]) {
    this.byKey = new Map(foods.map((f) => [f.key, f]));
  }
  private get(keys: readonly string[]): T[] {
    return keys.flatMap((k) => this.byKey.get(k) ?? []);
  }
  /** Standart besinler; kullanıcıya uygun standart besin yoksa grubun diğerleri */
  options(course: Course, only?: readonly string[]): T[] {
    if (only) return this.get(only);
    const staples = this.get(GROUP_FOODS[course].staples);
    return staples.length > 0 ? staples : this.get(courseKeys(course));
  }
  all(course: Course): T[] {
    return this.get(courseKeys(course));
  }
  has(course: Course): boolean {
    return this.options(course).length > 0;
  }
}

type DayState = { used: Set<string>; counts: Map<Course, number>; extraChance: number; limitBonus: number };

function buildMeal<T extends PlanFood>(
  templates: readonly Template[],
  minItems: number,
  pantry: Pantry<T>,
  day: DayState,
  usedBefore: ReadonlyMap<string, number>,
  rng: Rng,
): Pick_<T>[] | null {
  const chosen = weighted(templates, (t) => t.weight, rng);
  if (!chosen) return null;
  const meal: Pick_<T>[] = [];
  const fits = (f: T) => !day.used.has(f.id) && goesTogether([...meal.map((m) => m.food), f]);
  for (const { course, need, only } of chosen.parts) {
    if (need === "EXTRA" && rng() > day.extraChance) continue;
    const limit = DAILY_LIMIT[course];
    const full = limit !== undefined && (day.counts.get(course) ?? 0) >= limit + day.limitBonus;
    const standard = full ? [] : pantry.options(course, only).filter(fits);
    // Zorunlu parçada standart besinler tükendiyse grubun diğerleri
    const options = standard.length > 0 || full || only || need !== "CORE" ? standard : pantry.all(course).filter(fits);
    // Listenin başındaki daha yaygın besinler ve önceki menülerde geçmeyenler öne çıkar
    const food = weighted(options, (f, i) => 1 / (1 + 0.25 * i) / (1 + 2 * (usedBefore.get(f.id) ?? 0)), rng);
    if (!food) {
      if (need === "CORE") return null;
      continue;
    }
    meal.push({ course, food });
  }
  if (meal.length < minItems) return null;
  for (const { course, food } of meal) {
    day.used.add(food.id);
    day.counts.set(course, (day.counts.get(course) ?? 0) + 1);
  }
  return meal;
}

type Scored<T extends PlanFood> = { meals: Meals<T>; items: MenuItem<T>[]; lean: boolean; strict: boolean; fatty: boolean; loose: boolean; score: number };

/**
 * Yağı hedefin en çok bu kadarı olan menü tercih edilir. Sıkı sınır (MENU_MAX_FAT_SHARE) yalnızca kabul
 * edilebilirliği belirler; orada durulursa menüler sürekli sınıra yakın, yani hedeften ~%30 yağlı çıkıyor.
 */
export const MENU_PREFERRED_FAT_SHARE = 1.15;
/** Bunun üstü "fazla yağlı": tercih edilen oran tutmuyorsa bile diğer uygun menüler öne geçer */
const FATTY_SHARE = 1.2;

const MAIN_DISH_CATEGORIES = new Set(["MEAT", "FISH", "LEGUME"]);

/** Ana yemeğin iki porsiyona çıkması (300 g tavuk) ancak hedef başka türlü tutmuyorsa kabul edilir */
const DOUBLE_MAIN_PENALTY = 0.12;
/** Önceki menülerdeki ana yemeğin yeniden gelmesi */
const REPEATED_MAIN_PENALTY = 0.08;

function evaluate<T extends PlanFood>(
  meals: Meals<T>,
  targets: MenuTargets,
  style: PortionStyle,
  usedBefore: ReadonlyMap<string, number>,
): Scored<T> {
  const foods = Object.fromEntries(Object.entries(meals).map(([slot, picks]) => [slot, picks.map((p) => p.food)])) as Partial<Record<MealSlot, T[]>>;
  let items = fitServings(foods, targets, style);
  // Çeşitli porsiyonda hedef tutmazsa bir besin 2 porsiyona çıkabilir
  if (style === "VARIED" && menuLimitIssue(menuTotals(items), targets, true)) items = fitServings(foods, targets, "VARIED_FLEX");

  const totals = menuTotals(items);
  const rel = (v: number, t: number) => (t > 0 ? (v - t) / t : 0);
  const protein = rel(totals.proteinG, targets.proteinG);
  const repeats = items.reduce((sum, i) => sum + (usedBefore.get(i.food.id) ?? 0), 0);
  const doubled = items.filter((i) => (i.food.category === "MEAT" || i.food.category === "FISH") && i.servings >= 2).length;
  const strict = menuLimitIssue(totals, targets, true) === null;
  // Yağı az diye her gün aynı yemek (ör. ızgara levrek) gelmesin: ana yemeği tekrarlayan menü öne geçmez
  const repeatedMains = items.filter((i) => MAIN_DISH_CATEGORIES.has(i.food.category) && usedBefore.has(i.food.id)).length;
  return {
    meals,
    items,
    lean: strict && repeatedMains === 0 && doubled === 0 && totals.fatG <= targets.fatG * MENU_PREFERRED_FAT_SHARE,
    strict,
    fatty: totals.fatG > targets.fatG * FATTY_SHARE,
    loose: menuLimitIssue(totals, targets, false) === null,
    score:
      3 * rel(totals.kcal, targets.kcal) ** 2 +
      (protein < 0 ? 4 : 0.3) * protein ** 2 +
      rel(totals.carbG, targets.carbG) ** 2 +
      rel(totals.fatG, targets.fatG) ** 2 +
      DOUBLE_MAIN_PENALTY * doubled +
      REPEATED_MAIN_PENALTY * repeatedMains +
      0.004 * repeats,
  };
}

const better = <T extends PlanFood>(a: Scored<T>, b: Scored<T> | null) =>
  !b || (a.lean !== b.lean ? a.lean : a.strict !== b.strict ? a.strict : a.strict && a.fatty !== b.fatty ? !a.fatty : a.loose !== b.loose ? a.loose : a.score < b.score);

const SWAP_PASSES = 3;

/** Yağı düşürmek için öğünden çıkarılabilecek yağlı eşlikçiler; ana öğünde en az bu kadar besin kalmalı (ara öğünde bir) */
const DROPPABLE = new Set<Course>(["OLIVE", "NUTS", "AVOCADO", "SPREAD"]);
const MIN_ITEMS_AFTER_DROP = 3;

/** Yağ fazlaysa grubun yerine geçebilecek daha yağsız gruplar: yağlı salata yerine söğüş, kuruyemiş yerine meyve ya da yoğurt */
function leanerCourses(slot: MealSlot, course: Course): readonly Course[] {
  if (course === "SALAD" && (slot === "LUNCH" || slot === "DINNER")) return ["GREENS"];
  if (course === "NUTS" && slot.startsWith("SNACK_")) return ["FRUIT", "YOGURT", "DRIED_FRUIT"];
  return [];
}

/** Uygun ama fazla yağlı menüde en yağlı grupları birer birer daha yağsız olanla değiştirir ya da öğünden çıkarır */
function trimFat<T extends PlanFood>(
  start: Scored<T>,
  pantry: Pantry<T>,
  targets: MenuTargets,
  style: PortionStyle,
  usedBefore: ReadonlyMap<string, number>,
): Scored<T> {
  let best = start;
  while (best.strict && !best.lean) {
    let next: Scored<T> | null = null;
    for (const slot of Object.keys(best.meals) as MealSlot[]) {
      for (const [i, { course }] of best.meals[slot]!.entries()) {
        if (best.fatty && DROPPABLE.has(course) && best.meals[slot]!.length > (slot.startsWith("SNACK_") ? 1 : MIN_ITEMS_AFTER_DROP)) {
          const trial = evaluate({ ...best.meals, [slot]: best.meals[slot]!.filter((_, j) => j !== i) }, targets, style, usedBefore);
          if (trial.strict && better(trial, next)) next = trial;
        }
        for (const leaner of leanerCourses(slot, course)) {
          const count = Object.values(best.meals).flat().filter((p) => p.course === leaner).length;
          if (count >= (DAILY_LIMIT[leaner] ?? Infinity)) continue;
          for (const food of pantry.options(leaner)) {
            // Söğüş (domates, salatalık) günde iki öğünde olabilir; diğer besinler tekrarlanmaz
            const taken = leaner === "GREENS" ? best.items.filter((it) => it.slot === slot) : best.items;
            if (taken.some((it) => it.food.id === food.id)) continue;
            const meal = best.meals[slot]!.map((p, j) => (j === i ? { course: leaner, food } : p));
            if (!goesTogether(meal.map((p) => p.food))) continue;
            const trial = evaluate({ ...best.meals, [slot]: meal }, targets, style, usedBefore);
            if (trial.strict && better(trial, next)) next = trial;
          }
        }
      }
    }
    if (!next || menuTotals(next.items).fatG >= menuTotals(best.items).fatG) break;
    best = next;
  }
  return best;
}

/**
 * Sınırlara uymayan ya da fazla yağlı menüde her besini aynı gruptan alternatifleriyle dener; iyileştiren
 * değişiklik kalır. Yalnızca yağ için seyrek besinlere gidilmez.
 */
function improveBySwaps<T extends PlanFood>(
  start: Scored<T>,
  pantry: Pantry<T>,
  targets: MenuTargets,
  style: PortionStyle,
  usedBefore: ReadonlyMap<string, number>,
): Scored<T> {
  let best = start;
  for (let pass = 0; pass < SWAP_PASSES && !best.lean; pass++) {
    const before = best;
    for (const slot of Object.keys(best.meals) as MealSlot[]) {
      for (let i = 0; i < best.meals[slot]!.length && !best.lean; i++) {
        const { course } = best.meals[slot]![i];
        // Önce standart besinler; onlarla olmazsa grubun tamamı
        for (const food of pass === 0 || best.strict ? pantry.options(course) : pantry.all(course)) {
          if (best.items.some((it) => it.food.id === food.id)) continue;
          const meal = best.meals[slot]!.map((p, j) => (j === i ? { course, food } : p));
          if (!goesTogether(meal.map((p) => p.food))) continue;
          const trial = evaluate({ ...best.meals, [slot]: meal }, targets, style, usedBefore);
          if (better(trial, best)) best = trial;
        }
      }
    }
    if (best === before && pass > 0) break;
  }
  return best;
}

/**
 * Sınırlara uyan menüde standart olmayan besinlerin (ör. çökelek, poşe yumurta) yerine, menü yine uyuyorsa
 * standart olanı koyar: seyrek besinler menüde yalnızca hedef onlarsız tutmuyorsa kalır.
 */
function preferStaples<T extends PlanFood>(
  start: Scored<T>,
  pantry: Pantry<T>,
  targets: MenuTargets,
  style: PortionStyle,
  usedBefore: ReadonlyMap<string, number>,
): Scored<T> {
  let best = start;
  for (const slot of Object.keys(best.meals) as MealSlot[]) {
    for (let i = 0; i < best.meals[slot]!.length; i++) {
      const { course, food: current } = best.meals[slot]![i];
      const options = pantry.options(course);
      if (options.some((f) => f.id === current.id)) continue;
      let replacement: Scored<T> | null = null;
      for (const food of options) {
        if (best.items.some((it) => it.food.id === food.id)) continue;
        const meal = best.meals[slot]!.map((p, j) => (j === i ? { course, food } : p));
        if (!goesTogether(meal.map((p) => p.food))) continue;
        const trial = evaluate({ ...best.meals, [slot]: meal }, targets, style, usedBefore);
        if (trial.strict && (trial.lean || !best.lean) && better(trial, replacement)) replacement = trial;
      }
      if (replacement) best = replacement;
    }
  }
  return best;
}

/** Menü başına deneme sayısı; sıkı sınırlara uyan bulunursa birkaç deneme daha yapılıp durulur */
const MAX_TRIES = 240;
/** Bu denemeden sonra yemek türleri serbest kalır (hedef, planlanan türlerle tutmuyorsa) */
const THEMED_TRIES = 160;
const EXTRA_TRIES_AFTER_FIT = 25;
/** Seçilen kalıp kurulamazsa öğün için kaç kez başka kalıp denenir */
const TEMPLATE_TRIES = 6;
/** Bu kadar denemede hiç menü kurulamadıysa son çare kalıpları kullanılır */
const LAST_RESORT_AFTER = 20;

function shuffled<T>(list: readonly T[], rng: Rng): T[] {
  return list
    .map((item) => ({ item, order: rng() }))
    .toSorted((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

export function planMenusByRules<T extends PlanFood>(
  candidates: readonly T[],
  profile: MealProfile,
  rng: Rng = Math.random,
): MenuItem<T>[][] {
  const pantry = new Pantry(candidates);
  const targets: MenuTargets = { kcal: profile.targetKcal, proteinG: profile.proteinG, carbG: profile.carbG, fatG: profile.fatG };
  const slots = dayPlan(profile.mealsPerDay);
  const plantBased = candidates.every((f) => !f.tags.some((t) => ANIMAL_TAGS.has(t)));
  const dishes = DISHES.filter((d) => pantry.has(d) && (d !== "SOY" || plantBased));
  const eatsEggs = pantry.options("EGG").some((f) => f.tags.includes("EGG"));
  const breakfasts = plantBased ? PLANT_BREAKFASTS : !eatsEggs ? BREAKFASTS_WITHOUT_EGG : pantry.has("BREAD") ? BREAKFASTS : BREAKFASTS_WITHOUT_BREAD;
  const lowCarb = !pantry.has("BREAD") && !pantry.has("GRAIN");
  // Baklagil yenmiyorsa (vegan + düşük karbonhidrat) iki ana öğün de farklı soya yemeği olur
  const onlySoy = plantBased && pantry.has("SOY") && !pantry.has("LEGUME");
  // 1500 kcal'de ekler nadiren, 2700 kcal ve üzerinde neredeyse her zaman gelir
  const extraChance = Math.min(0.95, Math.max(0.1, (profile.targetKcal - 1500) / 1200));
  const usedBefore = new Map<string, number>();
  const menus: MenuItem<T>[][] = [];

  /** Uygun olmayan türün yerine (ör. balık yemeyen) diğer öğünden farklı bir tür */
  const resolveDish = (wanted: Dish | null, other: Dish | null): Dish | null => {
    if (onlySoy && pantry.all("SOY").length > 1) return "SOY";
    if (wanted && dishes.includes(wanted) && wanted !== other) return wanted;
    const rest = dishes.filter((d) => d !== other);
    // Sebze yemeği tek başına az proteinlidir; başka seçenek varken öne çıkmaz
    return weighted(rest.length > 0 ? rest : dishes, (d) => (d === "VEGETABLE" ? 0.4 : 1), rng) ?? null;
  };

  const snacks = plantBased ? [...SNACKS, ...PLANT_SNACKS] : SNACKS;

  for (const theme of shuffled(plantBased ? PLANT_DAY_DISHES : DAY_DISHES, rng).slice(0, MENU_COUNT)) {
    let best: Scored<T> | null = null;
    let sinceFit = 0;
    for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
      const themed = attempt < THEMED_TRIES;
      // Yemek türleri yalnızca sınırlar başka türlü tutmuyorsa ya da menü çok yağlı kaldıysa serbest kalır
      if (!themed && best?.strict && !best.fatty) break;
      const lunch = resolveDish(themed ? theme[0] : null, null);
      const dinner = resolveDish(themed ? theme[1] : null, lunch);
      const day: DayState = { used: new Set(), counts: new Map(), extraChance, limitBonus: (profile.targetKcal >= HIGH_KCAL ? 1 : 0) + (lowCarb ? 1 : 0) };
      const meals: Meals<T> = {};
      for (const { slot, share } of slots) {
        const build = (list: readonly Template[], min: number) => {
          for (let i = 0; i < TEMPLATE_TRIES; i++) {
            const meal = buildMeal(list, min, pantry, day, usedBefore, rng);
            if (meal) return meal;
          }
          return null;
        };
        // Son çare kalıplarında günlük sınırlar aranmaz
        const buildAny = (list: readonly Template[], min: number) => {
          if (best || attempt < LAST_RESORT_AFTER) return null;
          day.limitBonus = 3;
          return build(list, min);
        };
        let meal: Pick_<T>[] | null;
        if (slot === "BREAKFAST") meal = build(breakfasts, 2);
        else if (slot.startsWith("SNACK_")) {
          const big = share * profile.targetKcal >= BIG_SNACK_KCAL;
          meal = build(big ? [...snacks, ...BIG_SNACKS] : snacks, 1) ?? buildAny([...LAST_RESORT_SNACKS, ...SNACKS], 1);
        } else {
          const dish = slot === "LUNCH" ? lunch : dinner;
          meal = (dish && build(lowCarb ? withFatSides(mainTemplates(dish), plantBased) : mainTemplates(dish), 2)) ?? buildAny(LAST_RESORT_MAINS, 1);
        }
        if (!meal) break;
        meals[slot] = meal;
      }
      if (Object.keys(meals).length < slots.length) continue;

      const scored = evaluate(meals, targets, profile.portionStyle, usedBefore);
      if (better(scored, best)) best = scored;
      if (best?.lean && ++sinceFit > EXTRA_TRIES_AFTER_FIT) break;
    }
    if (!best) throw new Error("Menü kurulamadı: uygun besin bulunamadı");
    if (!best.lean) best = improveBySwaps(best, pantry, targets, profile.portionStyle, usedBefore);
    best = trimFat(best, pantry, targets, profile.portionStyle, usedBefore);
    if (best.strict) best = preferStaples(best, pantry, targets, profile.portionStyle, usedBefore);
    for (const item of best.items) usedBefore.set(item.food.id, (usedBefore.get(item.food.id) ?? 0) + 1);
    menus.push(best.items);
  }
  return menus;
}
