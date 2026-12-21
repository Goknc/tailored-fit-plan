import {
  dayPlan,
  fitServings,
  mealCombinationIssue,
  MENU_COUNT,
  menuLimitIssue,
  menuTotals,
  type MealSlot,
  type MenuItem,
  type MenuTargets,
  type PlanFood,
  type PortionStyle,
} from "../nutrition/meal-plan";
import type { Rng } from "./workout";

/**
 * Kurallı menü planlayıcısı: yapay zekâ olmadan örnek günlük menüler kurar. Her öğün gerçek
 * hayatta birlikte yenen bir şablondan (ör. yumurta + peynir + ekmek + domates; ızgara tavuk +
 * pilav + salata + yoğurt; meyve + kuruyemiş) rastgele kurulur, porsiyonlar mevcut hesapla
 * verilir ve hedef kalori/protein/karbonhidrat/yağ sınırlarına en iyi uyan kombinasyon seçilir.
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

/** Örnek menüde önerilmeyen atıştırmalık ve hazır yiyecekler (günlükte kaydedilebilirler) */
const NOT_PLANNED = new Set([
  "patates-cipsi", "cikolatali-gofret", "sutlu-cikolata", "kraker", "enerji-icecegi", "soguk-cay", "hamburger",
  "tavuk-burger", "tavuk-nugget", "kofte-ekmek", "kalamar-tava", "katmer", "mihlama", "pankek", "cilbir",
  "sushi", "icli-kofte", "maden-suyu", "americano", "filtre-kahve", "yesil-cay", "latte", "cappuccino",
  "inegol-kofte", "izgara-uskumru", "tavuk-kanat", "kuzu-pirzola", "orman-kebabi", "kuzu-guvec", "tas-kebabi",
  "firin-makarna", "eriste", "ic-pilav", "kiymali-patates-yemegi", "gavurdagi-salata", "saksuka",
]);

/** Örnek menüye girebilir mi (atıştırmalık, hazır yiyecek ve zahmetli yemekler girmez) */
export function isPlannable(food: Pick<PlanFood, "key">): boolean {
  return !NOT_PLANNED.has(food.key);
}

const keys = (...k: string[]) => new Set(k);

const EGG_DISHES = keys("haslanmis-yumurta", "omlet-2-yumurta", "menemen", "peynirli-omlet", "sebzeli-omlet", "cirpilmis-yumurta", "sahanda-yumurta");
const CHEESES = keys("beyaz-peynir", "az-yagli-beyaz-peynir", "kasar-peyniri", "lor-peyniri", "labne", "tulum-peyniri", "krem-peynir-light", "hellim");
const OAT_DISHES = keys("yulaf-ezmesi", "sutlu-yulaf-lapasi", "yogurtlu-granola", "chia-puding", "yulafli-muzlu-pankek", "granola");
const SANDWICHES = keys("avokadolu-yumurtali-tost", "peynirli-tam-bugday-sandvic", "fistik-ezmeli-ekmek");
const FRESH = keys("domates", "salatalik", "siyah-zeytin", "yesil-zeytin");
const SWEET_SPREADS = keys("bal", "recel", "pekmez", "tahin", "fistik-ezmesi");
const BREAKFAST_PROTEIN = keys("haslanmis-yumurta", "yumurta-aki", "hindi-fume", "pastirma", "suzme-yogurt");
const DAIRY_DRINKS = keys("ayran", "kefir", "sut-tam-yagli", "sut-yarim-yagli", "muzlu-sutlu-smoothie", "badem-sutu");
const MAIN_SIDE_DAIRY = keys("cacik", "yogurt-tam-yagli", "suzme-yogurt", "ayran");
const POTATO_SIDES = keys("haslanmis-patates", "firinda-patates", "patates-puresi");
const LIGHT_VEG = keys(
  "coban-salata", "mevsim-salata", "yesil-salata", "roka-salatasi", "semizotu-salatasi", "yunan-salatasi",
  "buharda-sebze", "izgara-sebze", "haslanmis-brokoli", "patlican-salatasi", "mantar-sote",
);
const SNACK_NUTS = keys("ceviz", "findik", "badem", "leblebi", "antep-fistigi", "kaju", "yer-fistigi", "kabak-cekirdegi", "ay-cekirdegi-ici");
const SNACK_DRIED = keys("kuru-kayisi", "hurma", "kuru-incir", "kuru-uzum");
const SNACK_DAIRY = keys("suzme-yogurt", "yogurt-tam-yagli", "meyveli-yogurt", "yogurt-bal-ceviz", "kefir", "sut-yarim-yagli", "sut-tam-yagli", "muzlu-sutlu-smoothie");
const CURED = keys("pastirma", "hindi-fume", "sucuk");
/** Tatlı kahvaltıya (yulaf, meyve) uyan protein kaynakları; şarküteri ve peynir olmaz */
const SWEET_BREAKFAST_PROTEIN = keys("haslanmis-yumurta", "yumurta-aki", "suzme-yogurt", "kefir", "sut-yarim-yagli");
const SNACK_PROTEIN = keys("suzme-yogurt", "lor-peyniri", "yumurta-aki", "haslanmis-yumurta", "kefir");
const FRUIT_EXCLUDE = keys("domates", "salatalik", "avokado");

type Pool<T> = (foods: readonly T[]) => T[];

const byKeys = <T extends PlanFood>(set: ReadonlySet<string>): Pool<T> => (foods) => foods.filter((f) => set.has(f.key));
const byCategory = <T extends PlanFood>(...categories: string[]): Pool<T> => (foods) => foods.filter((f) => categories.includes(f.category));
const fruits = <T extends PlanFood>(foods: readonly T[]) => foods.filter((f) => f.category === "FRUIT" && !FRUIT_EXCLUDE.has(f.key));
const breads = <T extends PlanFood>(foods: readonly T[]) => foods.filter((f) => f.category === "BREAD" && f.servingUnit === "SLICE");

/** Bir öğünün parçası: havuz ve isteğe bağlı mı (yoksa öğün kurulmaz) */
type Role<T> = { pool: Pool<T>; optional?: boolean; weight?: "protein" | "light" };
/** Kahvaltının türü: tatlı (yulaf, meyve) ya da tuzlu (yumurta, peynir, ekmek); ekler buna göre seçilir */
type Template<T> = { roles: readonly Role<T>[]; kind?: "sweet" | "savory" };

const savory = <T>(...roles: Role<T>[]): Template<T> => ({ roles, kind: "savory" });
const sweet = <T>(...roles: Role<T>[]): Template<T> => ({ roles, kind: "sweet" });
const plain = <T>(...roles: Role<T>[]): Template<T> => ({ roles });

function templates<T extends PlanFood>(slot: MealSlot): readonly Template<T>[] {
  if (slot === "BREAKFAST") {
    return [
      savory({ pool: byKeys(EGG_DISHES), weight: "protein" }, { pool: byKeys(CHEESES) }, { pool: breads }, { pool: byKeys(FRESH), optional: true }),
      sweet({ pool: byKeys(OAT_DISHES) }, { pool: fruits, optional: true }, { pool: byKeys(SWEET_BREAKFAST_PROTEIN), weight: "protein" }),
      savory({ pool: byKeys(SANDWICHES) }, { pool: byKeys(DAIRY_DRINKS), optional: true }, { pool: byKeys(FRESH), optional: true }),
      savory({ pool: byKeys(CHEESES) }, { pool: byKeys(BREAKFAST_PROTEIN), weight: "protein" }, { pool: breads }, { pool: byKeys(FRESH) }),
      // Süt ürünü ve ekmek içermeyen kahvaltı (laktozsuz + glutensiz gibi tercihler için)
      savory({ pool: byKeys(EGG_DISHES), weight: "protein" }, { pool: byKeys(FRESH) }, { pool: byKeys(keys("avokado")), optional: true }),
      sweet({ pool: fruits }, { pool: byKeys(keys("haslanmis-yumurta", "yumurta-aki")), weight: "protein" }, { pool: byKeys(SNACK_NUTS), optional: true }),
    ];
  }
  if (slot.startsWith("SNACK_")) {
    return [
      plain({ pool: fruits }, { pool: byKeys(SNACK_NUTS) }),
      plain({ pool: byKeys(SNACK_DAIRY), weight: "protein" }, { pool: fruits }),
      plain({ pool: byKeys(SNACK_DAIRY), weight: "protein" }, { pool: byKeys(SNACK_NUTS), optional: true }),
      plain({ pool: byKeys(SNACK_DRIED) }, { pool: byKeys(SNACK_NUTS) }),
      plain({ pool: fruits }, { pool: byKeys(keys("haslanmis-yumurta", "beyaz-peynir", "az-yagli-beyaz-peynir")), weight: "protein" }),
      plain({ pool: byKeys(SNACK_PROTEIN), weight: "protein" }, { pool: fruits, optional: true }),
    ];
  }
  // Öğle ve akşam: tek ana yemek + (gerekirse) karbonhidrat + sebze/salata + yoğurt/ayran
  return [
    plain(
      { pool: byCategory("MEAT", "FISH"), weight: "protein" },
      { pool: (f) => [...byCategory<T>("GRAIN")(f), ...byKeys<T>(POTATO_SIDES)(f), ...breads(f)] },
      { pool: byKeys(LIGHT_VEG), weight: "light" },
      { pool: byKeys(MAIN_SIDE_DAIRY), optional: true },
    ),
    plain(
      { pool: byCategory("LEGUME"), weight: "protein" },
      { pool: (f) => [...byCategory<T>("GRAIN")(f), ...breads(f)] },
      { pool: byKeys(MAIN_SIDE_DAIRY), optional: true },
      { pool: byKeys(LIGHT_VEG), optional: true, weight: "light" },
    ),
    plain(
      { pool: byCategory("SOUP") },
      { pool: byCategory("MEAT", "FISH"), weight: "protein" },
      { pool: (f) => [...byCategory<T>("GRAIN")(f), ...breads(f)], optional: true },
      { pool: byKeys(LIGHT_VEG), optional: true, weight: "light" },
    ),
  ];
}

/** Öğünün kalorisi düşük kalırsa eklenebilecekler; kahvaltıda türüne uygun olanlar */
function extras<T extends PlanFood>(slot: MealSlot, kind: Template<T>["kind"], foods: readonly T[]): T[] {
  if (slot === "BREAKFAST" && kind === "sweet") {
    return [...fruits(foods), ...byKeys<T>(SNACK_NUTS)(foods), ...byKeys<T>(SWEET_BREAKFAST_PROTEIN)(foods),
      ...byKeys<T>(DAIRY_DRINKS)(foods), ...byKeys<T>(keys("bal"))(foods)];
  }
  if (slot === "BREAKFAST") {
    return [...breads(foods), ...byKeys<T>(FRESH)(foods), ...byKeys<T>(CHEESES)(foods),
      ...byKeys<T>(BREAKFAST_PROTEIN)(foods), ...byKeys<T>(keys("tereyagi", "bal", "recel", "pekmez", "tahin"))(foods),
      ...byKeys<T>(DAIRY_DRINKS)(foods)];
  }
  if (slot.startsWith("SNACK_")) {
    return [...fruits(foods), ...byKeys<T>(SNACK_NUTS)(foods), ...byKeys<T>(SNACK_DAIRY)(foods)];
  }
  return [...breads(foods), ...byKeys<T>(MAIN_SIDE_DAIRY)(foods), ...byKeys<T>(LIGHT_VEG)(foods),
    ...byCategory<T>("GRAIN")(foods), ...byCategory<T>("SOUP")(foods), ...fruits(foods)];
}

/**
 * Bir öğünde en fazla bir tane olabilecek besin grupları: iki farklı ekmek, iki peynir, iki
 * şarküteri, iki tatlı sürülecek, iki kuruyemiş ya da iki içecek aynı öğünde olmaz.
 */
const SINGLE_GROUPS: readonly ((f: PlanFood) => boolean)[] = [
  (f) => f.category === "BREAD" || SANDWICHES.has(f.key),
  (f) => CHEESES.has(f.key),
  (f) => CURED.has(f.key),
  (f) => SWEET_SPREADS.has(f.key) || f.key === "tereyagi",
  (f) => SNACK_NUTS.has(f.key),
  (f) => DAIRY_DRINKS.has(f.key) || f.key === "ayran",
  (f) => f.category === "FRUIT" && !FRESH.has(f.key),
  (f) => f.key === "cacik" || f.key.startsWith("yogurt") || f.key === "suzme-yogurt",
];

/** Öğün kuralları: mevcut birlikte yenebilirlik kontrolü + öğün başına tek grup + besin sayısı sınırı */
export function mealRuleIssue(slot: MealSlot, foods: readonly PlanFood[]): string | null {
  const base = mealCombinationIssue(slot, foods);
  if (base) return base;
  if (SINGLE_GROUPS.some((inGroup) => foods.filter(inGroup).length > 1)) return "two items of the same kind";
  if (foods.length > (slot.startsWith("SNACK_") ? MAX_SNACK_ITEMS : MAX_MEAL_ITEMS)) return "too many items";
  if (foods.some((f) => f.category === "BREAD") && foods.some((f) => f.category === "GRAIN")) return "bread with rice/pasta";
  return null;
}

/** Öğün başına en fazla besin: ana öğün 5, ara öğün 2 (kalori payı yüksekse porsiyon büyür) */
const MAX_MEAL_ITEMS = 5;
const MAX_SNACK_ITEMS = 2;

/** Hedefe göre ağırlıklı rastgele seçim: kilo vermede/kas kazanmada protein yoğun, kilo almada kalori yoğun besin öne çıkar */
function weightedPick<T extends PlanFood>(list: readonly T[], goal: string, kind: Role<T>["weight"], rng: Rng): T | undefined {
  if (list.length === 0) return undefined;
  const weight = (f: T) => {
    const proteinDensity = f.kcal > 0 ? (f.proteinG * 4) / f.kcal : 0;
    if (kind === "protein") return goal === "GAIN" ? 0.5 + proteinDensity + f.kcal / 600 : 0.05 + 8 * proteinDensity ** 2;
    if (kind === "light") return goal === "GAIN" ? 1 : 1 + 100 / Math.max(50, f.kcal);
    return 1;
  };
  const weights = list.map(weight);
  let r = rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) {
    r -= weights[i];
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}

function buildMeal<T extends PlanFood>(
  slot: MealSlot,
  plan: { share: number; min: number; max: number },
  profile: MealProfile,
  foods: readonly T[],
  usedInMenu: Set<string>,
  usedBefore: ReadonlyMap<string, number>,
  rng: Rng,
): T[] | null {
  const options = templates<T>(slot);
  const template = options[Math.floor(rng() * options.length)];
  // Önceki menülerde çok kullanılan besinler daha az seçilir; çeşit artar
  const fresh = (list: readonly T[]) => {
    const unused = list.filter((f) => !usedInMenu.has(f.id));
    const rarely = unused.filter((f) => (usedBefore.get(f.id) ?? 0) === 0);
    return rarely.length > 0 && rng() < 0.85 ? rarely : unused;
  };

  const wanted = plan.share * profile.targetKcal;
  const mealKcal = (list: readonly T[]) => list.reduce((sum, f) => sum + f.kcal, 0);
  const meal: T[] = [];
  for (const role of template.roles) {
    if (role.optional && rng() < 0.4) continue;
    const pool = fresh(role.pool(foods));
    // Öğünün kalori payını aşmayacak besinler; payı dolduysa öğün yeterince doluysa bu parça atlanır
    const remaining = wanted - mealKcal(meal);
    const fitting = pool.filter((f) => f.kcal <= Math.max(remaining * 1.25, 50));
    if (fitting.length === 0 && (role.optional || meal.length >= plan.min)) continue;
    const choices = fitting.length > 0 ? fitting : pool.toSorted((a, b) => a.kcal - b.kcal).slice(0, 3);
    const pick = weightedPick(choices, profile.goal, role.weight, rng);
    if (!pick) {
      if (role.optional) continue;
      return null;
    }
    // Ana yemek zaten karbonhidrat içeriyorsa (makarna, pilavlı) ayrı pilav eklenmez
    if (meal.some((f) => f.carbG >= 30) && (pick.category === "GRAIN" || pick.category === "BREAD") && rng() < 0.8) continue;
    if (mealRuleIssue(slot, [...meal, pick])) continue;
    meal.push(pick);
    usedInMenu.add(pick.id);
  }

  // Kalori payına yaklaşana kadar uygun ekler
  for (let i = 0; i < 4 && meal.length < plan.max; i++) {
    const kcal = mealKcal(meal);
    if (kcal >= wanted * 0.85) break;
    const candidates = fresh(extras(slot, template.kind, foods)).filter(
      (f) => f.kcal <= Math.max((wanted - kcal) * 1.3, 50) && mealRuleIssue(slot, [...meal, f]) === null,
    );
    // Protein hedefi yüksek olan hedeflerde (kilo verme, kas kazanma) ekler de protein yoğun seçilir
    const pick = weightedPick(candidates, profile.goal, profile.goal === "GAIN" ? undefined : "protein", rng);
    if (!pick) break;
    meal.push(pick);
    usedInMenu.add(pick.id);
  }

  if (meal.length < plan.min || mealRuleIssue(slot, meal)) return null;
  return meal;
}

type Scored<T extends PlanFood> = { items: MenuItem<T>[]; strict: boolean; loose: boolean; score: number };

function scoreMenu<T extends PlanFood>(
  items: MenuItem<T>[],
  targets: MenuTargets,
  usedBefore: ReadonlyMap<string, number>,
): Scored<T> {
  const totals = menuTotals(items);
  const rel = (v: number, t: number) => (t > 0 ? (v - t) / t : 0);
  const protein = rel(totals.proteinG, targets.proteinG);
  const repeats = items.reduce((sum, i) => sum + (usedBefore.get(i.food.id) ?? 0), 0);
  const score =
    3 * rel(totals.kcal, targets.kcal) ** 2 +
    (protein < 0 ? 4 : 0.3) * protein ** 2 +
    rel(totals.carbG, targets.carbG) ** 2 +
    rel(totals.fatG, targets.fatG) ** 2 +
    0.01 * repeats;
  return {
    items,
    strict: menuLimitIssue(totals, targets, true) === null,
    loose: menuLimitIssue(totals, targets, false) === null,
    score,
  };
}

const better = <T extends PlanFood>(a: Scored<T>, b: Scored<T> | null) =>
  !b || (a.strict !== b.strict ? a.strict : a.loose !== b.loose ? a.loose : a.score < b.score);

/** Porsiyonları hesaplar; çeşitli porsiyonda hedef tutmazsa bir besin 2 porsiyona çıkabilir */
function fitMeals<T extends PlanFood>(
  meals: Partial<Record<MealSlot, readonly T[]>>,
  targets: MenuTargets,
  style: PortionStyle,
): MenuItem<T>[] {
  const items = fitServings(meals, targets, style);
  return style === "VARIED" && menuLimitIssue(menuTotals(items), targets, true)
    ? fitServings(meals, targets, "VARIED_FLEX")
    : items;
}

/** Bir besinin yerine geçebilecekler: aynı kategoriden, menüde olmayan, kalorisi yakın olanlar */
const SWAP_OPTIONS = 10;
const SWAP_PASSES = 3;

/**
 * Sınırlara uymayan menüyü iyileştirir: her besin, aynı kategoriden alternatifleriyle tek tek
 * denenir; öğün kuralını bozmayan ve menüyü hedefe yaklaştıran değişiklik kalır.
 */
function improveBySwaps<T extends PlanFood>(
  start: Scored<T>,
  foods: readonly T[],
  targets: MenuTargets,
  style: PortionStyle,
  usedBefore: ReadonlyMap<string, number>,
): Scored<T> {
  let best = start;
  for (let pass = 0; pass < SWAP_PASSES && !best.strict; pass++) {
    let improved = false;
    for (let i = 0; i < best.items.length; i++) {
      const current = best.items[i];
      const inMenu = new Set(best.items.map((it) => it.food.id));
      const options = foods
        .filter((f) => f.category === current.food.category && !inMenu.has(f.id))
        .toSorted((a, b) => Math.abs(a.kcal - current.food.kcal) - Math.abs(b.kcal - current.food.kcal))
        .slice(0, SWAP_OPTIONS);
      for (const option of options) {
        const meals: Partial<Record<MealSlot, T[]>> = {};
        best.items.forEach((it, j) => (meals[it.slot] ??= []).push(j === i ? option : it.food));
        if (mealRuleIssue(current.slot, meals[current.slot]!)) continue;
        const trial = scoreMenu(fitMeals(meals, targets, style), targets, usedBefore);
        if (better(trial, best)) {
          best = trial;
          improved = true;
          break;
        }
      }
      if (best.strict) break;
    }
    if (!improved) break;
  }
  return best;
}

/** Menü başına deneme sayısı; sıkı sınırlara uyan bulunursa birkaç deneme daha yapılıp durulur */
const MAX_TRIES = 220;
const EXTRA_TRIES_AFTER_FIT = 25;

export function planMenusByRules<T extends PlanFood>(
  candidates: readonly T[],
  profile: MealProfile,
  rng: Rng = Math.random,
): MenuItem<T>[][] {
  const foods = candidates.filter(isPlannable);
  const targets: MenuTargets = {
    kcal: profile.targetKcal,
    proteinG: profile.proteinG,
    carbG: profile.carbG,
    fatG: profile.fatG,
  };
  const slots = dayPlan(profile.mealsPerDay);
  const usedBefore = new Map<string, number>();
  const menus: MenuItem<T>[][] = [];

  for (let m = 0; m < MENU_COUNT; m++) {
    let best: Scored<T> | null = null;
    let sinceFit = -1;
    for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
      const usedInMenu = new Set<string>();
      const meals: Partial<Record<MealSlot, T[]>> = {};
      let ok = true;
      for (const plan of slots) {
        const meal = buildMeal(plan.slot, plan, profile, foods, usedInMenu, usedBefore, rng);
        if (!meal) {
          ok = false;
          break;
        }
        meals[plan.slot] = meal;
      }
      if (!ok) continue;

      const scored = scoreMenu(fitMeals(meals, targets, profile.portionStyle), targets, usedBefore);
      if (better(scored, best)) best = scored;
      if (best?.strict) {
        sinceFit++;
        if (sinceFit >= EXTRA_TRIES_AFTER_FIT) break;
      }
    }
    if (!best) throw new Error("Menü kurulamadı: uygun besin bulunamadı");
    if (!best.strict) best = improveBySwaps(best, foods, targets, profile.portionStyle, usedBefore);
    for (const item of best.items) usedBefore.set(item.food.id, (usedBefore.get(item.food.id) ?? 0) + 1);
    menus.push(best.items);
  }
  return menus;
}
