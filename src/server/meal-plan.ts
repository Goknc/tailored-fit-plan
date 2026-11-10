import { prisma } from "@/lib/prisma";
import type { AiProvider } from "@/ai/provider";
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
      const plan = parseMealPlanResponse(await provider.completeJson(messages), candidates, refs, profile.mealsPerDay);
      const menus = plan.menus.map((meals) => fitServings(meals, targets));
      menus.forEach((m, i) => {
        const totals = menuTotals(m);
        if (!menuWithinLimits(totals, targets)) {
          throw new AiResponseError(
            `${i + 1}. menü sınıra oturmadı: ${Math.round(totals.kcal)}/${targets.kcal} kcal, ` +
              `${Math.round(totals.proteinG)}/${targets.proteinG} g protein`,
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
