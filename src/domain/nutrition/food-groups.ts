import type { PlanFood } from "./meal-plan";

/**
 * Menüde gösterilen genel besin grupları: kullanıcı "Mantar çorbası" yerine "Çorba" görür,
 * altında aynı gruptan alternatifler (mercimek, ezogelin, şehriye...) sunulur. Grup,
 * birbirinin yerine geçebilecek besinleri bir araya getirir.
 */
export const FOOD_GROUPS = [
  "SOUP", "MAIN", "LEGUME", "GRAIN", "BREAD", "VEGETABLE", "SALAD", "YOGURT", "DRINK", "EGG", "CHEESE",
  "CURED", "OATS", "SANDWICH", "SPREAD", "OLIVE_VEG", "FRUIT", "DRIED_FRUIT", "NUTS", "OTHER",
] as const;
export type FoodGroup = (typeof FOOD_GROUPS)[number];

const keys = (...k: string[]) => new Set(k);

const EGGS = keys(
  "haslanmis-yumurta", "omlet-2-yumurta", "menemen", "peynirli-omlet", "sebzeli-omlet", "cirpilmis-yumurta",
  "sahanda-yumurta", "yumurta-aki",
);
const CHEESES = keys("beyaz-peynir", "az-yagli-beyaz-peynir", "kasar-peyniri", "lor-peyniri", "labne", "tulum-peyniri", "krem-peynir-light", "hellim");
const CURED = keys("pastirma", "hindi-fume", "sucuk");
const OATS = keys("yulaf-ezmesi", "sutlu-yulaf-lapasi", "yogurtlu-granola", "chia-puding", "yulafli-muzlu-pankek", "granola");
const SANDWICHES = keys("avokadolu-yumurtali-tost", "peynirli-tam-bugday-sandvic", "fistik-ezmeli-ekmek");
const SPREADS = keys("bal", "recel", "pekmez", "tahin", "fistik-ezmesi", "tereyagi");
const OLIVE_VEG = keys("domates", "salatalik", "siyah-zeytin", "yesil-zeytin", "avokado");
const YOGURTS = keys("yogurt-tam-yagli", "suzme-yogurt", "meyveli-yogurt", "yogurt-bal-ceviz", "cacik");
const DRINKS = keys("ayran", "kefir", "sut-tam-yagli", "sut-yarim-yagli", "muzlu-sutlu-smoothie", "badem-sutu");
const DRIED = keys("kuru-kayisi", "hurma", "kuru-incir", "kuru-uzum");
const POTATOES = keys("haslanmis-patates", "firinda-patates", "patates-puresi");

/** Besinin genel grubu */
export function foodGroup(food: Pick<PlanFood, "key" | "category">): FoodGroup {
  const { key, category } = food;
  if (EGGS.has(key)) return "EGG";
  if (CHEESES.has(key)) return "CHEESE";
  if (CURED.has(key)) return "CURED";
  if (OATS.has(key)) return "OATS";
  if (SANDWICHES.has(key)) return "SANDWICH";
  if (SPREADS.has(key)) return "SPREAD";
  if (OLIVE_VEG.has(key)) return "OLIVE_VEG";
  if (YOGURTS.has(key)) return "YOGURT";
  if (DRINKS.has(key)) return "DRINK";
  if (DRIED.has(key)) return "DRIED_FRUIT";
  if (POTATOES.has(key)) return "GRAIN";
  switch (category) {
    case "SOUP": return "SOUP";
    case "MEAT":
    case "FISH": return "MAIN";
    case "LEGUME": return "LEGUME";
    case "GRAIN": return "GRAIN";
    case "BREAD": return "BREAD";
    case "VEGETABLE": return "VEGETABLE";
    case "SALAD": return "SALAD";
    case "FRUIT": return "FRUIT";
    case "SNACK": return "NUTS";
    case "DAIRY": return "YOGURT";
    case "DRINK": return "DRINK";
    default: return "OTHER";
  }
}

/** Bir öğünde aynı gruptan seçenekler arasında gösterilecek en fazla alternatif */
export const MAX_GROUP_ALTERNATIVES = 8;

/**
 * Aynı gruptan alternatifler: kullanıcıya uygun adaylar (tercihler ve yemediği besinler önceden
 * süzülmüş), o öğünde zaten olanlar hariç; kalorisi en yakın olanlar önce.
 */
export function groupAlternatives<T extends Pick<PlanFood, "id" | "key" | "category" | "kcal">>(
  candidates: readonly T[],
  current: Pick<PlanFood, "id" | "key" | "category" | "kcal">,
  takenIds: ReadonlySet<string>,
  limit = MAX_GROUP_ALTERNATIVES,
): T[] {
  const group = foodGroup(current);
  return candidates
    .filter((f) => f.id !== current.id && !takenIds.has(f.id) && foodGroup(f) === group)
    .toSorted((a, b) => Math.abs(a.kcal - current.kcal) - Math.abs(b.kcal - current.kcal))
    .slice(0, limit);
}
