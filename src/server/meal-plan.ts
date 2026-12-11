import { prisma } from "@/lib/prisma";
import type { AiProvider, ChatMessage } from "@/ai/provider";
import { AiResponseError } from "@/ai/workout-plan";
import {
  assignFoodRefs,
  buildMealPlanMessages,
  parseMealPlanResponse,
  type DietSummary,
} from "@/ai/meal-plan";
import {
  fitServings,
  mealPlanCandidates,
  menuTotals,
  menuWithinLimits,
  type MenuItem,
  type MenuTargets,
} from "@/domain/nutrition/meal-plan";
import type { DIET_PREFS } from "@/domain/profile/enums";

/** Menü cevabı antrenmandan daha sık sınıra takılıyor (kalori + protein birlikte tutmalı) */
const MAX_ATTEMPTS = 3;

export type PlannedMenus = { explanation: string; menus: MenuItem[][] };

/**
 * Örnek menüler: adayları kod filtreler (tercihler, yemediği besinler), besinleri AI seçer,
 * porsiyonları kod hesaplar. Kalori/protein sınırına oturmayan plan kaydedilmez.
 */
export async function planMenus(
  provider: AiProvider,
  profile: Omit<DietSummary, "dietPrefs"> & {    dietPrefs: readonly (typeof DIET_PREFS)[number][];
    excludedFoods: readonly string[];
  },
): Promise<PlannedMenus> {
  const foods = await prisma.food.findMany({
    select: {
      id: true,
      key: true,
      nameTr: true,
      searchName: true,
      category: true,
      servingUnit: true,
      tags: true,
      kcal: true,
      proteinG: true,
      carbG: true,
      fatG: true,
    },
    orderBy: { category: "asc" },
  });
  const candidates = mealPlanCandidates(foods, profile.dietPrefs, profile.excludedFoods);
  const refs = assignFoodRefs(candidates);
  // Yemediği besinler AI'a gitmez; adaylardan zaten çıkarıldı
  const messages = buildMealPlanMessages(
    {
      sex: profile.sex,
      age: profile.age,
      goal: profile.goal,
      dietPrefs: profile.dietPrefs,
      targetKcal: profile.targetKcal,
      proteinG: profile.proteinG,
      carbG: profile.carbG,
      fatG: profile.fatG,
      mealsPerDay: profile.mealsPerDay,
      portionStyle: profile.portionStyle,
    },
    candidates,
    refs,
  );
  const targets: MenuTargets = {
    kcal: profile.targetKcal,
    proteinG: profile.proteinG,
    carbG: profile.carbG,
    fatG: profile.fatG,
  };

  let lastError: unknown = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      // Önceki deneme reddedildiyse nedeni AI'a bildirilir; aynı hatayı tekrarlamasın
      const attemptMessages: ChatMessage[] =
        lastError instanceof AiResponseError
          ? [
              ...messages,
              {
                role: "user",
                content: `Your previous answer was rejected: ${lastError.message}. Return a corrected, complete JSON that follows every rule.`,
              },
            ]
          : messages;
      const plan = parseMealPlanResponse(await provider.completeJson(attemptMessages), candidates, refs, profile.mealsPerDay);
      // Çeşitli porsiyonda hedefe 1 porsiyonla ulaşılamayan menüde porsiyonlar gerektiği kadar büyür
      const menus = plan.menus.map((meals) => {
        const fitted = fitServings(meals, targets, profile.portionStyle);
        return profile.portionStyle === "VARIED" && !menuWithinLimits(menuTotals(fitted), targets)
          ? fitServings(meals, targets, "LARGE")
          : fitted;
      });
      menus.forEach((m, i) => {
        const totals = menuTotals(m);
        if (!menuWithinLimits(totals, targets)) {
          throw new AiResponseError(
            `menu ${i + 1} cannot reach the targets with realistic portions: got ${Math.round(totals.kcal)} of ${targets.kcal} kcal and ` +
              `${Math.round(totals.proteinG)} of ${targets.proteinG} g protein; choose ${totals.kcal < targets.kcal ? "more or more calorie-dense" : "fewer or lighter"} foods`,
          );
        }
      });
      return { explanation: plan.explanation, menus };
    } catch (error) {
      if (!(error instanceof AiResponseError)) throw error;
      console.warn(`Menü cevabı geçersiz (deneme ${attempt}):`, error.message);
      lastError = error;
    }
  }
  throw lastError;
}
