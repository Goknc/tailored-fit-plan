import { prisma } from "@/lib/prisma";
import { FoodNotFoundError, foodSelect, toFoodOption, type FoodSearchResult } from "@/server/meal-log";

/** Kullanıcının favori besinleri, ada göre sıralı */
export async function getFavoriteFoods(userId: string): Promise<FoodSearchResult[]> {
  const rows = await prisma.favoriteFood.findMany({ where: { userId }, select: { food: { select: foodSelect } } });
  return rows.map((r) => toFoodOption(r.food)).sort((a, b) => a.nameTr.localeCompare(b.nameTr, "tr"));
}

export async function addFavoriteFood(userId: string, foodId: string) {
  const food = await prisma.food.findUnique({ where: { id: foodId }, select: { id: true } });
  if (!food) throw new FoodNotFoundError();
  await prisma.favoriteFood.createMany({ data: [{ userId, foodId }], skipDuplicates: true });
}

export async function removeFavoriteFood(userId: string, foodId: string) {
  await prisma.favoriteFood.deleteMany({ where: { userId, foodId } });
}
