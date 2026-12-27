import { randomUUID } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { CONSENT_TYPES, CONSENT_VERSION } from "@/domain/consent";
import { addDays, toDbDate, todayIn } from "@/domain/date";
import { DEMO_USER_ID } from "@/domain/demo";
import { ACTIVITIES, estimateActivityKcal } from "@/domain/training/activity";
import { estimateKcalBurned } from "@/domain/training/workout-log";
import { hasCurrentConsents } from "@/server/consent";
import { generateProgram } from "@/server/generate-program";

/** Tarihler bugüne göre gün farkı; böylece demo her gün güncel görünür */
const PROGRAM_START = -17;
const WEIGHTS: [day: number, kg: number][] = [[-55, 87.2], [-48, 86.5], [-41, 86.1], [-34, 85.2], [-27, 84.7], [-20, 84.1], [-13, 83.3], [-6, 82.4]];
const MEASURED_ON = [-41, -27, -13, -4];
const TRAINED_ON = [-16, -14, -13, -10, -9, -7, -6, -3, -2];
const WALKS: [day: number, minutes: number][] = [[-12, 40], [-8, 45], [-4, 35], [0, 30]];
/** Hiç yemek kaydı girilmemiş günler: gerçek kullanımda da boş gün olur */
const SKIPPED_MEAL_DAYS = [-11, -5];
/** Hareketin gündeki sırasına göre başlangıç ağırlıkları (kg) */
const START_LOADS = [40, 30, 20, 15, 12.5, 10, 10, 10];

const DAY_MS = 24 * 60 * 60 * 1000;
const LOCK_MS = 60_000;
const WAIT_MS = 1000;
const MAX_WAITS = 25;

const weightOn = (day: number) => WEIGHTS.findLast(([d]) => d <= day)?.[1] ?? WEIGHTS[0][1];

/** Demo hesabı yoksa, dünden kaldıysa ya da onay metinleri değiştiyse örnek veriyi yeniden kurar */
export async function ensureDemoAccount(): Promise<void> {
  const today = todayIn();
  for (let i = 0; i < MAX_WAITS; i++) {
    if (await isFresh(today)) break;
    if (await rebuildOnce(today)) break;
    // Başka bir ziyaretçinin isteği şu an kuruyor
    await new Promise((resolve) => setTimeout(resolve, WAIT_MS));
    if (i === MAX_WAITS - 1) throw new Error("Demo hesabı zamanında hazırlanamadı");
  }
  // Demo oturumları bir günden uzun tutulmaz
  await prisma.session.deleteMany({ where: { userId: DEMO_USER_ID, createdAt: { lt: new Date(Date.now() - DAY_MS) } } });
}

async function isFresh(today: string): Promise<boolean> {
  const program = await prisma.program.findFirst({
    where: {
      userId: DEMO_USER_ID,
      status: "ACTIVE",
      startDate: toDbDate(addDays(today, PROGRAM_START)),
      workoutDays: { some: { logs: { some: {} } } },
    },
    select: { id: true },
  });
  return program !== null && (await hasCurrentConsents(DEMO_USER_ID));
}

/**
 * Aynı anda tek istek kurar; kilit başkasındaysa beklemeden false döner. Kilit süreli bir kayıttır:
 * kurulum yarıda kalırsa süresi dolar, açık işlem tutmadığı için diğer sorguları da bekletmez.
 */
async function rebuildOnce(today: string): Promise<boolean> {
  const id = "demo-account-lock";
  await prisma.verification.deleteMany({ where: { id, expiresAt: { lt: new Date() } } });
  const { count } = await prisma.verification.createMany({
    data: [{ id, identifier: id, value: "", expiresAt: new Date(Date.now() + LOCK_MS) }],
    skipDuplicates: true,
  });
  if (count === 0) return false;
  try {
    // Kilit alınana kadar başka istek kurmuş olabilir
    if (!(await isFresh(today))) await rebuild(today);
    return true;
  } finally {
    await prisma.verification.deleteMany({ where: { id } });
  }
}

async function rebuild(today: string): Promise<void> {
  const userId = DEMO_USER_ID;
  const date = (day: number) => toDbDate(addDays(today, day));

  await prisma.user.upsert({
    where: { id: userId },
    create: { id: userId, name: "Deniz Örnek", email: "demo@example.com" },
    update: {},
  });
  const profile = {
    sex: "MALE" as const,
    birthDate: date(-29 * 365 - 100),
    heightCm: 180,
    activityLevel: "LIGHT" as const,
    goal: "LOSE" as const,
    pace: "MEDIUM" as const,
    trainingEnv: "GYM" as const,
    daysPerWeek: 4,
    experience: "INTERMEDIATE" as const,
    excludedFoods: ["mantar"],
    mealsPerDay: 5,
    trackMeasurements: true,
  };
  await prisma.$transaction([
    prisma.consent.deleteMany({ where: { userId } }),
    prisma.consent.createMany({ data: CONSENT_TYPES.map((type) => ({ userId, type, textVersion: CONSENT_VERSION })) }),
    prisma.profile.upsert({ where: { userId }, create: { userId, ...profile }, update: profile }),
    prisma.weightEntry.deleteMany({ where: { userId } }),
    prisma.weightEntry.createMany({ data: WEIGHTS.map(([day, weightKg]) => ({ userId, date: date(day), weightKg })) }),
  ]);

  // Yarıda kalmış kurulumların programları günlük program sınırını doldurmasın
  await prisma.program.deleteMany({ where: { userId, workoutDays: { none: { logs: { some: {} } } } } });
  const { id: programId } = await generateProgram(userId, { rulesOnly: true });
  const program = await prisma.program.findUniqueOrThrow({
    where: { id: programId },
    select: {
      endDate: true,
      workoutDays: {
        orderBy: { dayIndex: "asc" },
        select: { id: true, exercises: { orderBy: { order: "asc" }, include: { exercise: { select: { equipment: true } } } } },
      },
      menuDays: { orderBy: { menuIndex: "asc" }, select: { items: { orderBy: { order: "asc" } } } },
    },
  });

  const workouts = TRAINED_ON.map((day, n) => {
    const workoutDay = program.workoutDays[n % program.workoutDays.length];
    // Her turda bir tekrar ve 2,5 kg artış: güç grafiğinde ilerleme görünür
    const round = Math.floor(n / program.workoutDays.length);
    const durationMin = 50 + (n % 3) * 5;
    const id = randomUUID();
    return {
      log: {
        id,
        userId,
        date: date(day),
        workoutDayId: workoutDay.id,
        durationMin,
        weightKg: weightOn(day),
        kcalBurned: estimateKcalBurned(weightOn(day), durationMin),
      },
      exercises: workoutDay.exercises.map((e, i) => ({
        workoutLogId: id,
        exerciseId: e.exerciseId,
        order: e.order,
        plannedSets: e.sets,
        completedSets: e.sets,
        reps: Math.min(e.repsMax, e.repsMin + round + 1),
        weightKg: !e.exercise.equipment || /body|bands/.test(e.exercise.equipment) ? null : START_LOADS[i % START_LOADS.length] + round * 2.5,
      })),
    };
  });

  const meals: Prisma.MealEntryCreateManyInput[] = [];
  for (let day = PROGRAM_START; day <= 0; day++) {
    if (SKIPPED_MEAL_DAYS.includes(day)) continue;
    const menu = program.menuDays[(day - PROGRAM_START) % program.menuDays.length];
    for (const { meal, foodId, servings } of menu.items) {
      // Bugünün akşam yemeği henüz girilmedi
      if (day === 0 && meal === "DINNER") continue;
      meals.push({ userId, date: date(day), meal, foodId, servings: Number(servings) });
    }
  }
  const favorites = [...new Set(program.menuDays.flatMap((d) => d.items.map((i) => i.foodId)))].slice(2, 8);

  // Kayıtlar ve programın gerçek başlangıç tarihi birlikte yazılır: yarım kalan kurulum "güncel" sayılmaz
  // Veritabanı uzaktayken varsayılan 5 saniye yetmeyebilir
  await prisma.$transaction(async (tx) => {
    await tx.program.deleteMany({ where: { userId, id: { not: programId } } });
    await tx.mealEntry.deleteMany({ where: { userId } });
    await tx.activityLog.deleteMany({ where: { userId } });
    await tx.bodyMeasurement.deleteMany({ where: { userId } });
    await tx.favoriteFood.deleteMany({ where: { userId } });
    await tx.workoutLog.createMany({ data: workouts.map((w) => w.log) });
    await tx.workoutLogExercise.createMany({ data: workouts.flatMap((w) => w.exercises) });
    await tx.mealEntry.createMany({ data: meals });
    await tx.activityLog.createMany({
      data: WALKS.map(([day, durationMin]) => ({
        userId,
        date: date(day),
        activity: "WALKING",
        durationMin,
        met: ACTIVITIES.WALKING,
        weightKg: weightOn(day),
        kcalBurned: estimateActivityKcal(ACTIVITIES.WALKING, weightOn(day), durationMin),
      })),
    });
    await tx.bodyMeasurement.createMany({
      data: MEASURED_ON.map((day, i) => ({
        userId,
        date: date(day),
        waistCm: 96 - i * 1.4,
        hipCm: 103 - i * 0.8,
        chestCm: 104 - i * 0.3,
        armCm: 34 + i * 0.3,
        thighCm: 59 - i * 0.4,
      })),
    });
    await tx.favoriteFood.createMany({ data: favorites.map((foodId) => ({ userId, foodId })) });
    await tx.program.update({
      where: { id: programId },
      data: {
        startDate: date(PROGRAM_START),
        endDate: new Date(program.endDate.getTime() + PROGRAM_START * DAY_MS),
        createdAt: new Date(Date.now() + PROGRAM_START * DAY_MS),
      },
    });
  }, { timeout: 30_000 });
}
