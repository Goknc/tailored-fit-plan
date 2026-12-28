import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { goalLimit } from "@/domain/profile/bmi";
import { getLastWeight } from "@/server/weight-cycle";

/** Kayıtlı hedefin, son tartıya göre VKİ sınırındaki durumu; aynı sayfa çiziminde bir kez sorgulanır */
export const getGoalLimit = cache(async (userId: string) => {
  const [profile, last] = await Promise.all([
    prisma.profile.findUnique({ where: { userId }, select: { goal: true, heightCm: true } }),
    getLastWeight(userId),
  ]);
  if (!profile || !last) return null;
  const limit = goalLimit(profile.goal, last.weightKg, profile.heightCm);
  return limit && { ...limit, weightKg: last.weightKg };
});

/** Sınır geçildiyse hedefi önerilen hedefe çevirir; geçilmediyse bir şey yapmaz (tekrar denenebilir) */
export async function switchGoalPastLimit(userId: string) {
  const limit = await getGoalLimit(userId);
  if (limit?.status !== "crossed") return;
  await prisma.profile.update({ where: { userId }, data: { goal: limit.nextGoal, pace: "SLOW" } });
}
