import { prisma } from "@/lib/prisma";
import { isSoftDay } from "@/domain/training/soft-exercises";
import { programWeek } from "@/domain/training/program-view";
import { weekDays } from "@/domain/training/week-layout";
import { fromDbDate, toDbDate } from "@/domain/date";
import { ACTIVITIES, estimateActivityKcal, type ActivityInput } from "@/domain/training/activity";
import { exerciseSearchVariants } from "@/domain/training/exercise-search";
import {
  appendExtras,
  estimateKcalBurned,
  matchCompletedSets,
  type WorkoutLogInput,
} from "@/domain/training/workout-log";

const EXERCISE_SEARCH_LIMIT = 15;
/** Kısa adlar öne alınacağı için sınırdan fazlası çekilir ("Pushups" alfabede geride kalmasın) */
const EXERCISE_SEARCH_POOL = 100;

export class WorkoutDayNotFoundError extends Error {}
export class InvalidWorkoutExercisesError extends Error {}
export class WeightMissingError extends Error {}
export class WorkoutLogNotFoundError extends Error {}
export class ActivityLogNotFoundError extends Error {}

/** O güne ait son tartı; öncesinde tartı yoksa ilk tartı */
async function weightOn(userId: string, date: Date): Promise<number | null> {
  const weight =
    (await prisma.weightEntry.findFirst({
      where: { userId, date: { lte: date } },
      orderBy: { date: "desc" },
    })) ??
    (await prisma.weightEntry.findFirst({ where: { userId }, orderBy: { date: "asc" } }));
  return weight ? Number(weight.weightKg) : null;
}

/** Bir günün kayıtları, aktif programın günleri ve yakım hesabı için kilo */
export async function getWorkoutDay(userId: string, date: string) {
  const dbDate = toDbDate(date);
  const [logs, activities, program, weightKg] = await Promise.all([
    prisma.workoutLog.findMany({
      where: { userId, date: dbDate },
      orderBy: { createdAt: "asc" },
      include: {
        workoutDay: { select: { key: true, dayIndex: true } },
        exercises: {
          orderBy: { order: "asc" },
          include: { exercise: { select: { nameEn: true, nameTr: true, images: true, equipment: true, externalId: true } } },
        },
      },
    }),
    prisma.activityLog.findMany({
      where: { userId, date: dbDate },
      orderBy: { createdAt: "asc" },
      include: { workoutDay: { select: { key: true, dayIndex: true } } },
    }),
    prisma.program.findFirst({
      where: { userId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: {
        startDate: true,
        daysPerWeek: true,
        workoutDays: {
          orderBy: { dayIndex: "asc" },
          include: {
            exercises: {
              orderBy: { order: "asc" },
              include: { exercise: { select: { nameEn: true, nameTr: true, images: true, equipment: true, externalId: true } } },
            },
          },
        },
      },
    }),
    weightOn(userId, dbDate),
  ]);
  const exerciseIds = [
    ...(program?.workoutDays.flatMap((d) => d.exercises.map((e) => e.exerciseId)) ?? []),
    ...logs.flatMap((l) => l.exercises.map((e) => e.exerciseId)),
  ];
  const lastLoads = await lastLoadsBefore(userId, dbDate, exerciseIds);
  // O tarihin program haftasındaki günler (ek gün haftadan haftaya dönebilir); allDays varyant harfi için
  const days = program ? weekDays(program.workoutDays, program.daysPerWeek, programWeek(program.startDate, dbDate)) : null;
  return { logs, activities, days, allDays: program?.workoutDays ?? [], weightKg, lastLoads };
}

export type LastLoad = { date: string; weightKg: number | null; reps: number | null; completedSets: number };

/** Her hareketin bu tarihten önceki son yapılışı (set yapılmış en son kayıt) */
async function lastLoadsBefore(userId: string, date: Date, exerciseIds: string[]): Promise<Map<string, LastLoad>> {
  if (exerciseIds.length === 0) return new Map();
  const rows = await prisma.workoutLogExercise.findMany({
    where: {
      exerciseId: { in: [...new Set(exerciseIds)] },
      completedSets: { gt: 0 },
      workoutLog: { userId, date: { lt: date } },
    },
    orderBy: { workoutLog: { date: "desc" } },
    select: { exerciseId: true, weightKg: true, reps: true, completedSets: true, workoutLog: { select: { date: true } } },
  });
  const result = new Map<string, LastLoad>();
  for (const row of rows) {
    if (result.has(row.exerciseId)) continue;
    result.set(row.exerciseId, {
      date: fromDbDate(row.workoutLog.date),
      weightKg: row.weightKg === null ? null : Number(row.weightKg),
      reps: row.reps,
      completedSets: row.completedSets,
    });
  }
  return result;
}

/** Ağırlıkla yapılan hareketlerin geçmişi (güç ilerlemesi grafiği için), tarihe göre artan */
export async function getLoadHistory(userId: string) {
  const rows = await prisma.workoutLogExercise.findMany({
    where: { weightKg: { not: null }, completedSets: { gt: 0 }, workoutLog: { userId } },
    orderBy: { workoutLog: { date: "asc" } },
    select: {
      exerciseId: true,
      weightKg: true,
      reps: true,
      workoutLog: { select: { date: true } },
      exercise: { select: { nameEn: true, nameTr: true } },
    },
  });
  return rows.map((r) => ({
    exerciseId: r.exerciseId,
    name: r.exercise.nameTr ?? r.exercise.nameEn,
    date: fromDbDate(r.workoutLog.date),
    weightKg: Number(r.weightKg),
    reps: r.reps,
  }));
}

/** Aynı gün aynı antrenman tekrar kaydedilirse mevcut kayıt güncellenir */
export async function saveWorkoutLog(userId: string, input: WorkoutLogInput) {
  const day = await prisma.workoutDay.findFirst({
    where: { id: input.workoutDayId, program: { userId, status: "ACTIVE" } },
    select: {
      id: true,
      key: true,
      exercises: { select: { id: true, exerciseId: true, order: true, sets: true } },
    },
  });
  if (!day) throw new WorkoutDayNotFoundError();

  const planned = matchCompletedSets(day.exercises, input.exercises);
  const rows = planned && appendExtras(planned, input.extras);
  if (!rows) throw new InvalidWorkoutExercisesError();

  const extraIds = input.extras.map((e) => e.exerciseId);
  const known = await prisma.exercise.count({ where: { id: { in: extraIds } } });
  if (known !== extraIds.length) throw new InvalidWorkoutExercisesError();

  const date = toDbDate(input.date);
  const weightKg = await weightOn(userId, date);
  if (weightKg === null) throw new WeightMissingError();

  const values = {
    durationMin: input.durationMin,
    weightKg,
    kcalBurned: estimateKcalBurned(weightKg, input.durationMin, isSoftDay(day.key)),
  };
  return prisma.workoutLog.upsert({
    where: { userId_date_workoutDayId: { userId, date, workoutDayId: day.id } },
    create: {
      userId,
      date,
      workoutDayId: day.id,
      ...values,
      exercises: { create: rows },
    },
    update: { ...values, exercises: { deleteMany: {}, create: rows } },
    select: { id: true },
  });
}

/** Sadece kullanıcının kendi kaydı; başkasınınki "bulunamadı" sayılır */
export async function deleteWorkoutLog(userId: string, id: string) {
  const { count } = await prisma.workoutLog.deleteMany({ where: { id, userId } });
  if (count === 0) throw new WorkoutLogNotFoundError();
}

/** Plan dışı hareket eklemek için katalog araması (Türkçe veya İngilizce ad) */
export async function searchExercises(query: string) {
  const variants = exerciseSearchVariants(query);
  if (variants.length === 0) return [];
  const exercises = await prisma.exercise.findMany({
    where: {
      AND: variants.map((words) => ({
        OR: words.flatMap((word) => [
          { nameTr: { contains: word, mode: "insensitive" as const } },
          { nameEn: { contains: word, mode: "insensitive" as const } },
        ]),
      })),
    },
    orderBy: { nameEn: "asc" },
    take: EXERCISE_SEARCH_POOL,
    select: { id: true, nameEn: true, nameTr: true, images: true, equipment: true },
  });
  return exercises
    .map((e) => ({ id: e.id, name: e.nameTr ?? e.nameEn, image: e.images[0] ?? null, equipment: e.equipment }))
    .sort((a, b) => a.name.length - b.name.length)
    .slice(0, EXERCISE_SEARCH_LIMIT);
}

export type ExerciseSearchResult = Awaited<ReturnType<typeof searchExercises>>[number];

export async function addActivityLog(userId: string, input: ActivityInput) {
  if (input.workoutDayId) {
    const day = await prisma.workoutDay.findFirst({
      where: { id: input.workoutDayId, program: { userId } },
      select: { id: true },
    });
    if (!day) throw new WorkoutDayNotFoundError();
  }

  const date = toDbDate(input.date);
  const weightKg = await weightOn(userId, date);
  if (weightKg === null) throw new WeightMissingError();

  const met = ACTIVITIES[input.activity];
  return prisma.activityLog.create({
    data: {
      userId,
      date,
      workoutDayId: input.workoutDayId,
      activity: input.activity,
      durationMin: input.durationMin,
      met,
      weightKg,
      kcalBurned: estimateActivityKcal(met, weightKg, input.durationMin),
    },
    select: { id: true },
  });
}

/** Sadece kullanıcının kendi kaydı; başkasınınki "bulunamadı" sayılır */
export async function deleteActivityLog(userId: string, id: string) {
  const { count } = await prisma.activityLog.deleteMany({ where: { id, userId } });
  if (count === 0) throw new ActivityLogNotFoundError();
}

/** Ek aktivitelerin günlük net yakımı; yemek günlüğünde hedefe eklenir */
export async function activityKcalOn(userId: string, date: string): Promise<number> {
  const { _sum } = await prisma.activityLog.aggregate({
    where: { userId, date: toDbDate(date) },
    _sum: { kcalBurned: true },
  });
  return _sum.kcalBurned ?? 0;
}
