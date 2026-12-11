import { prisma } from "@/lib/prisma";
import { EXCLUDED_FOODS_LIMITS } from "@/domain/profile/onboarding-schema";
import {
  addExcludedFood,
  foodAlternatives,
  mealPlanCandidates,
  replacementServings,
} from "@/domain/nutrition/meal-plan";

export class MenuItemNotFoundError extends Error {}
export class InvalidFoodAlternativeError extends Error {}

const foodSelect = {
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
} as const;

/**
 * Menüdeki bir besin ve alternatifleri. Besin kullanıcının aktif programında değilse
 * (başkasının kaydı, arşiv) MenuItemNotFoundError atar.
 */
async function loadMenuItem(userId: string, menuItemId: string) {
  const item = await prisma.menuItem.findFirst({
    where: { id: menuItemId, menuDay: { program: { userId, status: "ACTIVE" } } },
    include: {
      food: { select: foodSelect },
      menuDay: { select: { items: { select: { meal: true, foodId: true } } } },
    },
  });
  if (!item) throw new MenuItemNotFoundError();
  return item;
}

async function loadAlternatives(userId: string, menuItemId: string) {
  const item = await loadMenuItem(userId, menuItemId);
  const [profile, foods] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId }, select: { dietPrefs: true, excludedFoods: true, portionStyle: true } }),
    prisma.food.findMany({ select: foodSelect }),
  ]);
  const candidates = mealPlanCandidates(foods, profile.dietPrefs, profile.excludedFoods);
  const takenIds = new Set(item.menuDay.items.filter((i) => i.meal === item.meal).map((i) => i.foodId));
  const previousKcal = item.food.kcal * Number(item.servings);
  const alternatives = foodAlternatives(candidates, item.food, takenIds).map((food) => ({
    food,
    servings: replacementServings(previousKcal, food, profile.portionStyle),
  }));
  return { item, profile, alternatives };
}

export async function getFoodAlternatives(userId: string, menuItemId: string) {
  const { alternatives } = await loadAlternatives(userId, menuItemId);
  return alternatives.map(({ food, servings }) => ({
    id: food.id,
    name: food.nameTr,
    servingUnit: food.servingUnit,
    servings,
    kcal: Math.round(food.kcal * servings),
  }));
}

function excludeData(excludedFoods: readonly string[], foodName: string) {
  const next = addExcludedFood(excludedFoods, foodName, EXCLUDED_FOODS_LIMITS);
  return next.length === excludedFoods.length ? null : next;
}

/**
 * Menüdeki besini seçilen alternatifle değiştirir; kalori yaklaşık korunacak şekilde porsiyon
 * yeniden hesaplanır. Seçim sunucuda tekrar hesaplanan alternatifler arasında değilse reddedilir.
 */
export async function replaceMenuItem(userId: string, menuItemId: string, foodId: string, excludeOld: boolean) {
  const { item, profile, alternatives } = await loadAlternatives(userId, menuItemId);
  const choice = alternatives.find((a) => a.food.id === foodId);
  if (!choice) throw new InvalidFoodAlternativeError();

  const excluded = excludeOld ? excludeData(profile.excludedFoods, item.food.nameTr) : null;
  await prisma.$transaction([
    prisma.menuItem.update({ where: { id: menuItemId }, data: { foodId, servings: choice.servings } }),
    ...(excluded ? [prisma.profile.update({ where: { userId }, data: { excludedFoods: excluded } })] : []),
  ]);
}

/** Menüden besini kaldırır; istenirse yemediği besinler listesine ekler */
export async function removeMenuItem(userId: string, menuItemId: string, exclude: boolean) {
  const item = await loadMenuItem(userId, menuItemId);
  const excluded = exclude
    ? excludeData(
        (await prisma.profile.findUniqueOrThrow({ where: { userId }, select: { excludedFoods: true } })).excludedFoods,
        item.food.nameTr,
      )
    : null;
  await prisma.$transaction([
    prisma.menuItem.delete({ where: { id: menuItemId } }),
    ...(excluded ? [prisma.profile.update({ where: { userId }, data: { excludedFoods: excluded } })] : []),
  ]);
}
