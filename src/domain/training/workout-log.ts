import { z } from "zod";
import { isValidDate } from "../date";

/** Compendium of Physical Activities: direnç antrenmanı, çok hareket, 8–15 tekrar */
export const STRENGTH_MET = 3.5;
/** Compendium: evde hafif egzersiz */
export const SOFT_MET = 2.8;
export const DEFAULT_DURATION_MIN = 45;
export const MIN_DURATION_MIN = 1;
export const MAX_DURATION_MIN = 300;
export const MAX_COMPLETED_SETS = 20;
export const MAX_EXTRA_EXERCISES = 10;
export const MIN_REPS = 1;
export const MAX_REPS = 100;
export const DEFAULT_EXTRA_REPS = 10;

/** Tahmini yakım: MET × kilo × saat */
export function estimateKcalBurned(weightKg: number, durationMin: number, soft = false): number {
  return Math.round((soft ? SOFT_MET : STRENGTH_MET) * weightKg * (durationMin / 60));
}

export const durationSchema = z.number().int().min(MIN_DURATION_MIN).max(MAX_DURATION_MIN);
export const repsSchema = z.number().int().min(MIN_REPS).max(MAX_REPS);

// ---------- Ağırlık takibi ----------

export const MIN_LOAD_KG = 0.5;
export const MAX_LOAD_KG = 500;

/** Kullanılan ağırlık (kg); 0.25'in katları, girilmezse boş */
export const loadSchema = z
  .number()
  .min(MIN_LOAD_KG)
  .max(MAX_LOAD_KG)
  .refine((v) => Number.isInteger(v * 4), "0,25 kg adımlarla gir")
  .nullable()
  .default(null);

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
          weightKg: loadSchema,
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
          weightKg: loadSchema,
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
      weightKg: done.completedSets > 0 ? done.weightKg : null,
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
      weightKg: extra.weightKg,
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

/** Ağırlık girilmeyen ekipmanlar: vücut ağırlığı, bant, top, foam roller */
const UNLOADED_EQUIPMENT = new Set(["body only", "bands", "exercise ball", "foam roll"]);

export function usesLoad(equipment: string | null): boolean {
  return equipment !== null && !UNLOADED_EQUIPMENT.has(equipment);
}

/** Bir sonraki artış adımı (kg): halterde 2,5, dambılda 2, kettlebellde 4 */
export function loadIncrement(equipment: string | null): number {
  switch (equipment) {
    case "dumbbell":
      return 2;
    case "kettlebells":
      return 4;
    default:
      return 2.5;
  }
}

export type LoadSuggestion =
  | { kind: "start" }
  | { kind: "increase"; from: number; to: number }
  | { kind: "hold"; weightKg: number }
  | { kind: "keep"; weightKg: number };

/**
 * Kademeli yüklenme önerisi. Ağırlığı sistem tahmin etmez; son antrenmana bakar:
 * planlanan setlerin hepsinde tekrar aralığının üstüne ulaşıldıysa artış, alt sınıra
 * yetişilemediyse aynı ağırlıkta kal, arada ise devam önerilir.
 */
export function suggestLoad(
  last: { weightKg: number | null; reps: number | null; completedSets: number } | null,
  plan: { sets: number; repsMin: number; repsMax: number },
  equipment: string | null,
): LoadSuggestion {
  if (!last || last.weightKg === null || last.reps === null) return { kind: "start" };
  const { weightKg, reps, completedSets } = last;
  if (completedSets >= plan.sets && reps >= plan.repsMax) {
    return { kind: "increase", from: weightKg, to: weightKg + loadIncrement(equipment) };
  }
  if (reps < plan.repsMin || completedSets < plan.sets) return { kind: "hold", weightKg };
  return { kind: "keep", weightKg };
}

/** Tahmini tek tekrar maksimumu (Epley): ağırlık × (1 + tekrar / 30), 0,5 kg'a yuvarlı */
export function estimateOneRepMax(weightKg: number, reps: number): number {
  const value = reps <= 1 ? weightKg : weightKg * (1 + reps / 30);
  return Math.round(value * 2) / 2;
}
