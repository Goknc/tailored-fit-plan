import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  dietConflicts,
  foodSeedSchema,
  macrosMatchKcal,
  nutritionFor,
} from "../../src/domain/nutrition/foods";

const raw = JSON.parse(
  readFileSync(join(__dirname, "../../prisma/seed-data/foods.json"), "utf-8"),
) as unknown[];

// Veri dosyası elle düzenleneceği için yazım hatalarını burada yakalıyoruz
describe("foods.json", () => {
  const foods = foodSeedSchema.array().parse(raw);

  it("her satır şemaya uyar", () => {
    expect(foods.length).toBeGreaterThan(100);
  });

  it("anahtarlar ve isimler tekrarlanmaz", () => {
    const keys = foods.map((f) => f.key);
    const names = foods.map((f) => f.name.toLocaleLowerCase("tr"));
    expect(new Set(keys).size).toBe(keys.length);
    expect(new Set(names).size).toBe(names.length);
  });

  it.each(foods.map((f) => [f.name, f] as const))(
    "%s: kalori makrolarla tutarlı",
    (_, f) => {
      expect(
        macrosMatchKcal({ kcal: f.kcal, proteinG: f.protein, carbG: f.carb, fatG: f.fat }),
      ).toBe(true);
    },
  );

  it("porsiyon gramları makul aralıkta (2–600 g)", () => {
    const outliers = foods.filter((f) => f.grams < 2 || f.grams > 600).map((f) => f.name);
    expect(outliers).toEqual([]);
  });

  it("makrolar porsiyon gramını geçmez", () => {
    const impossible = foods.filter((f) => f.protein + f.carb + f.fat > f.grams).map((f) => f.name);
    expect(impossible).toEqual([]);
  });
});

describe("macrosMatchKcal", () => {
  it("tutarlı değerleri kabul eder", () => {
    // 10·4 + 20·4 + 5·9 = 165
    expect(macrosMatchKcal({ kcal: 165, proteinG: 10, carbG: 20, fatG: 5 })).toBe(true);
  });

  it("%10'dan fazla sapan kaloriyi reddeder", () => {
    expect(macrosMatchKcal({ kcal: 200, proteinG: 10, carbG: 20, fatG: 5 })).toBe(false);
  });

  it("düşük kalorili besinde 10 kcal'lik sapmaya izin verir", () => {
    expect(macrosMatchKcal({ kcal: 10, proteinG: 0, carbG: 0.3, fatG: 0 })).toBe(true);
  });
});

describe("dietConflicts", () => {
  const food = (tags: string[], kcal = 100, carbG = 5) =>
    ({ tags, kcal, carbG }) as Parameters<typeof dietConflicts>[0];

  it.each([
    [["MEAT"], ["VEGETARIAN"], ["VEGETARIAN"]],
    [["FISH"], ["VEGETARIAN", "PESCATARIAN"], ["VEGETARIAN"]],
    [["MEAT"], ["PESCATARIAN"], ["PESCATARIAN"]],
    [["DAIRY"], ["VEGETARIAN"], []],
    [["DAIRY"], ["VEGAN", "LACTOSE_FREE"], ["VEGAN", "LACTOSE_FREE"]],
    [["EGG"], ["VEGAN"], ["VEGAN"]],
    [["HONEY"], ["VEGAN", "VEGETARIAN"], ["VEGAN"]],
    [["GLUTEN"], ["GLUTEN_FREE"], ["GLUTEN_FREE"]],
    [["HIGH_FODMAP"], ["LOW_FODMAP"], ["LOW_FODMAP"]],
    [[], ["VEGAN", "GLUTEN_FREE", "LOW_FODMAP"], []],
  ])("%j etiketli besin, %j tercihinde → %j", (tags, prefs, expected) => {
    expect(dietConflicts(food(tags), prefs as never)).toEqual(expected);
  });

  // Sınır değer: karbonhidrat payı tam %30, biraz üstü
  it("düşük karbonhidratta karbonhidrat payı %30'u geçen besin çelişir", () => {
    expect(dietConflicts(food([], 100, 7.5), ["LOW_CARB"])).toEqual([]); // %30
    expect(dietConflicts(food([], 100, 7.6), ["LOW_CARB"])).toEqual(["LOW_CARB"]); // %30.4
  });

  it("kalorisiz besin düşük karbonhidratla çelişmez", () => {
    expect(dietConflicts(food([], 0, 0), ["LOW_CARB"])).toEqual([]);
  });
});

describe("nutritionFor", () => {
  const kuruFasulye = { kcal: 269, proteinG: 12, carbG: 35, fatG: 9, servingGrams: 250 };

  it("porsiyon sayısıyla çarpar (1.5 tabak)", () => {
    expect(nutritionFor(kuruFasulye, { servings: 1.5 })).toEqual({
      kcal: 404,
      proteinG: 18,
      carbG: 52.5,
      fatG: 13.5,
    });
  });

  it("gramı porsiyon gramına oranlar (125 g = yarım tabak)", () => {
    expect(nutritionFor(kuruFasulye, { grams: 125 })).toEqual({
      kcal: 135,
      proteinG: 6,
      carbG: 17.5,
      fatG: 4.5,
    });
  });
});
