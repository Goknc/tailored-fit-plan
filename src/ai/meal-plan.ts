import { normalizeExplanation } from "./workout-plan";
import { z } from "zod";
import {
  dayPlan,
  mealCombinationIssue,
  MEAL_SLOTS,
  MENU_COUNT,
  MENU_MIN_PROTEIN_SHARE,
  type MealSlot,
  type PlanFood,
  type PortionStyle,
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
  /** VARIED: her besinden en fazla 1 porsiyon, daha çok çeşit; LARGE: daha az çeşit, büyük porsiyon */
  portionStyle: PortionStyle;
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
    "You are a dietitian planning sample daily menus from everyday foods (Turkish home cooking and common international dishes).",
    "Choose foods ONLY from the candidate list. Portion sizes are calculated later by code; you only choose foods.",
    "Rules:",
    "- Respond with a single JSON object and nothing else.",
    `- Create exactly ${MENU_COUNT} different daily menus (menuIndex 1..${MENU_COUNT}). Vary the foods between menus.`,
    `- Each menu has exactly these meals in this order of the day: ${slots.map((s) => s.slot).join(", ")}. ${limits}.`,
    "- SNACK_n meals are small snacks between main meals (fruit, nuts, yogurt, ayran, cheese, dried fruit etc.), not main dishes.",
    "- Use refs (e.g. \"f12\"). Never invent refs. No food twice in the same menu.",
    "- Every meal must be ONE coherent meal that people actually eat together, not a pile of unrelated dishes. Lunch/dinner = exactly one main dish (MEAT, FISH or LEGUME category) plus sides that go with it: e.g. grilled chicken + rice + salad; fish + grilled vegetables + salad; köfte + bulgur + cacık; kuru fasulye + pilav + yogurt; pasta dish + salad. At most one soup and at most one rice/pasta (GRAIN) dish per meal; do not combine bread with rice or pasta unless the calorie target needs it.",
    "- Breakfast = breakfast foods only (eggs, cheese, olives, bread, oats, yogurt, fruit...). Do not combine several sweet spreads (honey, jam, tahini, molasses) in one breakfast.",
    "- Snacks = one simple pairing that fits together (fruit + nuts, yogurt + fruit, milk/kefir + banana, bread + peanut butter). Never a random pair like dried fruit with ayran.",
    "- Prefer simple foods that are quick to prepare at home on a normal day; use as few foods per meal as the calorie target allows (typically 3-4 in a main meal).",
    "- Match the goal (user.goal): LOSE and MUSCLE = lean, protein-dense, minimally processed foods; GAIN (weight gain for a thin person) = calorie-dense but healthy foods (nuts, dried fruit, whole milk, olive oil dishes, pilaf, bread) alongside protein; avoid fried and sugary items for every goal.",
    "- Keep each menu's macros near user.carbG and user.fatG: carbs at least 70% of the target, fat at most 135% of it. Every main meal needs a carb source (bread, rice, bulgur, pasta, potato, oats or fruit); do not build a menu mostly from cheese, nuts and fatty dishes.",
    `- Every menu must reach at least ${Math.round(profile.proteinG * MENU_MIN_PROTEIN_SHARE)} g protein (target ${profile.proteinG} g): include enough protein-dense foods (high protein per kcal: meat, chicken, fish, eggs, yogurt, cheese, legumes).`,
    ...(profile.portionStyle === "VARIED"
      ? [
          "- user.portionStyle is VARIED: every food is served as exactly 1 portion, never half (bread slices, eggs and spoon-measured foods may go up to 2). Portions cannot be shrunk, so do not overshoot: if a meal would be too heavy, pick lighter foods or fewer of them. Reach each meal's kcal with MORE DIFFERENT foods, not bigger portions: e.g. 1 tomato + cucumber instead of 2 tomatoes, banana + apple instead of 2 bananas, chicken + pilaf + salad + yogurt. Main meals typically 4-5 foods, snacks usually 2 foods that go together.",
          "- For high calorie targets add calorie-dense foods (nuts, cheese, olive oil dishes, pilaf, bread) as extra items. For low targets choose lighter foods.",
        ]
      : [
          "- user.portionStyle is LARGE: the user prefers fewer foods with bigger portions. Portions are capped: a bowl or plate (soup, main dish) at most 1.5, a big portion at most 1.5, small items (egg, olive, bread slice) a few pieces.",
          "- Each meal's kcal must be reachable with such portions: for high calorie targets add calorie-dense foods (nuts, bread, cheese, olive oil dishes, pilaf). For low targets choose lighter foods.",
        ]),
    "- Do not make exaggerated or absolute claims. Keep a modest, realistic tone.",
    `- "explanation": a clear, friendly explanation in Turkish without semicolons, 2-3 short paragraphs separated by a blank line ("\\n\\n" in JSON), 6-9 sentences in total. Explain how the menus fit the user's goal and diet preferences, why protein sources are spread across meals, what role the snacks play, and how the user can mix the menus or swap a food with a similar one. End with one or two practical tips (e.g. drinking water, preparing meals ahead). Use simple everyday words. Address the user informally ("sen", never "siz"). Do not give medical advice. Do not state calorie or gram numbers.`,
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

/** Claude'a verilen cevap şeması (structured outputs): öğün anahtarları öğün sayısına göre */
export function mealJsonSchema(mealsPerDay: number): Record<string, unknown> {
  const slots = dayPlan(mealsPerDay).map((s) => s.slot);
  return {
    type: "object",
    additionalProperties: false,
    required: ["explanation", "menus"],
    properties: {
      explanation: { type: "string" },
      menus: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["menuIndex", "meals"],
          properties: {
            menuIndex: { type: "integer" },
            meals: {
              type: "object",
              additionalProperties: false,
              required: slots,
              properties: Object.fromEntries(slots.map((slot) => [slot, { type: "array", items: { type: "string" } }])),
            },
          },
        },
      },
    },
  };
}

const refList = z.array(z.string());

const responseSchema = z.object({
  explanation: z.string().min(20).max(2500),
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
      const issue = mealCombinationIssue(slot, foods);
      if (issue) throw new AiResponseError(`menu ${menuIndex} ${slot}: ${issue}`);
      meals[slot] = foods;
    }
    return meals;
  });

  return { explanation: normalizeExplanation(parsed.data.explanation), menus };
}
