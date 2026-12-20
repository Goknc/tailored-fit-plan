import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assignFoodRefs, parseMealPlanResponse } from "../../src/ai/meal-plan";
import { AiResponseError } from "../../src/ai/workout-plan";
import { foodSeedSchema } from "../../src/domain/nutrition/foods";
import { foldForSearch } from "../../src/domain/nutrition/meal-log";
import {
  addExcludedFood,
  dayPlan,
  fitServings,
  foodAlternatives,
  maxServingsFor,
  mealCombinationIssue,
  minServingsFor,
  servingStepFor,
  mealToSlot,
  replacementServings,
  slotToMeal,
  mealPlanCandidates,
  menuTotals,
  menuWithinLimits,
  type PlanFood,
} from "../../src/domain/nutrition/meal-plan";

const seed = foodSeedSchema
  .array()
  .parse(JSON.parse(readFileSync(join(__dirname, "../../prisma/seed-data/foods.json"), "utf-8")));

const foods: PlanFood[] = seed.map((f) => ({
  id: f.key,
  key: f.key,
  nameTr: f.name,
  searchName: foldForSearch(f.name),
  category: f.category,
  servingUnit: f.unit,
  tags: f.tags,
  kcal: f.kcal,
  proteinG: f.protein,
  carbG: f.carb,
  fatG: f.fat,
}));

function food(over: Partial<PlanFood> & { id: string }): PlanFood {
  return {
    key: over.id,
    nameTr: over.id,
    searchName: over.id,
    category: "MEAT",
    servingUnit: "PORTION",
    tags: [],
    kcal: 200,
    proteinG: 15,
    carbG: 10,
    fatG: 11,
    ...over,
  };
}

describe("mealPlanCandidates", () => {
  it("protein tozu gibi takviyeler menüye girmez", () => {
    const list = [food({ id: "whey", searchName: "whey protein tozu" }), food({ id: "tavuk" })];
    expect(mealPlanCandidates(list, [], []).map((f) => f.id)).toEqual(["tavuk"]);
  });

  it("hamur işi, zahmetli ve lokanta yemekleri menüye girmez", () => {
    const names = mealPlanCandidates(foods, [], []).map((f) => f.key);
    for (const key of ["sigara-boregi", "peynirli-pogaca", "kuzu-tandir", "lahmacun", "kola"]) {
      expect(names).not.toContain(key);
    }
    expect(names).toContain("izgara-tavuk-gogsu");
    expect(names).toContain("tavuklu-pilav");
  });

  it("tatlılar menüye girmez", () => {
    const result = mealPlanCandidates(foods, [], []);
    expect(result.length).toBeGreaterThan(100);
    expect(result.some((f) => f.category === "DESSERT")).toBe(false);
  });

  it("vegan tercihte et, balık, süt, yumurta, bal etiketli besin kalmaz", () => {
    const result = mealPlanCandidates(foods, ["VEGAN"], []);
    const banned = ["MEAT", "FISH", "DAIRY", "EGG", "HONEY"];
    expect(result.some((f) => f.tags.some((t) => banned.includes(t)))).toBe(false);
    expect(result.length).toBeGreaterThan(0);
  });

  it("yemediği besin adın içinde geçiyorsa çıkar; Türkçe harfler sadeleştirilir", () => {
    const list = [
      food({ id: "a", searchName: "patlican kebabi" }),
      food({ id: "b", searchName: "karniyarik" }),
      food({ id: "c", searchName: "mercimek corbasi" }),
    ];
    expect(mealPlanCandidates(list, [], ["Patlıcan", "  "]).map((f) => f.id)).toEqual(["b", "c"]);
  });
});

describe("menuWithinLimits", () => {
  const targets = { kcal: 2000, proteinG: 100, carbG: 250, fatG: 60 };
  const at = (kcal: number, proteinG: number) => ({ kcal, proteinG, carbG: 0, fatG: 0 });

  // Sınır değerler: kalori ±%10, protein en az %80
  it.each([
    [at(1800, 100), true],
    [at(1799, 100), false],
    [at(2200, 100), true],
    [at(2201, 100), false],
    [at(2000, 80), true],
    [at(2000, 79.9), false],
  ])("%o → %s", (totals, expected) => {
    expect(menuWithinLimits(totals, targets)).toBe(expected);
  });
});

describe("fitServings", () => {
  const pick = (...names: string[]) =>
    names.map((n) => {
      const f = foods.find((x) => x.nameTr === n);
      if (!f) throw new Error(`Test verisinde yok: ${n}`);
      return f;
    });
  const meals = {
    BREAKFAST: pick(...seed.filter((f) => f.category === "BREAKFAST").slice(0, 3).map((f) => f.name)),
    LUNCH: pick(...seed.filter((f) => f.category === "SOUP").slice(0, 1).map((f) => f.name),
      ...seed.filter((f) => f.category === "MEAT").slice(0, 1).map((f) => f.name)),
    DINNER: pick(...seed.filter((f) => f.category === "FISH").slice(0, 1).map((f) => f.name),
      ...seed.filter((f) => f.category === "SALAD").slice(0, 1).map((f) => f.name)),
    SNACK_1: pick(...seed.filter((f) => f.category === "FRUIT").slice(0, 1).map((f) => f.name)),
  };

  it("1500 kcal hedefe oturur", () => {
    const kcal = 1500;
    const targets = { kcal, proteinG: kcal * 0.06, carbG: (kcal * 0.45) / 4, fatG: (kcal * 0.3) / 9 };
    expect(menuWithinLimits(menuTotals(fitServings(meals, targets)), targets)).toBe(true);
  });

  // Az besinli menüde yüksek hedef için porsiyon şişirilmez: tavan korunur, eksik kalan menü reddedilir
  it.each([1500, 2000, 2400])("%i kcal: porsiyonlar yarım adımlı ve besin tavanını aşmaz", (kcal) => {
    const targets = { kcal, proteinG: kcal * 0.06, carbG: (kcal * 0.45) / 4, fatG: (kcal * 0.3) / 9 };
    for (const { food: f, servings } of fitServings(meals, targets)) {
      expect(servings * 2).toBe(Math.round(servings * 2));
      expect(servings).toBeGreaterThanOrEqual(0.5);
      expect(servings).toBeLessThanOrEqual(maxServingsFor(f));
    }
  });

  it("porsiyonlar besine göre tavanı aşmaz; yüksek hedef daha çok besinle karşılanır", () => {
    const byName = (n: string) => pick(n)[0];
    const big = {
      BREAKFAST: ["Menemen", "Beyaz peynir", "Tam buğday ekmeği", "Siyah zeytin", "Bal"].map(byName),
      SNACK_1: ["Ceviz", "Muz"].map(byName),
      LUNCH: ["Mercimek çorbası", "Izgara köfte", "Bulgur pilavı", "Çoban salata", "Ayran"].map(byName),
      SNACK_2: ["Badem", "Süzme yoğurt"].map(byName),
      DINNER: ["Nohut yemeği", "Pirinç pilavı", "Cacık", "Lavaş"].map(byName),
      SNACK_3: ["Fındık", "Elma"].map(byName),
    };
    const kcal = 4500;
    const targets = { kcal, proteinG: 180, carbG: (kcal * 0.5) / 4, fatG: (kcal * 0.3) / 9 };
    const items = fitServings(big, targets);
    for (const { food: f, servings } of items) expect(servings).toBeLessThanOrEqual(maxServingsFor(f));
    const soup = items.find((i) => i.food.nameTr === "Mercimek çorbası")!;
    expect(soup.servings).toBeLessThanOrEqual(1.5);
    expect(menuWithinLimits(menuTotals(items), targets)).toBe(true);
  });

  it("ulaşılamayan hedefte porsiyon sınırı aşılmaz, kontrol reddeder", () => {
    const tiny = { BREAKFAST: [food({ id: "a", kcal: 20 })] };
    const targets = { kcal: 2000, proteinG: 100, carbG: 250, fatG: 60 };
    const items = fitServings(tiny, targets);
    expect(items[0].servings).toBe(5);
    expect(menuWithinLimits(menuTotals(items), targets)).toBe(false);
  });
});

describe("parseMealPlanResponse", () => {
  const candidates = Array.from({ length: 12 }, (_, i) => food({ id: `x${i}`, category: "DAIRY" }));
  const refs = assignFoodRefs(candidates);
  const menu = (menuIndex: number, overrides: Record<string, string[]> = {}) => ({
    menuIndex,
    meals: {
      BREAKFAST: ["f1", "f2"],
      LUNCH: ["f3", "f4"],
      SNACK_1: ["f7"],
      DINNER: ["f5", "f6"],
      ...overrides,
    },
  });
  const raw = (menus: unknown[]) =>
    JSON.stringify({ explanation: "Bu menüler hedefine uygun, dengeli öğünlerden oluşuyor.", menus });

  it("geçerli cevabı besinlere çevirir", () => {
    const plan = parseMealPlanResponse(raw([menu(1), menu(2), menu(3), menu(4)]), candidates, refs, 4);
    expect(plan.menus).toHaveLength(4);
    expect(plan.menus[0].SNACK_1?.map((f) => f.id)).toEqual(["x6"]);
  });

  it("5 öğünde ikinci ara öğün de istenir", () => {
    const five = (i: number) => menu(i, { SNACK_2: ["f8"] });
    expect(() => parseMealPlanResponse(raw([menu(1), menu(2), menu(3), menu(4)]), candidates, refs, 5)).toThrow(AiResponseError);
    const plan = parseMealPlanResponse(raw([five(1), five(2), five(3), five(4)]), candidates, refs, 5);
    expect(plan.menus[0].SNACK_2?.map((f) => f.id)).toEqual(["x7"]);
  });

  it.each([
    ["geçersiz JSON", "{"],
    ["eksik menü", raw([menu(1), menu(2)])],
    ["aday dışı ref", raw([menu(1, { SNACK_1: ["f99"] }), menu(2), menu(3)])],
    ["menüde tekrar", raw([menu(1, { SNACK_1: ["f1"] }), menu(2), menu(3)])],
    ["öğün boş", raw([menu(1, { SNACK_1: [] }), menu(2), menu(3)])],
    ["kahvaltıda 7 besin", raw([menu(1, { BREAKFAST: ["f1", "f2", "f8", "f9", "f10", "f11", "f12"] }), menu(2), menu(3)])],
  ])("%s → reddedilir", (_, input) => {
    expect(() => parseMealPlanResponse(input, candidates, refs, 4)).toThrow(AiResponseError);
  });
});

describe("foodAlternatives", () => {
  const food = (id: string, category: string, kcal: number) => ({ id, category, kcal });
  const candidates = [
    food("mercimek", "SOUP", 150),
    food("ezogelin", "SOUP", 160),
    food("domates", "SOUP", 120),
    food("tavuk-suyu", "SOUP", 90),
    food("nohut", "LEGUME", 300),
  ];

  it("aynı kategoriden, kalorisi en yakın olanlar önce", () => {
    const result = foodAlternatives(candidates, food("mercimek", "SOUP", 150), new Set());
    expect(result.map((f) => f.id)).toEqual(["ezogelin", "domates", "tavuk-suyu"]);
  });

  it("öğünde zaten olan besini ve kendisini önermez", () => {
    const result = foodAlternatives(candidates, food("mercimek", "SOUP", 150), new Set(["ezogelin"]));
    expect(result.map((f) => f.id)).toEqual(["domates", "tavuk-suyu"]);
  });

  it("sınır kadar döner", () => {
    expect(foodAlternatives(candidates, food("mercimek", "SOUP", 150), new Set(), 1)).toHaveLength(1);
  });
});

describe("replacementServings", () => {
  it.each([
    [300, 150, "PORTION", 2], // kalori korunur
    [300, 400, "PORTION", 1], // 0.75 → 1 (yarım porsiyona yuvarlanır)
    [100, 400, "PORTION", 0.5], // alt sınır
    [2000, 100, "PORTION", 3], // 100 kcal'lik porsiyonun tavanı
    [600, 160, "BOWL", 1.5], // kase tavanı
    [100, 0, "PORTION", 1],
  ])("önceki %s kcal, yeni porsiyon %s kcal (%s) → %s", (previous, kcal, servingUnit, expected) => {
    expect(replacementServings(previous, { kcal, servingUnit })).toBe(expected);
  });
});

describe("maxServingsFor", () => {
  it.each([
    ["BOWL", 163, 1.5], // çorba
    ["PLATE", 281, 1], // nohut yemeği: tabak tek porsiyon
    ["PIECE", 11, 5], // zeytin
    ["PIECE", 75, 3], // yumurta
    ["HANDFUL", 211, 1.5], // ceviz
    ["TABLESPOON", 66, 2], // bal
    ["PIECE", 384, 1], // bazlama: tam adet
    ["PORTION", 330, 1.5], // köfte
    ["CAN", 130, 1],
    ["SLICE", 300, 1], // börek dilimi: tam adet
  ])("%s, %s kcal → en fazla %s", (servingUnit, kcal, expected) => {
    expect(maxServingsFor({ servingUnit, kcal })).toBe(expected);
  });
});

describe("dayPlan", () => {
  it.each([4, 5, 6])("%i öğünde kalori payları toplamı 1", (n) => {
    const plan = dayPlan(n);
    expect(plan).toHaveLength(n);
    expect(plan.reduce((sum, s) => sum + s.share, 0)).toBeCloseTo(1);
  });

  it("öğün yeri kayda ve geri çevrilir; eski ara öğün (0) ilk ara öğün sayılır", () => {
    expect(slotToMeal("SNACK_2")).toEqual({ meal: "SNACK", slot: 2 });
    expect(slotToMeal("LUNCH")).toEqual({ meal: "LUNCH", slot: 0 });
    expect(mealToSlot("SNACK", 0)).toBe("SNACK_1");
    expect(mealToSlot("SNACK", 3)).toBe("SNACK_3");
  });
});

describe("addExcludedFood", () => {
  const limits = { maxChars: 300, maxItems: 30 };

  it("listeye küçük harfle ekler", () => {
    expect(addExcludedFood(["mantar"], "Nohut yemeği", limits)).toEqual(["mantar", "nohut yemeği"]);
  });

  it("listedeki bir kelimeyle zaten eşleşiyorsa eklemez", () => {
    expect(addExcludedFood(["nohut"], "Nohut yemeği", limits)).toEqual(["nohut"]);
  });

  it("metin veya madde sınırını aşacaksa eklemez", () => {
    expect(addExcludedFood(["a".repeat(295)], "Nohut yemeği", limits)).toEqual(["a".repeat(295)]);
    const full = Array.from({ length: 30 }, (_, i) => `b${i}`);
    expect(addExcludedFood(full, "Nohut yemeği", limits)).toEqual(full);
  });
});

describe("gerçekçi porsiyon ve öğün uyumu", () => {
  it("tane ile sayılanlar tam adet, ana yemek en az 1 porsiyon", () => {
    expect(servingStepFor({ servingUnit: "PIECE", kcal: 92 })).toBe(1);
    expect(minServingsFor({ servingUnit: "PIECE", kcal: 92 })).toBe(1);
    expect(servingStepFor({ servingUnit: "BOWL", kcal: 160 })).toBe(0.5);
    expect(minServingsFor({ servingUnit: "PORTION", kcal: 404, category: "FISH" })).toBe(1);
    expect(minServingsFor({ servingUnit: "PORTION", kcal: 237, category: "GRAIN" })).toBe(0.5);
    expect(replacementServings(40, { servingUnit: "PIECE", kcal: 92 })).toBe(1);
  });

  it("fitServings yarım yumurta ya da yarım ana yemek üretmez", () => {
    const byName = (n: string) => foods.find((f) => f.nameTr === n)!;
    const meals = {
      BREAKFAST: ["Haşlanmış yumurta", "Beyaz peynir", "Tam buğday ekmeği", "Siyah zeytin"].map(byName),
      LUNCH: ["Izgara tavuk göğsü", "Pirinç pilavı", "Çoban salata"].map(byName),
      SNACK_1: ["Muz", "Badem"].map(byName),
      DINNER: ["Izgara somon", "Izgara sebze", "Mevsim salata"].map(byName),
    };
    const targets = { kcal: 1500, proteinG: 110, carbG: 150, fatG: 50 };
    for (const { food: f, servings } of fitServings(meals, targets)) {
      expect(servings).toBeGreaterThanOrEqual(minServingsFor(f));
      expect(servings / servingStepFor(f)).toBe(Math.round(servings / servingStepFor(f)));
    }
  });

  const c = (category: string) => ({ category });
  it.each([
    ["LUNCH", ["FISH", "VEGETABLE", "GRAIN"], true],
    ["LUNCH", ["FISH", "MEAT", "SALAD"], false], // iki ana yemek
    ["DINNER", ["MEAT", "GRAIN", "GRAIN"], false], // pilav + makarna
    ["DINNER", ["SOUP", "SOUP", "MEAT"], false],
    ["SNACK_1", ["FRUIT", "SNACK"], true],
    ["SNACK_2", ["MEAT"], false], // ara öğünde yemek
  ] as const)("%s %j → uygun: %s", (slot, categories, ok) => {
    expect(mealCombinationIssue(slot, categories.map(c)) === null).toBe(ok);
  });
});
