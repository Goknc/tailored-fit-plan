import { prisma } from "@/lib/prisma";
import { nutritionFor } from "@/domain/nutrition/foods";
import {
  MEALS,
  rankSearchResults,
  searchTokens,
  sumMacros,
  toStoredAmount,
  type Amount,
} from "@/domain/nutrition/meal-log";
import { toDbDate } from "@/domain/date";

const SEARCH_LIMIT = 20;

const foodSelect = {
  id: true,
  key: true,
  nameTr: true,
  searchName: true,
  category: true,
  servingUnit: true,
  servingGrams: true,
  kcal: true,
  proteinG: true,
  carbG: true,
  fatG: true,
  source: true,
} as const;

export class EntryNotFoundError extends Error {}
export class FoodNotFoundError extends Error {}

export async function searchFoods(query: string) {
  const tokens = searchTokens(query);
  if (tokens.length === 0) return [];
  const foods = await prisma.food.findMany({
    where: { AND: tokens.map((t) => ({ searchName: { contains: t } })) },
    select: foodSelect,
    take: 50,
  });
  return rankSearchResults(foods, query)
    .slice(0, SEARCH_LIMIT)
    .map((f) => ({
      id: f.id,
      key: f.key,
      nameTr: f.nameTr,
      category: f.category,
      servingUnit: f.servingUnit,
      kcal: f.kcal,
      source: f.source,
    }));
}

export type FoodSearchResult = Awaited<ReturnType<typeof searchFoods>>[number];

/** Bir günün kayıtları öğünlere göre, değerler besinden o an hesaplanır */
export async function getDayLog(userId: string, date: string) {
  const entries = await prisma.mealEntry.findMany({
    where: { userId, date: toDbDate(date) },
    orderBy: { createdAt: "asc" },
    include: { food: { select: foodSelect } },
  });

  const withNutrition = entries.map((e) => ({
    id: e.id,
    meal: e.meal,
    servings: e.servings,
    grams: e.grams,
    food: {
      key: e.food.key,
      name: e.food.nameTr,
      category: e.food.category,
      servingUnit: e.food.servingUnit,
      servingGrams: e.food.servingGrams,
      estimated: e.food.source === "ESTIMATE",
    },
    nutrition: nutritionFor(e.food, { servings: e.servings }),
  }));

  const meals = MEALS.map((meal) => {
    const items = withNutrition.filter((e) => e.meal === meal);
    return { meal, entries: items, total: sumMacros(items.map((i) => i.nutrition)) };
  });
  return { meals, total: sumMacros(withNutrition.map((e) => e.nutrition)) };
}

export type DayLog = Awaited<ReturnType<typeof getDayLog>>;
export type LoggedEntry = DayLog["meals"][number]["entries"][number];

export async function addMealEntry(
  userId: string,
  input: { date: string; meal: (typeof MEALS)[number]; foodId: string; amount: Amount },
) {
  const food = await prisma.food.findUnique({
    where: { id: input.foodId },
    select: { servingGrams: true },
  });
  if (!food) throw new FoodNotFoundError();

  return prisma.mealEntry.create({
    data: {
      userId,
      date: toDbDate(input.date),
      meal: input.meal,
      foodId: input.foodId,
      ...toStoredAmount(input.amount, food.servingGrams),
    },
    select: { id: true },
  });
}

/** Sadece kullanıcının kendi kaydı; başkasınınki "bulunamadı" sayılır */
async function findOwnEntry(userId: string, entryId: string) {
  const entry = await prisma.mealEntry.findFirst({
    where: { id: entryId, userId },
    select: { id: true, food: { select: { servingGrams: true } } },
  });
  if (!entry) throw new EntryNotFoundError();
  return entry;
}

export async function updateMealEntry(userId: string, entryId: string, amount: Amount) {
  const entry = await findOwnEntry(userId, entryId);
  await prisma.mealEntry.update({
    where: { id: entry.id },
    data: toStoredAmount(amount, entry.food.servingGrams),
  });
}

export async function deleteMealEntry(userId: string, entryId: string) {
  const entry = await findOwnEntry(userId, entryId);
  await prisma.mealEntry.delete({ where: { id: entry.id } });
}
