import type { Meal, PlanFood } from "./meal-plan";

/**
 * Menüdeki genel besin grupları: kullanıcı "Çorba" başlığını ve altında liste olarak
 * mercimek, ezogelin, şehriye... seçeneklerini görür. Gruplar elle hazırlanmıştır:
 * - `staples`: diyet listelerinde sık önerilen standart besinler; planlayıcı bunlardan seçer
 * - `more`: planlayıcının kendiliğinden önermediği, kullanıcının listeden seçebileceği besinler
 * Listelerin sırası ekrandaki sıradır; en yaygın olan başta gelir.
 */
type GroupFoods = { staples: readonly string[]; more?: readonly string[] };

export const GROUP_FOODS = {
  EGG: {
    staples: ["haslanmis-yumurta", "menemen", "omlet-2-yumurta", "peynirli-omlet", "sebzeli-omlet"],
    more: ["sahanda-yumurta", "cirpilmis-yumurta", "mantarli-omlet", "yumurtali-ispanak", "menemen-peynirli", "poset-yumurta", "tofulu-menemen"],
  },
  CHEESE: {
    staples: ["beyaz-peynir", "az-yagli-beyaz-peynir", "lor-peyniri", "kasar-peyniri"],
    more: ["labne", "tulum-peyniri", "krem-peynir-light", "hellim", "cokelek", "ezine-peyniri", "orgu-peyniri"],
  },
  OLIVE: { staples: ["siyah-zeytin", "yesil-zeytin"] },
  GREENS: { staples: ["domates", "salatalik"] },
  BREAD: { staples: ["tam-bugday-ekmegi", "kepekli-ekmek", "cavdar-ekmegi"], more: ["beyaz-ekmek", "lavas", "eksi-mayali-ekmek", "yulaf-ekmegi", "tam-bugday-lavas", "karabugday-ekmegi", "glutensiz-ekmek"] },
  SPREAD: { staples: ["bal", "pekmez", "tahin"], more: ["recel", "fistik-ezmesi", "tereyagi", "tahin-pekmez", "badem-ezmesi", "acuka"] },
  OATS: { staples: ["sutlu-yulaf-lapasi", "yogurtlu-granola"], more: ["yulaf-ezmesi", "yulafli-muzlu-pankek", "chia-puding", "granola", "gece-yulafi", "elmali-tarcinli-yulaf", "musli"] },
  SANDWICH: { staples: ["peynirli-tam-bugday-sandvic", "avokadolu-yumurtali-tost"], more: ["fistik-ezmeli-ekmek", "tam-bugday-tost"] },
  SOUP: {
    staples: ["mercimek-corbasi", "ezogelin-corbasi", "tarhana-corbasi", "yayla-corbasi", "sehriye-corbasi", "tavuk-suyu-corbasi", "domates-corbasi", "sebze-corbasi"],
    more: ["brokoli-corbasi", "mantar-corbasi", "balkabagi-corbasi", "balik-corbasi", "yesil-mercimek-corbasi", "pirincli-ispanak-corbasi", "kabak-corbasi", "nohut-corbasi", "tavuklu-sebze-corbasi", "domatesli-pirinc-corbasi"],
  },
  CHICKEN: {
    staples: ["izgara-tavuk-gogsu", "tavuk-sote", "tavuk-sis", "firinda-tavuk-but", "firinda-sebzeli-tavuk"],
    more: ["izgara-hindi-gogsu", "izgara-tavuk-but", "haslama-tavuk", "firinda-tavuk-gogsu", "tavuk-guvec", "kagitta-tavuk", "tavuk-kofte", "korili-tavuk", "mantarli-tavuk", "hindi-sote", "izgara-hindi-kofte"],
  },
  RED_MEAT: { staples: ["izgara-kofte", "izmir-kofte", "eksili-sulu-kofte", "izgara-biftek"], more: ["kuzu-sis", "tas-kebabi", "haslama-et", "et-sote", "firinda-kofte-patates", "dana-rosto", "bonfile", "kiymali-kabak", "kiymali-ispanak", "kiymali-karnabahar"] },
  FISH: { staples: ["izgara-levrek", "izgara-somon", "izgara-cupra", "firinda-somon"], more: ["izgara-karides", "firinda-levrek", "firinda-hamsi", "izgara-palamut", "izgara-alabalik", "sardalya", "karides-guvec"] },
  LEGUME: {
    staples: ["kuru-fasulye", "nohut-yemegi", "yesil-mercimek-yemegi", "etli-kuru-fasulye", "etli-nohut"],
    more: ["haslanmis-nohut", "haslanmis-mercimek", "mercimek-koftesi", "firinda-falafel", "barbunya-pilaki", "borulce-salatasi"],
  },
  /** Bitkisel ana yemek; planlayıcı yalnızca vegan menüde kendiliğinden önerir, diğerleri listeden seçebilir */
  SOY: { staples: ["sebzeli-tofu-sote", "soya-kiymali-sebze-sote", "izgara-tofu"] },
  GRAIN: {
    staples: ["bulgur-pilavi", "pirinc-pilavi", "makarna-sade", "tam-bugday-makarna"],
    more: ["haslanmis-bulgur", "haslanmis-pirinc", "esmer-pirinc", "domates-soslu-makarna", "nohutlu-pilav", "kuskus", "kinoa", "haslanmis-patates", "firinda-patates", "siyez-bulguru", "sebzeli-bulgur", "karabugday-pilavi", "firik-pilavi", "sehriyeli-pilav", "firinda-tatli-patates"],
  },
  VEGETABLE: {
    staples: ["zeytinyagli-taze-fasulye", "ispanak-yemegi", "kabak-yemegi", "zeytinyagli-pirasa", "turlu", "bezelye-yemegi"],
    more: ["bamya-yemegi", "zeytinyagli-kereviz", "zeytinyagli-barbunya", "izgara-sebze", "buharda-sebze", "haslanmis-brokoli", "mantar-sote", "zeytinyagli-bezelye", "zeytinyagli-bakla", "semizotu-yemegi", "pazi-yemegi", "zeytinyagli-patlican", "firinda-sebze", "firinda-karnabahar", "karnabahar-graten", "kuskonmaz"],
  },
  SALAD: {
    staples: ["mevsim-salata", "coban-salata", "yesil-salata"],
    more: ["roka-salatasi", "semizotu-salatasi", "yunan-salatasi", "patlican-salatasi", "akdeniz-salatasi", "avokadolu-salata", "havuc-tarator", "yogurtlu-kabak", "pancar-salatasi", "lahana-havuc-salatasi"],
  },
  /** Ana öğünde yemeğin yanında */
  SIDE_DAIRY: { staples: ["yogurt-tam-yagli", "cacik", "ayran"], more: ["suzme-yogurt", "light-yogurt", "soya-yogurdu"] },
  /** Ara öğünde ya da kahvaltıda */
  YOGURT: { staples: ["yogurt-tam-yagli", "suzme-yogurt"], more: ["meyveli-yogurt", "light-yogurt", "protein-yogurt", "soya-yogurdu"] },
  MILK: { staples: ["sut-yarim-yagli", "kefir"], more: ["sut-tam-yagli", "ayran", "badem-sutu", "yulaf-sutu", "soya-sutu"] },
  FRUIT: {
    staples: ["elma", "muz", "portakal", "mandalina", "armut", "kivi"],
    more: ["cilek", "seftali", "uzum", "kiraz", "karpuz", "kavun", "nar", "taze-incir", "erik", "ananas", "yaban-mersini", "greyfurt", "ahududu", "bogurtlen", "kayisi", "nektarin", "mango", "ayva", "dut", "trabzon-hurmasi"],
  },
  NUTS: { staples: ["ceviz", "badem", "findik"], more: ["leblebi", "kaju", "antep-fistigi", "yer-fistigi", "kabak-cekirdegi", "ay-cekirdegi-ici", "karisik-kuruyemis", "firinda-nohut", "edamame"] },
  DRIED_FRUIT: { staples: ["kuru-kayisi", "hurma"], more: ["kuru-incir", "kuru-uzum", "kuru-erik", "kuru-dut"] },
  AVOCADO: { staples: ["avokado"] },
} as const satisfies Record<string, GroupFoods>;

/** Planlayıcının kullandığı ayrıntılı grup (ana yemekler tavuk, kırmızı et ve balık diye ayrılır) */
export type Course = keyof typeof GROUP_FOODS;

/** Ekranda gösterilen grup: tavuk, et, balık ve tofu tek "Ana yemek" başlığında birbirinin alternatifidir */
export type FoodGroup = Exclude<Course, "CHICKEN" | "RED_MEAT" | "FISH" | "SOY"> | "MAIN" | "OTHER";

const MAIN_COURSES: readonly Course[] = ["CHICKEN", "RED_MEAT", "FISH", "SOY"];
const GROUP_COURSES = Object.keys(GROUP_FOODS) as Course[];

export const courseKeys = (course: Course): readonly string[] => {
  const g: GroupFoods = GROUP_FOODS[course];
  return [...g.staples, ...(g.more ?? [])];
};

const groupKeys = (group: FoodGroup): readonly string[] =>
  group === "OTHER" ? [] : group === "MAIN" ? MAIN_COURSES.flatMap(courseKeys) : courseKeys(group);

const isMainMeal = (meal: Meal) => meal === "LUNCH" || meal === "DINNER";

/** Besinin genel grubu; yoğurt ve ayran ana öğünde "yanında", ara öğünde tek başına sayılır */
export function foodGroup(food: Pick<PlanFood, "key" | "category">, meal: Meal): FoodGroup {
  const order = isMainMeal(meal) ? GROUP_COURSES : GROUP_COURSES.filter((c) => c !== "SIDE_DAIRY");
  const course = order.find((c) => courseKeys(c).includes(food.key));
  if (course) return MAIN_COURSES.includes(course) ? "MAIN" : (course as FoodGroup);
  // Listede olmayan besinler (eski menüler): kategorisine göre
  switch (food.category) {
    case "MEAT":
    case "FISH": return "MAIN";
    case "SNACK": return "NUTS";
    case "DAIRY": return "YOGURT";
    case "DRINK": return "MILK";
    case "SOUP":
    case "LEGUME":
    case "GRAIN":
    case "BREAD":
    case "VEGETABLE":
    case "SALAD":
    case "FRUIT": return food.category;
    default: return "OTHER";
  }
}

const LENTIL_SOUPS = new Set(["mercimek-corbasi", "ezogelin-corbasi", "yesil-mercimek-corbasi", "nohut-corbasi"]);

const SOY_KEYS = new Set<string>(GROUP_FOODS.SOY.staples);

/**
 * Aynı öğünde birlikte önerilmeyenler: balıkla yoğurt/ayran, baklagil yemeğiyle mercimekli
 * çorba, sulu yemekle çorba, ekmekle pilav/makarna. Uygunsa true.
 */
export function goesTogether(foods: readonly Pick<PlanFood, "key" | "category" | "tags">[]): boolean {
  const has = (test: (f: (typeof foods)[number]) => boolean) => foods.some(test);
  if (has((f) => f.category === "FISH") && has((f) => f.category !== "FISH" && f.tags.includes("DAIRY") && ["DAIRY", "DRINK", "SALAD", "SOUP"].includes(f.category))) return false;
  if (has((f) => f.category === "LEGUME" && !SOY_KEYS.has(f.key)) && has((f) => LENTIL_SOUPS.has(f.key))) return false;
  if (has((f) => f.key === "eksili-sulu-kofte" || f.key === "haslama-et") && has((f) => f.category === "SOUP")) return false;
  return !(has((f) => f.category === "GRAIN") && has((f) => f.category === "BREAD"));
}

/**
 * Bir kalemin aynı gruptan alternatifleri, gruptaki sırayla. Adaylar kullanıcının tercihlerine
 * göre süzülmüş olmalı; öğündeki diğer besinlerle uyuşmayanlar ve zaten öğünde olanlar çıkarılır.
 */
export function groupAlternatives<T extends Pick<PlanFood, "id" | "key" | "category" | "tags">>(
  candidates: readonly T[],
  current: Pick<PlanFood, "id" | "key" | "category">,
  meal: Meal,
  others: readonly Pick<PlanFood, "id" | "key" | "category" | "tags">[],
): T[] {
  const byKey = new Map(candidates.map((f) => [f.key, f]));
  const taken = new Set([current.id, ...others.map((f) => f.id)]);
  return groupKeys(foodGroup(current, meal))
    .map((key) => byKey.get(key))
    .filter((f): f is T => f !== undefined && !taken.has(f.id) && (!isMainMeal(meal) || goesTogether([...others, f])));
}

/** Seçili besinin, alternatifleriyle birlikte gösterilen listedeki sırası; seçim değişince liste yerinde kalır */
export function optionIndex(
  current: Pick<PlanFood, "key" | "category">,
  meal: Meal,
  alternatives: readonly { key: string }[],
): number {
  const keys = groupKeys(foodGroup(current, meal));
  const own = keys.indexOf(current.key);
  return own < 0 ? 0 : alternatives.filter((a) => keys.indexOf(a.key) < own).length;
}
