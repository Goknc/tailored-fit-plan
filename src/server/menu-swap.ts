import { prisma } from "@/lib/prisma";
import { EXCLUDED_FOODS_LIMITS } from "@/domain/profile/onboarding-schema";
import { addExcludedFood, mealPlanCandidates, replacementServings, type FitStyle } from "@/domain/nutrition/meal-plan";
import { groupAlternatives } from "@/domain/nutrition/food-groups";
import { isPlannable } from "@/domain/planner/meals";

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

type MenuFood = { id: string; key: string; nameTr: string; category: string; servingUnit: string; kcal: number };

export type FoodAlternative = { id: string; key: string; name: string; category: string; servingUnit: string; servings: number; kcal: number };

/** Kullanıcıya önerilebilecek besinler: tercihleri, yemediği besinler ve plan dışı besinler süzülmüş */
async function userCandidates(userId: string) {
  const [profile, foods] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId }, select: { dietPrefs: true, excludedFoods: true, portionStyle: true } }),
    prisma.food.findMany({ select: foodSelect }),
  ]);
  return { profile, candidates: mealPlanCandidates(foods, profile.dietPrefs, profile.excludedFoods).filter(isPlannable) };
}

/** Bir besinin aynı gruptan alternatifleri; porsiyon kalori yaklaşık korunacak şekilde */
function alternativesFor<T extends MenuFood & { tags: readonly string[]; proteinG: number; carbG: number; fatG: number; searchName: string }>(
  candidates: readonly T[],
  food: MenuFood,
  servings: number,
  takenIds: ReadonlySet<string>,
  style: FitStyle,
) {
  const previousKcal = food.kcal * servings;
  return groupAlternatives(candidates, food, takenIds).map((alt) => ({
    food: alt,
    servings: replacementServings(previousKcal, alt, style),
  }));
}

async function loadAlternatives(userId: string, menuItemId: string) {
  const item = await loadMenuItem(userId, menuItemId);
  const { profile, candidates } = await userCandidates(userId);
  const takenIds = new Set(item.menuDay.items.filter((i) => i.meal === item.meal).map((i) => i.foodId));
  const alternatives = alternativesFor(candidates, item.food, Number(item.servings), takenIds, profile.portionStyle);
  return { item, profile, alternatives };
}

const toDto = ({ food, servings }: { food: MenuFood; servings: number }): FoodAlternative => ({
  id: food.id,
  key: food.key,
  name: food.nameTr,
  category: food.category,
  servingUnit: food.servingUnit,
  servings,
  kcal: Math.round(food.kcal * servings),
});

/**
 * Diyet sayfası için: aktif programdaki her menü kaleminin alternatifleri tek seferde.
 * Aynı öğündeki (menü + öğün + ara öğün sırası) besinler alternatif olarak önerilmez.
 */
export async function getProgramAlternatives(
  userId: string,
  menuDays: readonly { items: readonly { id: string; meal: string; slot: number; servings: unknown; food: MenuFood }[] }[],
): Promise<Map<string, FoodAlternative[]>> {
  const { profile, candidates } = await userCandidates(userId);
  const result = new Map<string, FoodAlternative[]>();
  for (const day of menuDays) {
    for (const item of day.items) {
      const takenIds = new Set(day.items.filter((i) => i.meal === item.meal && i.slot === item.slot).map((i) => i.food.id));
      result.set(item.id, alternativesFor(candidates, item.food, Number(item.servings), takenIds, profile.portionStyle).map(toDto));
    }
  }
  return result;
}

export async function getFoodAlternatives(userId: string, menuItemId: string) {
  const { alternatives } = await loadAlternatives(userId, menuItemId);
  return alternatives.map(toDto);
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
