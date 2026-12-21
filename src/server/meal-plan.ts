import { prisma } from "@/lib/prisma";
import type { AiProvider, ChatMessage } from "@/ai/provider";
import { AiResponseError } from "@/ai/workout-plan";
import {
  assignFoodRefs,
  buildMealPlanMessages,
  mealJsonSchema,
  parseMealPlanResponse,
  type DietSummary,
} from "@/ai/meal-plan";
import {
  fitServings,
  mealPlanCandidates,
  menuTotals,
  menuLimitIssue,
  type MenuItem,
  type MenuTargets,
} from "@/domain/nutrition/meal-plan";
import type { DIET_PREFS } from "@/domain/profile/enums";

/** Menü cevabı antrenmandan daha sık sınıra takılıyor (kalori + protein birlikte tutmalı) */
const MAX_ATTEMPTS = 4;

type DietPrefs = readonly (typeof DIET_PREFS)[number][];

/** Menüye girebilecek besinler: tercihlerle çelişenler ve yemediği besinler çıkarılmış */
export async function loadMealCandidates(dietPrefs: DietPrefs, excludedFoods: readonly string[]) {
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
  return mealPlanCandidates(foods, dietPrefs, excludedFoods);
}

export type PlannedMenus = { explanation: string; menus: MenuItem[][] };

/**
 * Örnek menüler: adayları kod filtreler (tercihler, yemediği besinler), besinleri AI seçer,
 * porsiyonları kod hesaplar. Kalori/protein sınırına oturmayan plan kaydedilmez.
 */
export async function planMenus(
  provider: AiProvider,
  profile: Omit<DietSummary, "dietPrefs"> & {
    dietPrefs: DietPrefs;
    excludedFoods: readonly string[];
  },
): Promise<PlannedMenus> {
  const candidates = await loadMealCandidates(profile.dietPrefs, profile.excludedFoods);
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
      const plan = parseMealPlanResponse(
        await provider.completeJson(attemptMessages, { jsonSchema: mealJsonSchema(profile.mealsPerDay) }),
        candidates,
        refs,
        profile.mealsPerDay,
      );
      // Çeşitli porsiyonda hedef tutmazsa porsiyonlar tam sayıyla (en fazla 2) büyür; yarım porsiyon hiç olmaz
      // Son denemede yalnızca güvenlik sınırları (kalori ±%10, protein) aranır; program hiç oluşmamaktansa
      const strict = attempt < MAX_ATTEMPTS;
      const issueOf = (m: ReturnType<typeof fitServings<(typeof candidates)[number]>>) =>
        menuLimitIssue(menuTotals(m), targets, strict);
      const menus = plan.menus.map((meals) => {
        const fitted = fitServings(meals, targets, profile.portionStyle);
        return profile.portionStyle === "VARIED" && issueOf(fitted) ? fitServings(meals, targets, "VARIED_FLEX") : fitted;
      });
      menus.forEach((m, i) => {
        const issue = issueOf(m);
        if (issue) throw new AiResponseError(`menu ${i + 1} cannot reach the targets with realistic portions: ${issue}`);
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
