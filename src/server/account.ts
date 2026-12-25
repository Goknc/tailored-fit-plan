import { prisma } from "@/lib/prisma";

/**
 * KVKK veri taşınabilirliği: kullanıcının bizde tuttuğu tüm kişisel verileri.
 * Oturum ve Google hesap bağlantısı (token) gibi teknik kayıtlar dahil edilmez.
 */
export async function exportUserData(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      name: true,
      email: true,
      createdAt: true,
      profile: true,
      consents: { orderBy: { acceptedAt: "asc" } },
      weightEntries: { orderBy: { date: "asc" }, select: { date: true, weightKg: true } },
      bodyMeasurements: {
        orderBy: { date: "asc" },
        select: { date: true, waistCm: true, hipCm: true, chestCm: true, armCm: true, thighCm: true, neckCm: true },
      },
      mealEntries: {
        orderBy: { date: "asc" },
        select: {
          date: true,
          meal: true,
          servings: true,
          grams: true,
          food: { select: { nameTr: true, servingUnit: true } },
        },
      },
      workoutLogs: {
        orderBy: { date: "asc" },
        select: {
          date: true,
          durationMin: true,
          weightKg: true,
          kcalBurned: true,
          exercises: {
            orderBy: { order: "asc" },
            select: {
              plannedSets: true,
              completedSets: true,
              reps: true,
              weightKg: true,
              exercise: { select: { nameEn: true, nameTr: true } },
            },
          },
        },
      },
      activityLogs: {
        orderBy: { date: "asc" },
        select: { date: true, activity: true, durationMin: true, kcalBurned: true },
      },
      favoriteFoods: { orderBy: { createdAt: "asc" }, select: { createdAt: true, food: { select: { nameTr: true } } } },
      excludedExercises: { select: { createdAt: true, exercise: { select: { nameEn: true } } } },
      programs: {
        orderBy: { createdAt: "asc" },
        include: {
          workoutDays: {
            orderBy: { dayIndex: "asc" },
            include: {
              exercises: {
                orderBy: { order: "asc" },
                include: { exercise: { select: { nameEn: true, nameTr: true } } },
              },
            },
          },
          menuDays: {
            orderBy: { menuIndex: "asc" },
            include: {
              items: { orderBy: { order: "asc" }, include: { food: { select: { nameTr: true } } } },
            },
          },
        },
      },
    },
  });
  return { exportedAt: new Date().toISOString(), ...user };
}

/** Hesabı ve tüm verileri siler (ilişkili tablolar cascade ile, oturumlar dahil) */
export async function deleteAccount(userId: string) {
  await prisma.user.delete({ where: { id: userId } });
}
