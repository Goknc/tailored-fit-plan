import { prisma } from "@/lib/prisma";
import { findAlternatives } from "@/domain/training/alternatives";
import { softAlternativeIds } from "@/domain/planner/soft-workout";
import { SOFT_CATEGORY, softExercise } from "@/domain/training/soft-exercises";
import type { Limitation } from "@/domain/training/suitability";

const catalogSelect = {
  id: true,
  externalId: true,
  nameEn: true,
  nameTr: true,
  level: true,
  mechanic: true,
  equipment: true,
  primaryMuscles: true,
  secondaryMuscles: true,
  images: true,
} as const;

export class SwapNotFoundError extends Error {}
export class InvalidAlternativeError extends Error {}

/** Kullanıcının "bir daha önerme" listesi */
export async function excludedExerciseIds(userId: string): Promise<Set<string>> {
  const rows = await prisma.excludedExercise.findMany({
    where: { userId },
    select: { exerciseId: true },
  });
  return new Set(rows.map((r) => r.exerciseId));
}

/**
 * Programdaki bir hareket ve alternatifleri. Hareket kullanıcının aktif
 * programında değilse (başkasının kaydı, arşiv) SwapNotFoundError atar.
 */
async function loadAlternatives(userId: string, workoutExerciseId: string) {
  const workoutExercise = await prisma.workoutExercise.findFirst({
    where: {
      id: workoutExerciseId,
      workoutDay: { program: { userId, status: "ACTIVE" } },
    },
    include: {
      exercise: { select: catalogSelect },
      workoutDay: { select: { exercises: { select: { exerciseId: true } } } },
    },
  });
  if (!workoutExercise) throw new SwapNotFoundError();

  // Hafif ev hareketinin yerine yalnızca hafif ev hareketleri önerilir
  const isSoft = softExercise(workoutExercise.exercise.externalId) !== undefined;
  const [profile, catalog, excludedIds] = await Promise.all([
    prisma.profile.findUniqueOrThrow({
      where: { userId },
      select: { trainingEnv: true, experience: true, limitations: true },
    }),
    prisma.exercise.findMany({ where: { category: isSoft ? SOFT_CATEGORY : "strength" }, select: catalogSelect }),
    excludedExerciseIds(userId),
  ]);

  if (isSoft) {
    const inDay = new Set(workoutExercise.workoutDay.exercises.map((e) => e.exerciseId));
    const byExternalId = new Map(catalog.map((e) => [e.externalId, e]));
    const alternatives = softAlternativeIds(workoutExercise.exercise.externalId, profile.limitations)
      .map((id) => byExternalId.get(id))
      .filter((e) => e !== undefined)
      .filter((e) => !excludedIds.has(e.id) && !inDay.has(e.id));
    return { workoutExercise, alternatives };
  }

  const alternatives = findAlternatives(catalog, workoutExercise.exercise, {
    env: profile.trainingEnv,
    experience: profile.experience,
    excludedIds,
    limitations: profile.limitations as Limitation[],
    dayExerciseIds: new Set(workoutExercise.workoutDay.exercises.map((e) => e.exerciseId)),
  });
  return { workoutExercise, alternatives };
}

export async function getAlternatives(userId: string, workoutExerciseId: string) {
  const { alternatives } = await loadAlternatives(userId, workoutExerciseId);
  return alternatives.map((e) => ({
    id: e.id,
    name: e.nameTr ?? e.nameEn,
    equipment: e.equipment,
    mechanic: e.mechanic,
    image: e.images[0] ?? null,
    primaryMuscles: e.primaryMuscles,
    secondaryMuscles: e.secondaryMuscles,
  }));
}

/**
 * Hareketi seçilen alternatifle değiştirir; set/tekrar/dinlenme korunur.
 * Seçim sunucuda tekrar hesaplanan alternatifler arasında değilse reddedilir.
 */
export async function replaceExercise(
  userId: string,
  workoutExerciseId: string,
  newExerciseId: string,
  excludeOld: boolean,
) {
  const { workoutExercise, alternatives } = await loadAlternatives(userId, workoutExerciseId);
  if (!alternatives.some((e) => e.id === newExerciseId)) throw new InvalidAlternativeError();

  const oldExerciseId = workoutExercise.exerciseId;
  await prisma.$transaction([
    prisma.workoutExercise.update({
      where: { id: workoutExerciseId },
      data: { exerciseId: newExerciseId },
    }),
    ...(excludeOld
      ? [
          prisma.excludedExercise.upsert({
            where: { userId_exerciseId: { userId, exerciseId: oldExerciseId } },
            create: { userId, exerciseId: oldExerciseId },
            update: {},
          }),
        ]
      : []),
  ]);
}
