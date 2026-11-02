import { prisma } from "@/lib/prisma";
import { fromDbDate, toDbDate } from "@/domain/date";
import { nutritionFor } from "@/domain/nutrition/foods";
import { buildDays } from "@/domain/progress";

/** Verilen günlerin (eskiden yeniye) grafik verisi ve aktif programın kalori hedefi */
export async function getProgress(userId: string, dates: readonly string[]) {
  const where = {
    userId,
    date: { gte: toDbDate(dates[0]), lte: toDbDate(dates[dates.length - 1]) },
  };
  const burnSelect = { date: true, kcalBurned: true } as const;

  const [meals, workouts, activities, weights, program] = await Promise.all([
    prisma.mealEntry.findMany({
      where,
      select: {
        date: true,
        servings: true,
        food: {
          select: { kcal: true, proteinG: true, carbG: true, fatG: true, servingGrams: true },
        },
      },
    }),
    prisma.workoutLog.findMany({ where, select: burnSelect }),
    prisma.activityLog.findMany({ where, select: burnSelect }),
    prisma.weightEntry.findMany({ where, select: { date: true, weightKg: true } }),
    prisma.program.findFirst({
      where: { userId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: { targetKcal: true },
    }),
  ]);

  return {
    days: buildDays(dates, {
      meals: meals.map((m) => ({
        date: fromDbDate(m.date),
        kcal: nutritionFor(m.food, { servings: m.servings }).kcal,
      })),
      burns: [...workouts, ...activities].map((row) => ({
        date: fromDbDate(row.date),
        kcal: row.kcalBurned,
      })),
      weights: weights.map((w) => ({ date: fromDbDate(w.date), weightKg: Number(w.weightKg) })),
      workoutDates: workouts.map((w) => fromDbDate(w.date)),
    }),
    targetKcal: program?.targetKcal ?? null,
  };
}
