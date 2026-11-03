import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { assignFoodRefs, parseMealPlanResponse } from "../../src/ai/meal-plan";
import { AiResponseError } from "../../src/ai/workout-plan";
import { foodSeedSchema } from "../../src/domain/nutrition/foods";
import { foldForSearch } from "../../src/domain/nutrition/meal-log";
import {
  fitServings,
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
  nameTr: f.name,
  searchName: foldForSearch(f.name),
  category: f.category,
  tags: f.tags,
  kcal: f.kcal,
  proteinG: f.protein,
  carbG: f.carb,
  fatG: f.fat,
}));

function food(over: Partial<PlanFood> & { id: string }): PlanFood {
  return {
    nameTr: over.id,
    searchName: over.id,
    category: "MEAT",
    tags: [],
    kcal: 200,
    proteinG: 15,
    carbG: 10,
    fatG: 11,
    ...over,
  };
}

describe("mealPlanCandidates", () => {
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
    SNACK: pick(...seed.filter((f) => f.category === "FRUIT").slice(0, 1).map((f) => f.name)),
  };

  it.each([1500, 2000, 2600, 3200])("%i kcal hedefe oturur, porsiyonlar yarım adımlı", (kcal) => {
    const targets = { kcal, proteinG: kcal * 0.06, carbG: (kcal * 0.45) / 4, fatG: (kcal * 0.3) / 9 };
    const items = fitServings(meals, targets);
    expect(menuWithinLimits(menuTotals(items), targets)).toBe(true);
    for (const { servings } of items) {
      expect(servings * 2).toBe(Math.round(servings * 2));
      expect(servings).toBeGreaterThanOrEqual(0.5);
      expect(servings).toBeLessThanOrEqual(3);
    }
  });

  it("ulaşılamayan hedefte porsiyon sınırı aşılmaz, kontrol reddeder", () => {
    const tiny = { BREAKFAST: [food({ id: "a", kcal: 20 })], LUNCH: [], DINNER: [], SNACK: [] };
    const targets = { kcal: 2000, proteinG: 100, carbG: 250, fatG: 60 };
    const items = fitServings(tiny, targets);
    expect(items[0].servings).toBe(3);
    expect(menuWithinLimits(menuTotals(items), targets)).toBe(false);
  });
});

describe("parseMealPlanResponse", () => {
  const candidates = Array.from({ length: 12 }, (_, i) => food({ id: `x${i}` }));
  const refs = assignFoodRefs(candidates);
  const menu = (menuIndex: number, overrides: Record<string, string[]> = {}) => ({
    menuIndex,
    meals: {
      BREAKFAST: ["f1", "f2"],
      LUNCH: ["f3", "f4"],
      DINNER: ["f5", "f6"],
      SNACK: ["f7"],
      ...overrides,
    },
  });
  const raw = (menus: unknown[]) =>
    JSON.stringify({ explanation: "Bu menüler hedefine uygun, dengeli öğünlerden oluşuyor.", menus });

  it("geçerli cevabı besinlere çevirir", () => {
    const plan = parseMealPlanResponse(raw([menu(1), menu(2), menu(3)]), candidates, refs);
    expect(plan.menus).toHaveLength(3);
    expect(plan.menus[0].SNACK.map((f) => f.id)).toEqual(["x6"]);
  });

  it.each([
    ["geçersiz JSON", "{"],
    ["eksik menü", raw([menu(1), menu(2)])],
    ["aday dışı ref", raw([menu(1, { SNACK: ["f99"] }), menu(2), menu(3)])],
    ["menüde tekrar", raw([menu(1, { SNACK: ["f1"] }), menu(2), menu(3)])],
    ["öğün boş", raw([menu(1, { SNACK: [] }), menu(2), menu(3)])],
    ["kahvaltıda 6 besin", raw([menu(1, { BREAKFAST: ["f1", "f2", "f8", "f9", "f10", "f11"] }), menu(2), menu(3)])],
  ])("%s → reddedilir", (_, input) => {
    expect(() => parseMealPlanResponse(input, candidates, refs)).toThrow(AiResponseError);
  });
});
