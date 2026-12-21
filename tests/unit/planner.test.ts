import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { planWorkoutDays, prescription, type Rng } from "../../src/domain/planner/workout";
import { planMenusByRules } from "../../src/domain/planner/meals";
import { dietExplanation, workoutExplanation } from "../../src/domain/planner/explain";
import { selectCandidates, type CatalogExercise } from "../../src/domain/training/candidates";
import { buildProgramDays } from "../../src/domain/training/week-layout";
import { resolveSplit } from "../../src/domain/training/split";
import { dayStructureIssue, weeklyArmBalanceIssue } from "../../src/domain/training/day-rules";
import { exerciseCountLimits } from "../../src/ai/workout-plan";
import {
  mealCombinationIssue,
  mealPlanCandidates,
  MENU_COUNT,
  menuLimitIssue,
  menuTotals,
  type PlanFood,
} from "../../src/domain/nutrition/meal-plan";
import { foldForSearch } from "../../src/domain/nutrition/meal-log";
import { calculateNutritionPlan } from "../../src/domain/nutrition/calculate";
import type { FoodSeed } from "../../src/domain/nutrition/foods";

const seed = <T>(name: string): T =>
  JSON.parse(readFileSync(join(process.cwd(), "prisma", "seed-data", name), "utf-8")) as T;

type RawExercise = CatalogExercise & { name: string; category: string };
const catalog: CatalogExercise[] = [...seed<RawExercise[]>("exercises.json"), ...seed<RawExercise[]>("exercises-extra.json")]
  .filter((e) => e.category === "strength")
  .map((e) => ({ id: e.id, nameEn: e.name, level: e.level, mechanic: e.mechanic, equipment: e.equipment, primaryMuscles: e.primaryMuscles }));

const foods: PlanFood[] = seed<FoodSeed[]>("foods.json").map((f) => ({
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

/** Sabit tohumlu rastgele kaynak: testler her çalıştırmada aynı sonucu verir */
function seeded(n: number): Rng {
  let a = n;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GOALS = ["LOSE", "MAINTAIN", "MUSCLE", "GAIN"] as const;
const ENVS = ["GYM", "HOME", "BODYWEIGHT"] as const;
const EXPERIENCES = ["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const;
const SPLITS = ["AUTO", "FULL_BODY", "UPPER_LOWER", "PPL", "BRO_SPLIT"] as const;

describe("kurallı antrenman planlayıcısı", () => {
  it("her kombinasyonda gün yapısı kurallarına uyan, tekrarsız plan üretir", () => {
    let combos = 0;
    for (const env of ENVS)
      for (const experience of EXPERIENCES)
        for (const splitType of SPLITS)
          for (const daysPerWeek of [2, 3, 4, 5, 6])
            for (const limitations of [[], ["GENTLE"], ["KNEE", "BACK"]] as const) {
              const { split } = resolveSplit(splitType, daysPerWeek, experience);
              const days = buildProgramDays(split, daysPerWeek).map((t, i) => ({
                dayIndex: i + 1,
                key: t.key,
                candidates: selectCandidates(catalog, t, env, experience, new Set(), [...limitations]),
              }));
              const limits = exerciseCountLimits(experience, limitations.includes("GENTLE" as never));
              const plan = planWorkoutDays(days, { goal: "MUSCLE", experience, limitations }, limits, seeded(combos));
              const byId = new Map(catalog.map((e) => [e.id, e]));
              const chosenDays = plan.map((d) => d.exercises.map((e) => byId.get(e.exerciseId)!));
              plan.forEach((d, i) => {
                const ids = d.exercises.map((e) => e.exerciseId);
                expect(new Set(ids).size).toBe(ids.length);
                const day = days[i];
                const available = new Set(day.candidates.flatMap((c) => c.primaryMuscles));
                // Ekipmansız ortamda aday sayısı azsa alt sınır tutmayabilir; yapı kuralları yine de geçerli
                if (day.candidates.length >= limits.min) expect(ids.length).toBeGreaterThanOrEqual(limits.min);
                expect(ids.length).toBeLessThanOrEqual(limits.max);
                expect(dayStructureIssue(day.key, chosenDays[i], available, limits.min), `${env} ${experience} ${split} ${daysPerWeek} ${day.key}`).toBeNull();
              });
              // Ortamda pazu hareketi hiç yoksa (ör. ekipmansız) denge kurulamaz; diğer durumlarda dengeli olmalı
              const weekMuscles = new Set(days.flatMap((d) => d.candidates.flatMap((c) => c.primaryMuscles)));
              if (weekMuscles.has("biceps") && weekMuscles.has("triceps")) {
                expect(weeklyArmBalanceIssue(chosenDays), `${env} ${experience} ${split} ${daysPerWeek}`).toBeNull();
              }
              combos++;
            }
    expect(combos).toBeGreaterThan(100);
  }, 60_000);

  it("hedefe göre set ve tekrar verir", () => {
    const compound = { mechanic: "compound", primaryMuscles: ["chest"] };
    expect(prescription(compound, { goal: "MUSCLE", experience: "ADVANCED", limitations: [] })).toMatchObject({ sets: 4, repsMin: 6 });
    expect(prescription(compound, { goal: "LOSE", experience: "BEGINNER", limitations: [] })).toMatchObject({ sets: 3, repsMin: 8 });
    expect(prescription(compound, { goal: "MUSCLE", experience: "ADVANCED", limitations: ["KNEE"] }).repsMin).toBeGreaterThanOrEqual(8);
    expect(prescription(compound, { goal: "GAIN", experience: "BEGINNER", limitations: ["GENTLE"] }).repsMin).toBe(10);
  });
});

describe("kurallı menü planlayıcısı", () => {
  const profiles = GOALS.flatMap((goal) =>
    (["MALE", "FEMALE"] as const).flatMap((sex) =>
      [55, 80, 105].map((weightKg) => ({ goal, sex, weightKg })),
    ),
  );

  it("her hedefte kalori ve protein sınırına uyan, birlikte yenebilir öğünlerden menüler kurar", () => {
    let strict = 0;
    let total = 0;
    profiles.forEach((p, n) => {
      for (const [mealsPerDay, portionStyle, prefs] of [
        [4, "VARIED", []],
        [5, "LARGE", []],
        [6, "VARIED", ["VEGETARIAN"]],
        [4, "LARGE", ["LACTOSE_FREE", "GLUTEN_FREE"]],
      ] as const) {
        const nutrition = calculateNutritionPlan(
          { sex: p.sex, age: 30, heightCm: 175, weightKg: p.weightKg, activityLevel: "MODERATE", goal: p.goal, pace: "MEDIUM" },
          0,
        );
        const candidates = mealPlanCandidates(foods, [...prefs], []);
        const targets = { kcal: nutrition.targetKcal, proteinG: nutrition.proteinG, carbG: nutrition.carbG, fatG: nutrition.fatG };
        const menus = planMenusByRules(
          candidates,
          { goal: p.goal, targetKcal: targets.kcal, proteinG: targets.proteinG, carbG: targets.carbG, fatG: targets.fatG, mealsPerDay, portionStyle },
          seeded(n * 10 + mealsPerDay),
        );
        expect(menus).toHaveLength(MENU_COUNT);
        // Et yemeyen ve proteini kalorinin %30'undan fazla olan hedefe takviyesiz ulaşılamayabilir;
        // o durumda da menü üretilir, yalnızca sınır şartı aranmaz
        const extreme = prefs.includes("VEGETARIAN" as never) && (targets.proteinG * 4) / targets.kcal > 0.3;
        for (const menu of menus) {
          const issue = menuLimitIssue(menuTotals(menu), targets, false);
          if (!extreme) expect(issue, `${p.goal} ${p.sex} ${p.weightKg}kg ${mealsPerDay} ${portionStyle} ${prefs.join(",")}`).toBeNull();
          if (!menuLimitIssue(menuTotals(menu), targets, true)) strict++;
          total++;
          const bySlot = Map.groupBy(menu, (i) => i.slot);
          for (const [slot, items] of bySlot) expect(mealCombinationIssue(slot, items.map((i) => i.food))).toBeNull();
          const ids = menu.map((i) => i.food.id);
          expect(new Set(ids).size).toBe(ids.length);
        }
      }
    });
    // Menülerin büyük çoğunluğu sıkı sınırlara da (kalori ±%5, karbonhidrat, yağ) uymalı
    expect(strict / total).toBeGreaterThan(0.85);
  }, 120_000);

  it("menüler birbirinden farklıdır", () => {
    const candidates = mealPlanCandidates(foods, [], []);
    const menus = planMenusByRules(
      candidates,
      { goal: "MUSCLE", targetKcal: 2600, proteinG: 150, carbG: 300, fatG: 80, mealsPerDay: 5, portionStyle: "VARIED" },
      seeded(7),
    );
    const sets = menus.map((m) => new Set(m.map((i) => i.food.id)));
    const overlap = [...sets[0]].filter((id) => sets[1].has(id)).length;
    expect(overlap / sets[0].size).toBeLessThan(0.5);
  });
});

describe("açıklamalar", () => {
  it("sayı içermeyen, paragraflı Türkçe metin üretir", () => {
    const text = workoutExplanation({
      goal: "MUSCLE",
      experience: "BEGINNER",
      trainingEnv: "GYM",
      daysPerWeek: 4,
      split: "PPL",
      limitations: ["KNEE"],
      dayKeys: ["push", "pull", "legs", "push", "pull", "legs"],
    });
    expect(text.split("\n\n")).toHaveLength(3);
    expect(text).toContain("Push / Pull / Legs");
    expect(text).toContain("Diz hassasiyetin");
    const fullBody = workoutExplanation({
      goal: "LOSE", experience: "BEGINNER", trainingEnv: "HOME", daysPerWeek: 2, split: "FULL_BODY", limitations: [],
      dayKeys: ["full_body_a", "full_body_b"],
    });
    expect(fullBody).not.toMatch(/full_body/);
    expect(dietExplanation({ goal: "LOSE", dietPrefs: ["VEGAN"], mealsPerDay: 5 })).toContain("vegan");
  });
});

describe("besin grupları", () => {
  it("menü kalemlerini genel gruplara ayırır", async () => {
    const { foodGroup } = await import("../../src/domain/nutrition/food-groups");
    const byKey = new Map(foods.map((f) => [f.key, f]));
    expect(foodGroup(byKey.get("mantar-corbasi")!)).toBe("SOUP");
    expect(foodGroup(byKey.get("mercimek-corbasi")!)).toBe("SOUP");
    expect(foodGroup(byKey.get("elma")!)).toBe("FRUIT");
    expect(foodGroup(byKey.get("domates")!)).toBe("OLIVE_VEG");
    expect(foodGroup(byKey.get("izgara-tavuk-gogsu")!)).toBe("MAIN");
    expect(foodGroup(byKey.get("haslanmis-patates")!)).toBe("GRAIN");
    expect(foodGroup(byKey.get("haslanmis-yumurta")!)).toBe("EGG");
  });

  it("alternatifler aynı gruptan, öğündekiler hariç ve kaloriye yakın sıralı gelir", async () => {
    const { groupAlternatives, foodGroup } = await import("../../src/domain/nutrition/food-groups");
    const soup = foods.find((f) => f.key === "mantar-corbasi")!;
    const taken = new Set(["mercimek-corbasi"]);
    const alts = groupAlternatives(foods, soup, taken);
    expect(alts.length).toBeGreaterThan(3);
    expect(alts.every((a) => foodGroup(a) === "SOUP" && !taken.has(a.id) && a.id !== soup.id)).toBe(true);
    const diffs = alts.map((a) => Math.abs(a.kcal - soup.kcal));
    expect(diffs).toEqual(diffs.toSorted((a, b) => a - b));
  });

  it("kahvaltıda çorba, ana yemek ya da ayran olmaz", () => {
    const candidates = mealPlanCandidates(foods, [], []);
    for (let n = 0; n < 10; n++) {
      const menus = planMenusByRules(
        candidates,
        { goal: "MAINTAIN", targetKcal: 2300, proteinG: 120, carbG: 280, fatG: 75, mealsPerDay: 5, portionStyle: "VARIED" },
        seeded(100 + n),
      );
      for (const item of menus.flat().filter((i) => i.slot === "BREAKFAST")) {
        expect(["SOUP", "MEAT", "FISH", "LEGUME", "GRAIN"]).not.toContain(item.food.category);
        expect(item.food.key).not.toBe("ayran");
      }
    }
  });
});
