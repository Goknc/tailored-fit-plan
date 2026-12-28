import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { planWorkoutDays, prescription, type Rng } from "../../src/domain/planner/workout";
import { planMenusByRules } from "../../src/domain/planner/meals";
import { dietExplanation, kcalNote, proteinNote, workoutExplanation } from "../../src/domain/planner/explain";
import { MAX_PER_MUSCLE_RULES, selectCandidates, type CatalogExercise } from "../../src/domain/training/candidates";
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
  slotToMeal,
  type MealSlot,
  type PlanFood,
} from "../../src/domain/nutrition/meal-plan";
import {
  courseKeys, foodGroup, goesTogether, GROUP_FOODS, groupAlternatives, optionIndex, type Course,
} from "../../src/domain/nutrition/food-groups";
import { foldForSearch } from "../../src/domain/nutrition/meal-log";
import { calculateMacros, calculateNutritionPlan } from "../../src/domain/nutrition/calculate";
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

const mealOf = (slot: MealSlot) => slotToMeal(slot).meal;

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
              const { split } = resolveSplit(splitType, daysPerWeek, experience, env);
              const days = buildProgramDays(split, daysPerWeek).map((t, i) => ({
                dayIndex: i + 1,
                key: t.key,
                candidates: selectCandidates(catalog, t, env, experience, new Set(), [...limitations], MAX_PER_MUSCLE_RULES),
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

describe("antrenman seçiminin uygunluğu", () => {
  const plan = (env: (typeof ENVS)[number], experience: (typeof EXPERIENCES)[number], daysPerWeek: number, n: number) => {
    const { split } = resolveSplit("AUTO", daysPerWeek, experience, env);
    const days = buildProgramDays(split, daysPerWeek).map((t, i) => ({
      dayIndex: i + 1,
      key: t.key,
      candidates: selectCandidates(catalog, t, env, experience, new Set(), [], MAX_PER_MUSCLE_RULES),
    }));
    const byId = new Map(catalog.map((e) => [e.id, e]));
    return planWorkoutDays(days, { goal: "MUSCLE", experience, limitations: [] }, exerciseCountLimits(experience, false), seeded(n))
      .flatMap((d) => d.exercises.map((e) => ({ ...e, exercise: byId.get(e.exerciseId)! })));
  };

  it("süreli hareket önermez, yeni başlayana barfiks vermez", () => {
    for (let n = 0; n < 20; n++) {
      const names = plan("GYM", "BEGINNER", 3, n).map((e) => e.exercise.nameEn);
      expect(names.filter((x) => /^plank$|wall sit|^pullups$|^chin-up$/i.test(x))).toEqual([]);
    }
  });

  it("otomatik bölümde her ortamda ana kasların hepsi çalışır, gün başına en az 4 hareket olur", () => {
    const main = ["chest", "lats", "middle back", "shoulders", "quadriceps", "hamstrings", "triceps", "abdominals"];
    for (const env of ENVS)
      for (const experience of EXPERIENCES)
        for (const days of [2, 3, 4, 5, 6]) {
          const { split } = resolveSplit("AUTO", days, experience, env);
          const exercises = plan(env, experience, days, days);
          const muscles = new Set(exercises.flatMap((e) => e.exercise.primaryMuscles));
          const label = `${env} ${experience} ${days} gün`;
          // Evde kanat, dambılla kürek çekişinde (orta sırt) çalışır.
          // Yeni başlayanın kısa alt gününde karın yer bulamaz; ekipmansızda pazu izole çalışılamaz
          const wanted = main.filter((m) => (m !== "abdominals" || !(experience === "BEGINNER" && split === "UPPER_LOWER")) && (m !== "lats" || env !== "HOME"));
          expect([...wanted, ...(env === "BODYWEIGHT" ? [] : ["biceps"])].filter((m) => !muscles.has(m)), label).toEqual([]);
          expect(exercises.length / buildProgramDays(split, days).length, label).toBeGreaterThanOrEqual(4);
          if (experience === "BEGINNER") expect(exercises.filter((e) => e.exercise.level !== "beginner").map((e) => e.exercise.nameEn), label).toEqual([]);
        }
  });

  it("çekiş gününde omuz presi olmaz, ekipmansızda bara asılma ve dambıl olmaz", () => {
    const { split } = resolveSplit("PPL", 6, "ADVANCED", "GYM");
    const byId = new Map(catalog.map((e) => [e.id, e]));
    const days = buildProgramDays(split, 6).map((t, i) => ({ dayIndex: i + 1, key: t.key, candidates: selectCandidates(catalog, t, "GYM", "ADVANCED", new Set(), [], MAX_PER_MUSCLE_RULES) }));
    for (let n = 0; n < 20; n++) {
      const pull = planWorkoutDays(days, { goal: "MUSCLE", experience: "ADVANCED", limitations: [] }, exerciseCountLimits("ADVANCED"), seeded(n))
        .filter((d) => days[d.dayIndex - 1].key === "pull")
        .flatMap((d) => d.exercises.map((e) => byId.get(e.exerciseId)!.nameEn));
      expect(pull.filter((x) => /shoulder press|military|lateral raise/i.test(x))).toEqual([]);
      expect(plan("BODYWEIGHT", "ADVANCED", 4, n).filter((e) => /hanging|dumbbell|pull-?up/i.test(e.exercise.nameEn))).toEqual([]);
    }
  });

  it("karın hareketi günün sonunda, face pull hafif ve yüksek tekrarlı", () => {
    for (let n = 0; n < 10; n++) {
      const day = plan("GYM", "INTERMEDIATE", 4, n).slice(7, 13);
      const core = day.findIndex((e) => e.exercise.primaryMuscles.includes("abdominals"));
      expect(core).toBe(day.length - 1);
    }
    expect(prescription({ mechanic: "compound", primaryMuscles: ["shoulders"], nameEn: "Face Pull" }, { goal: "MUSCLE", experience: "ADVANCED", limitations: [] }).repsMin).toBe(10);
  });

  it("dört günlük üst/alt programda arka kol ve pazu da çalışır", () => {
    for (let n = 0; n < 10; n++) {
      const muscles = plan("GYM", "INTERMEDIATE", 4, n).flatMap((e) => e.exercise.primaryMuscles);
      expect(muscles).toContain("triceps");
      expect(muscles).toContain("biceps");
    }
  });

  it("ağırlıksız squat ve şınav yüksek tekrarlıdır", () => {
    const squat = { mechanic: "compound", primaryMuscles: ["quadriceps"], nameEn: "Bodyweight Squat", equipment: "body only" };
    expect(prescription(squat, { goal: "MUSCLE", experience: "INTERMEDIATE", limitations: [] })).toMatchObject({ repsMin: 10, repsMax: 20 });
  });
});

describe("kurallı menü planlayıcısı", () => {
  const greens = new Set(courseKeys("GREENS"));
  const profiles = GOALS.flatMap((goal) =>
    (["MALE", "FEMALE"] as const).flatMap((sex) =>
      // Onboarding'de seçilemeyen birleşimler (175 cm'de zayıfken verme, fazla kiloluyken alma) dışarıda
      [55, 65, 75, 80, 105]
        .filter((kg) => (goal === "LOSE" ? kg >= 57 : goal === "GAIN" ? kg < 76 : kg !== 65))
        .map((weightKg) => ({ goal, sex, weightKg })),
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
          { sex: p.sex, age: 30, heightCm: 175, weightKg: p.weightKg, activityLevel: "MODERATE", daysPerWeek: 4, goal: p.goal, pace: "MEDIUM" },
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
        // Et yemeyen ve proteini kalorinin %27'sinden fazla olan hedefe takviyesiz ulaşılamayabilir;
        // o durumda da menü üretilir, yalnızca sınır şartı aranmaz
        const extreme = prefs.includes("VEGETARIAN" as never) && (targets.proteinG * 4) / targets.kcal > 0.27;
        for (const menu of menus) {
          const issue = menuLimitIssue(menuTotals(menu), targets, false);
          if (!extreme) expect(issue, `${p.goal} ${p.sex} ${p.weightKg}kg ${mealsPerDay} ${portionStyle} ${prefs.join(",")}`).toBeNull();
          if (!menuLimitIssue(menuTotals(menu), targets, true)) strict++;
          total++;
          const bySlot = Map.groupBy(menu, (i) => i.slot);
          for (const [slot, items] of bySlot) expect(mealCombinationIssue(slot, items.map((i) => i.food))).toBeNull();
          // Söğüş (domates, salatalık) iki ayrı öğünde olabilir; diğer besinler günde bir kez
          const ids = menu.map((i) => (greens.has(i.food.key) ? `${i.slot}:${i.food.id}` : i.food.id));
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
  const byKey = new Map(foods.map((f) => [f.key, f]));
  const food = (key: string) => byKey.get(key)!;

  it("gruplardaki her anahtar besin listesinde vardır", () => {
    for (const course of Object.keys(GROUP_FOODS) as Course[])
      for (const key of courseKeys(course)) expect(byKey.has(key), `${course}: ${key}`).toBe(true);
  });

  it("menü kalemlerini genel gruplara ayırır", () => {
    expect(foodGroup(food("mantar-corbasi"), "LUNCH")).toBe("SOUP");
    expect(foodGroup(food("elma"), "SNACK")).toBe("FRUIT");
    expect(foodGroup(food("domates"), "BREAKFAST")).toBe("GREENS");
    expect(foodGroup(food("izgara-tavuk-gogsu"), "LUNCH")).toBe("MAIN");
    expect(foodGroup(food("izgara-levrek"), "DINNER")).toBe("MAIN");
    expect(foodGroup(food("haslanmis-patates"), "DINNER")).toBe("GRAIN");
    expect(foodGroup(food("yogurt-tam-yagli"), "LUNCH")).toBe("SIDE_DAIRY");
    expect(foodGroup(food("yogurt-tam-yagli"), "SNACK")).toBe("YOGURT");
  });

  it("alternatifler aynı gruptan gelir, öğündekilerle uyuşmayanlar çıkar", () => {
    const soups = groupAlternatives(foods, food("tarhana-corbasi"), "LUNCH", [food("kuru-fasulye")]).map((f) => f.key);
    expect(soups.length).toBeGreaterThan(5);
    expect(soups).not.toContain("tarhana-corbasi");
    expect(soups).not.toContain("mercimek-corbasi");
    const mains = groupAlternatives(foods, food("izgara-kofte"), "DINNER", [food("cacik")]).map((f) => f.key);
    expect(mains).toContain("tavuk-sote");
    expect(mains).not.toContain("izgara-levrek");
  });

  it("seçili besin listede yerini korur", () => {
    const alternatives = groupAlternatives(foods, food("tarhana-corbasi"), "LUNCH", []);
    expect(optionIndex(food("tarhana-corbasi"), "LUNCH", alternatives)).toBe(2);
    expect(optionIndex(food("simit"), "BREAKFAST", [])).toBe(0);
  });
});

describe("menüler standart diyet listesi kalıbındadır", () => {
  const base = { goal: "MUSCLE", targetKcal: 2200, proteinG: 150, carbG: 230, fatG: 65, portionStyle: "VARIED" as const };

  it("kahvaltı, ana öğün ve ara öğünde yalnızca o öğünün besinleri vardır; gün içinde tekrar olmaz", () => {
    const candidates = mealPlanCandidates(foods, [], []);
    for (let n = 0; n < 30; n++) {
      for (const menu of planMenusByRules(candidates, { ...base, mealsPerDay: 4 + (n % 3) }, seeded(500 + n))) {
        const groups = (slot: string) => menu.filter((i) => i.slot.startsWith(slot)).map((i) => foodGroup(i.food, mealOf(i.slot)));
        for (const g of groups("BREAKFAST"))
          expect(["EGG", "CHEESE", "OLIVE", "GREENS", "BREAD", "SPREAD", "MILK", "OATS", "SANDWICH", "FRUIT", "NUTS"]).toContain(g);
        // Kuruyemiş ve meyve kahvaltıda yalnızca yulafla gelir
        if (groups("BREAKFAST").includes("NUTS") || groups("BREAKFAST").includes("FRUIT")) expect(groups("BREAKFAST")).toContain("OATS");
        for (const g of groups("SNACK")) expect(["FRUIT", "NUTS", "YOGURT", "MILK", "DRIED_FRUIT", "SANDWICH"]).toContain(g);
        for (const g of [...groups("LUNCH"), ...groups("DINNER"), ...groups("SNACK")]) expect(g).not.toBe("EGG");
        for (const slot of ["LUNCH", "DINNER"]) {
          const meal = menu.filter((i) => i.slot === slot).map((i) => i.food);
          expect(groups(slot)).not.toContain("FRUIT");
          expect(new Set(groups(slot)).size).toBe(meal.length);
          expect(goesTogether(meal)).toBe(true);
        }
        // "1 adet zeytin" gibi anlamsız miktarlar olmaz
        for (const i of menu.filter((x) => x.food.key.endsWith("zeytin"))) expect(i.servings).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it("poşe yumurta ve çökelek gibi seyrek besinler menülere nadiren kendiliğinden girer", () => {
    const candidates = mealPlanCandidates(foods, ["VEGETARIAN"], []);
    const menus = [1, 2, 3, 4, 5, 6].flatMap((n) => planMenusByRules(candidates, { ...base, mealsPerDay: 4 }, seeded(900 + n)));
    const rare = menus.filter((m) => m.some((i) => i.food.key === "poset-yumurta" || i.food.key === "cokelek"));
    expect(rare.length / menus.length).toBeLessThan(0.25);
  });

  it("menülerin yağı hedefe yakındır, bunun için aynı ana yemek her gün tekrarlanmaz", () => {
    const candidates = mealPlanCandidates(foods, [], []);
    // 1587 kcal: porsiyonlar tam sayı olduğundan yağın en zor tuttuğu düşük kalorili örnek
    const low = { ...base, goal: "LOSE", targetKcal: 1587, proteinG: 135, carbG: 162, fatG: 44 };
    for (const target of [base, low]) {
      const programs = [1, 2, 3, 4, 5].map((n) => planMenusByRules(candidates, { ...target, mealsPerDay: 4 }, seeded(700 + n)));
      const fat = programs.flat().map((m) => menuTotals(m).fatG / target.fatG);
      expect(fat.reduce((a, b) => a + b, 0) / fat.length).toBeLessThan(1.22);
      for (const program of programs) {
        const mains = program.flat().filter((i) => ["MEAT", "FISH", "LEGUME"].includes(i.food.category)).map((i) => i.food.key);
        expect(new Set(mains).size).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it("dört menüde balık ve baklagil de yer alır", () => {
    const menus = planMenusByRules(mealPlanCandidates(foods, [], []), { ...base, mealsPerDay: 4 }, seeded(3));
    const categories = menus.flat().map((i) => i.food.category);
    expect(categories).toContain("FISH");
    expect(categories).toContain("LEGUME");
  });

  it("vegan menüler yüksek protein hedefinde de hedefin en az %80'ini tutturur", () => {
    for (const [targetKcal, proteinG, carbG, fatG] of [[1800, 110, 215, 55], [2200, 140, 260, 65], [2600, 170, 315, 72]]) {
      for (const seed of [1, 2, 3]) {
        const menus = planMenusByRules(mealPlanCandidates(foods, ["VEGAN"], []), { ...base, targetKcal, proteinG, carbG, fatG, mealsPerDay: 5 }, seeded(seed));
        for (const menu of menus) {
          expect(menuTotals(menu).proteinG).toBeGreaterThanOrEqual(proteinG * 0.8);
          expect(menu.some((i) => i.food.tags.some((t) => ["MEAT", "FISH", "DAIRY", "EGG", "HONEY"].includes(t)))).toBe(false);
        }
      }
    }
  }, 60_000);

  it("soya yemekleri et ya da yumurta yiyenlere kendiliğinden önerilmez", () => {
    for (const prefs of [[], ["VEGETARIAN"]] as const) {
      const menus = planMenusByRules(mealPlanCandidates(foods, [...prefs], []), { ...base, mealsPerDay: 5 }, seeded(4));
      expect(menus.flat().some((i) => /tofu|soya/.test(i.food.key))).toBe(false);
    }
  });

  it("protein hedefin belirgin altındaysa not düşülür", () => {
    expect(proteinNote([100, 100], 105, ["VEGAN"])).toBeNull();
    expect(proteinNote([110, 114], 140, ["VEGAN"])).toContain("tofu");
    expect(proteinNote([110, 114], 140, ["VEGAN"])).toContain("ortalama 112 g protein veriyor, hedefin ise 140 g");
    expect(proteinNote([110, 114], 140, ["VEGETARIAN"])).not.toContain("tofu");
  });

  it("düşük karbonhidratta menüler kaloride eksik kalmaz, porsiyonlar gerçekçidir", () => {
    for (const [prefs, minShare] of [[["LOW_CARB"], 0.9], [["VEGETARIAN", "LOW_CARB"], 0.85], [["VEGAN", "LOW_CARB"], 0.75]] as const)
      for (const portionStyle of ["VARIED", "LARGE"] as const) {
        const target = { ...base, ...calculateMacros(2400, 75, "MAINTAIN", true), targetKcal: 2400, mealsPerDay: 5, portionStyle };
        const menus = planMenusByRules(mealPlanCandidates(foods, [...prefs], []), target, seeded(7));
        for (const menu of menus) {
          expect(menuTotals(menu).kcal / 2400, `${prefs} ${portionStyle}`).toBeGreaterThanOrEqual(minShare);
          expect(menu.filter((i) => i.food.servingUnit === "GLASS").every((i) => i.servings <= 2)).toBe(true);
        }
      }
  }, 60_000);

  it("menüler kalori hedefine yetişmiyorsa gerçek rakamlarla not düşülür", () => {
    expect(kcalNote([1960, 1950], 2000)).toBeNull();
    expect(kcalNote([1700, 1800], 2000)).toContain("ortalama 1750 kcal veriyor, hedefin ise 2000 kcal");
  });

  it("açıklama kısıtla çelişmez: diz hassasiyetinde squat günü yazmaz", () => {
    const p = { goal: "MUSCLE", experience: "BEGINNER", trainingEnv: "BODYWEIGHT", daysPerWeek: 2, split: "FULL_BODY", limitations: ["KNEE"], dayKeys: ["full_body_a", "full_body_b"] };
    expect(workoutExplanation(p)).not.toMatch(/squat/i);
    expect(workoutExplanation(p)).toContain("arka bacak, kalça ve baldıra odaklanıyor");
    expect(workoutExplanation({ ...p, trainingEnv: "GYM", limitations: [] })).toMatch(/squat/i);
  });

  it("dar beslenme tercihlerinde de menü kurulur", () => {
    for (const prefs of [["VEGAN"], ["VEGAN", "GLUTEN_FREE"], ["LOW_CARB"], ["LOW_FODMAP"], ["VEGETARIAN", "LOW_CARB"], ["VEGAN", "LOW_FODMAP"], ["PESCATARIAN"], ["LACTOSE_FREE"]] as const)
      for (const mealsPerDay of [4, 6]) {
        const menus = planMenusByRules(mealPlanCandidates(foods, [...prefs], []), { ...base, mealsPerDay }, seeded(11));
        expect(menus, prefs.join(",")).toHaveLength(MENU_COUNT);
      }
  }, 60_000);
});
