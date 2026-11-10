import { z } from "zod";
import {
  dayPlan,
  MEAL_SLOTS,
  MENU_COUNT,
  MENU_MIN_PROTEIN_SHARE,
  type MealSlot,
  type PlanFood,
} from "../domain/nutrition/meal-plan";
import { AiResponseError } from "./workout-plan";
import type { ChatMessage } from "./provider";

export type MealPlanCandidate = PlanFood;

export type DietSummary = {
  sex: string;
  age: number;
  goal: string;
  dietPrefs: readonly string[];
  targetKcal: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  /** Günlük öğün sayısı (4–6) */
  mealsPerDay: number;
};

export type ValidatedMealPlan<T extends PlanFood = PlanFood> = {
  explanation: string;
  menus: Partial<Record<MealSlot, T[]>>[];
};

/** Her aday besine kısa bir referans verir: f1, f2, ... */
export function assignFoodRefs(foods: readonly PlanFood[]): Map<string, string> {
  return new Map(foods.map((f, i) => [f.id, `f${i + 1}`]));
}

export function buildMealPlanMessages(
  profile: DietSummary,
  candidates: readonly MealPlanCandidate[],
  refs: Map<string, string>,
): ChatMessage[] {
  const slots = dayPlan(profile.mealsPerDay);
  const limits = slots
    .map((s) => `${s.slot}: ${s.min}-${s.max} foods, about ${Math.round(s.share * profile.targetKcal)} kcal`)
    .join("; ");
  const mealsShape = slots.map((s) => `"${s.slot}": [ref]`).join(", ");

  const system = [
    "You are a dietitian planning sample daily menus from traditional Turkish foods.",
    "Choose foods ONLY from the candidate list. Portion sizes are calculated later by code; you only choose foods.",
    "Rules:",
    "- Respond with a single JSON object and nothing else.",
    `- Create exactly ${MENU_COUNT} different daily menus (menuIndex 1..${MENU_COUNT}). Vary the foods between menus.`,
    `- Each menu has exactly these meals in this order of the day: ${slots.map((s) => s.slot).join(", ")}. ${limits}.`,
    "- SNACK_n meals are small snacks between main meals (fruit, nuts, yogurt, ayran, cheese, dried fruit etc.), not main dishes.",
    "- Use refs (e.g. \"f12\"). Never invent refs. No food twice in the same menu.",
    "- Build realistic Turkish meals: breakfast foods for breakfast, a main dish with a side (e.g. soup, salad, bread, yogurt, rice) for lunch and dinner.",
    `- Every menu must reach at least ${Math.round(profile.proteinG * MENU_MIN_PROTEIN_SHARE)} g protein (target ${profile.proteinG} g): include enough protein-dense foods (high protein per kcal: meat, chicken, fish, eggs, yogurt, cheese, legumes).`,
    "- Portions are realistic and capped: a bowl or plate (soup, main dish) at most 1.5, a big portion (kebab, pide) at most 1.5, small items (egg, olive, bread slice) a few pieces. Ideally close to 1.",
    "- Each meal's kcal must be reachable with such portions: for high calorie targets add more foods (up to the limit) and calorie-dense ones (nuts, bread, cheese, olive oil dishes, pilaf); never rely on large portions. For low targets choose lighter foods.",
    "- Do not make exaggerated or absolute claims. Keep a modest, realistic tone.",
    '- "explanation": 2-4 short, plain sentences in Turkish explaining how these menus fit the user\'s goal and preferences. Address the user informally ("sen", never "siz"). Do not give medical advice. Do not state calorie or gram numbers.',
    `JSON shape: {"explanation": string, "menus": [{"menuIndex": number, "meals": {${mealsShape}}}]}`,
  ].join("\n");

  // ~200 besin: token sınırına takılmamak için kategori başlıkları altında kısa satırlar
  const byCategory = Map.groupBy(candidates, (c) => c.category);
  const user = [
    `user: ${JSON.stringify(profile)}`,
    "candidates per serving, as ref|name|kcal|protein g:",
    ...[...byCategory].flatMap(([category, foods]) => [
      `# ${category}`,
      ...foods.map((c) => `${refs.get(c.id)}|${c.nameTr}|${c.kcal}|${Math.round(c.proteinG)}`),
    ]),
  ].join("\n");

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

const refList = z.array(z.string());

const responseSchema = z.object({
  explanation: z.string().min(20).max(1000),
  menus: z.array(
    z.object({
      menuIndex: z.number().int(),
      meals: z.partialRecord(z.enum(MEAL_SLOTS), refList),
    }),
  ),
});

/**
 * AI cevabını doğrular: geçerli JSON mu, her menü var mı, besinler aday listesinde mi,
 * öğünlerdeki besin sayısı sınırlar içinde mi, bir menüde aynı besin tekrar ediyor mu?
 */
export function parseMealPlanResponse<T extends PlanFood>(
  raw: string,
  candidates: readonly T[],
  refs: Map<string, string>,
  mealsPerDay: number,
): ValidatedMealPlan<T> {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new AiResponseError("Cevap geçerli JSON değil");
  }

  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) throw new AiResponseError(parsed.error.message);

  const foodByRef = new Map(candidates.map((c) => [refs.get(c.id), c]));

  const menus = Array.from({ length: MENU_COUNT }, (_, i) => {
    const menuIndex = i + 1;
    const aiMenu = parsed.data.menus.find((m) => m.menuIndex === menuIndex);
    if (!aiMenu) throw new AiResponseError(`${menuIndex}. menü eksik`);

    const seen = new Set<string>();
    const meals: Partial<Record<MealSlot, T[]>> = {};
    for (const { slot, min, max } of dayPlan(mealsPerDay)) {
      const foods = (aiMenu.meals[slot] ?? []).map((ref) => {
        const food = foodByRef.get(ref);
        if (!food) throw new AiResponseError(`${menuIndex}. menüde geçersiz besin: ${ref}`);
        if (seen.has(food.id)) {
          throw new AiResponseError(`${menuIndex}. menüde tekrar eden besin: ${ref}`);
        }
        seen.add(food.id);
        return food;
      });
      if (foods.length < min || foods.length > max) {
        throw new AiResponseError(
          `${menuIndex}. menü ${slot}: ${foods.length} besin var, ${min}-${max} olmalı`,
        );
      }
      meals[slot] = foods;
    }
    return meals;
  });

  return { explanation: parsed.data.explanation.trim(), menus };
}
