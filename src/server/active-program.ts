import { prisma } from "@/lib/prisma";

/** Aktif program; antrenman günleri (hareketlerle) ve örnek menüler (besinlerle) dahil */
export async function getActiveProgram(userId: string) {
  return prisma.program.findFirst({
    where: { userId, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: {
      workoutDays: {
        orderBy: { dayIndex: "asc" },
        include: {
          exercises: {
            orderBy: { order: "asc" },
            include: { exercise: { select: { externalId: true, category: true, nameEn: true, nameTr: true, primaryMuscles: true, secondaryMuscles: true, images: true, instructionsEn: true } } },
          },
        },
      },
      menuDays: {
        orderBy: { menuIndex: "asc" },
        include: {
          items: {
            orderBy: { order: "asc" },
            include: {
              food: {
                select: {
                  id: true,
                  key: true,
                  nameTr: true,
                  category: true,
                  servingUnit: true,
                  servingGrams: true,
                  tags: true,
                  kcal: true,
                  proteinG: true,
                  carbG: true,
                  fatG: true,
                  source: true,
                },
              },
            },
          },
        },
      },
    },
  });
}

export type ActiveProgram = NonNullable<Awaited<ReturnType<typeof getActiveProgram>>>;
