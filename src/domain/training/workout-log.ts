import { z } from "zod";
import { isValidDate } from "../date";

/** Compendium of Physical Activities: direnç antrenmanı, çok hareket, 8–15 tekrar */
export const STRENGTH_MET = 3.5;
export const DEFAULT_DURATION_MIN = 45;
export const MIN_DURATION_MIN = 1;
export const MAX_DURATION_MIN = 300;
export const MAX_COMPLETED_SETS = 20;
export const MAX_EXTRA_EXERCISES = 10;
export const MIN_REPS = 1;
export const MAX_REPS = 100;
export const DEFAULT_EXTRA_REPS = 10;

/** Tahmini yakım: MET × kilo × saat */
export function estimateKcalBurned(weightKg: number, durationMin: number): number {
  return Math.round(STRENGTH_MET * weightKg * (durationMin / 60));
}

export const durationSchema = z.number().int().min(MIN_DURATION_MIN).max(MAX_DURATION_MIN);
export const repsSchema = z.number().int().min(MIN_REPS).max(MAX_REPS);

export const workoutLogInputSchema = z
  .object({
    date: z.string().refine(isValidDate),
    workoutDayId: z.string().min(1),
    durationMin: durationSchema,
    exercises: z
      .array(
        z.object({
          workoutExerciseId: z.string().min(1),
          completedSets: z.number().int().min(0).max(MAX_COMPLETED_SETS),
          reps: repsSchema,
        }),
      )
      .min(1)
      .max(30),
    /** Programda olmayan, o gün yapılan hareketler */
    extras: z
      .array(
        z.object({
          exerciseId: z.string().min(1),
          completedSets: z.number().int().min(1).max(MAX_COMPLETED_SETS),
          reps: repsSchema,
        }),
      )
      .max(MAX_EXTRA_EXERCISES)
      .default([]),
  })
  .refine(
    (v) => v.extras.length > 0 || v.exercises.some((e) => e.completedSets > 0),
    "En az bir set gir",
  );
export type WorkoutLogInput = z.infer<typeof workoutLogInputSchema>;

type PlannedExercise = { id: string; exerciseId: string; order: number; sets: number };

/**
 * Girilen setleri programdaki hareketlerle eşleştirir. Günün her hareketi tam bir
 * kez gelmeli; eksik, fazla veya başka güne ait hareket varsa null döner.
 */
export function matchCompletedSets(
  planned: readonly PlannedExercise[],
  input: WorkoutLogInput["exercises"],
) {
  const completed = new Map(input.map((e) => [e.workoutExerciseId, e]));
  if (input.length !== planned.length || completed.size !== planned.length) return null;
  if (planned.some((p) => !completed.has(p.id))) return null;

  return planned.map((p) => {
    const done = completed.get(p.id) as (typeof input)[number];
    return {
      exerciseId: p.exerciseId,
      order: p.order,
      plannedSets: p.sets,
      completedSets: done.completedSets,
      reps: done.reps,
    };
  });
}

/** Plan dışı hareketleri listenin sonuna ekler; aynı hareket iki kez geçerse null döner */
export function appendExtras(
  rows: NonNullable<ReturnType<typeof matchCompletedSets>>,
  extras: WorkoutLogInput["extras"],
) {
  const seen = new Set(rows.map((r) => r.exerciseId));
  let order = Math.max(0, ...rows.map((r) => r.order));
  const merged = [...rows];
  for (const extra of extras) {
    if (seen.has(extra.exerciseId)) return null;
    seen.add(extra.exerciseId);
    merged.push({
      exerciseId: extra.exerciseId,
      order: ++order,
      plannedSets: 0,
      completedSets: extra.completedSets,
      reps: extra.reps,
    });
  }
  return merged;
}

/**
 * Antrenmanın toplam tahmini yakımını hareketlere yapılan set sayısıyla orantılı dağıtır.
 * Yuvarlama artıkları en büyük kesirlilere verilir; parçaların toplamı her zaman toplama eşittir.
 */
export function splitKcalBySets(totalKcal: number, sets: readonly number[]): number[] {
  const totalSets = sets.reduce((sum, n) => sum + Math.max(0, n), 0);
  if (totalSets === 0 || totalKcal <= 0) return sets.map(() => 0);
  const exact = sets.map((n) => (Math.max(0, n) / totalSets) * totalKcal);
  const parts = exact.map(Math.floor);
  let rest = Math.round(totalKcal) - parts.reduce((sum, n) => sum + n, 0);
  const byRemainder = exact
    .map((value, i) => ({ i, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);
  for (const { i } of byRemainder) {
    if (rest <= 0) break;
    parts[i] += 1;
    rest -= 1;
  }
  return parts;
}
