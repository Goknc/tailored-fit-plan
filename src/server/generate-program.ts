import { prisma } from "@/lib/prisma";
import { ageOn } from "@/domain/profile/onboarding-schema";
import { canChooseWeightGain, canChooseWeightLoss } from "@/domain/profile/bmi";
import { calculateNutritionPlan } from "@/domain/nutrition/calculate";
import { resolveSplit } from "@/domain/training/split";
import { buildProgramDays } from "@/domain/training/week-layout";
import { MAX_PER_MUSCLE, MAX_PER_MUSCLE_RULES, selectCandidates } from "@/domain/training/candidates";
import type { Limitation } from "@/domain/training/suitability";
import { LIMITATIONS } from "@/domain/profile/enums";
import { excludedExerciseIds } from "@/server/exercise-swap";
import { loadMealCandidates, planMenus, type PlannedMenus } from "@/server/meal-plan";
import { planWorkoutDays } from "@/domain/planner/workout";
import { planMenusByRules } from "@/domain/planner/meals";
import { planSoftDays } from "@/domain/planner/soft-workout";
import { SOFT_CATEGORY, softStyle } from "@/domain/training/soft-exercises";
import { dietExplanation, kcalNote, proteinNote, softWorkoutExplanation, workoutExplanation } from "@/domain/planner/explain";
import { menuTotals, slotToMeal } from "@/domain/nutrition/meal-plan";
import { createAiProvider } from "@/ai";
import {
  AiResponseError,
  assignRefs,
  buildWorkoutMessages,
  exerciseCountLimits,
  parseWorkoutResponse,
  type PlanDayInput,
  type ValidatedPlan,
  WORKOUT_JSON_SCHEMA,
} from "@/ai/workout-plan";
import { toDbDate, todayIn } from "@/domain/date";

const PROGRAM_LENGTH_DAYS = 28;
/** Geçersiz cevapta yeniden deneme; ret nedeni bir sonraki denemede AI'a bildirilir */
const MAX_ATTEMPTS = 3;
/** Kurallı motorla üretilen programın kayıttaki sağlayıcı bilgisi */
const RULES_ENGINE = { name: "rules", model: "tailoredfit-planner-v1" };

export class ProfileIncompleteError extends Error {}
/** Son 24 saatte bir kullanıcının oluşturabileceği program sayısı */
export const DAILY_PROGRAM_LIMIT = 10;
export class ProgramLimitError extends Error {}
/** Aynı kullanıcının önceki isteği bu sunucuda hâlâ sürüyor */
export class AlreadyGeneratingError extends Error {}

const recentPrograms = (db: Pick<typeof prisma, "program">, userId: string) =>
  db.program.count({ where: { userId, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });

const generating = new Set<string>();
/** Pasif: kod duruyor ama hiçbir ayarla açılmaz */
const AI_ENGINE_ENABLED = false as boolean;

/**
 * Programı günlük sınır içinde ve kullanıcı başına tek seferde üretir.
 * Yapay zeka ile seçim kapalı: arayüz ve aydınlatma metni verinin yapay zekaya gitmediğini söylüyor.
 * Açılacaksa önce o metinler ve yurt dışı aktarım onayı geri gelmeli.
 */
export async function generateProgram(userId: string) {
  if (generating.has(userId)) throw new AlreadyGeneratingError();
  generating.add(userId);
  try {
    if ((await recentPrograms(prisma, userId)) >= DAILY_PROGRAM_LIMIT) throw new ProgramLimitError();
    return await createProgram(userId, AI_ENGINE_ENABLED);
  } finally {
    generating.delete(userId);
  }
}

/** VKİ 18.5 altındayken kilo verme hedefiyle program istenirse */
export class WeightLossBlockedError extends Error {}
/** VKİ 25 ve üzerindeyken kilo alma hedefiyle program istenirse */
export class WeightGainBlockedError extends Error {}

async function createProgram(userId: string, useAi: boolean) {
  const profile = await prisma.profile.findUnique({ where: { userId } });
  const weight = await prisma.weightEntry.findFirst({
    where: { userId },
    orderBy: { date: "desc" },
  });
  if (!profile || !weight) throw new ProfileIncompleteError();
  // Onboarding'deki kontrolün sunucu tarafı: kural eklenmeden önce kaydedilmiş
  // profiller ve sonradan değişen kilo da bu kapıdan geçer.
  if (profile.goal === "LOSE" && !canChooseWeightLoss(Number(weight.weightKg), profile.heightCm)) {
    throw new WeightLossBlockedError();
  }
  if (profile.goal === "GAIN" && !canChooseWeightGain(Number(weight.weightKg), profile.heightCm)) {
    throw new WeightGainBlockedError();
  }

  // Ev tipi hafif program seçildiyse antrenman ayrı bir hareket havuzundan kurulur
  const soft = softStyle(profile.limitations) !== null;

  // 1. Hesaplamalar (kod)
  const input = {
    sex: profile.sex,
    age: ageOn(profile.birthDate.toISOString().slice(0, 10)),
    heightCm: profile.heightCm,
    weightKg: Number(weight.weightKg),
    activityLevel: profile.activityLevel,
    daysPerWeek: profile.daysPerWeek,
    goal: profile.goal,
    pace: profile.pace,
    softTraining: soft,
    lowCarb: profile.dietPrefs.includes("LOW_CARB"),
  };
  const nutrition = calculateNutritionPlan(input, profile.kcalAdjustment);
  const { split, adjusted } = soft
    ? { split: "FULL_BODY" as const, adjusted: false }
    : resolveSplit(profile.splitType, profile.daysPerWeek, profile.experience, profile.trainingEnv);

  // 2. İskelet ve adaylar (kod); kullanıcının "bir daha önerme" dedikleri aday olmaz
  const excludedIds = await excludedExerciseIds(userId);
  const catalog = await prisma.exercise.findMany({
    where: { category: soft ? SOFT_CATEGORY : "strength" },
    select: {
      id: true,
      externalId: true,
      nameEn: true,
      level: true,
      mechanic: true,
      equipment: true,
      primaryMuscles: true,
    },
  });
  const limitations = profile.limitations.filter((l): l is Limitation => (LIMITATIONS as readonly string[]).includes(l));
  // Bölüm haftaya oturmuyorsa ek gün haftadan haftaya döner; ikinci kez gelen türler için B varyantı da üretilir
  const softDays = soft ? planSoftDays(catalog, limitations, profile.daysPerWeek, excludedIds) : null;
  if (softDays?.some((d) => d.exercises.length === 0)) throw new Error("Hafif program için hareket bulunamadı. Hareketler veritabanına yüklenmemiş olabilir");
  const days: PlanDayInput[] = soft ? [] : buildProgramDays(split, profile.daysPerWeek).map((t, i) => ({
    dayIndex: i + 1,
    key: t.key,
    focus: t.focus,
    candidates: selectCandidates(catalog, t, profile.trainingEnv, profile.experience, excludedIds, limitations, useAi ? MAX_PER_MUSCLE : MAX_PER_MUSCLE_RULES),
  }));

  // 3. Hareket ve besin seçimi: kurallı motor (yapay zeka seçeneği kapalı)
  const refs = assignRefs(days);
  const limits = exerciseCountLimits(profile.experience, limitations.includes("GENTLE"));
  const explainProfile = {
    goal: profile.goal,
    experience: profile.experience,
    trainingEnv: profile.trainingEnv,
    daysPerWeek: profile.daysPerWeek,
    split,
    limitations,
    dayKeys: days.map((d) => d.key),
    dietPrefs: profile.dietPrefs,
    mealsPerDay: profile.mealsPerDay,
  };
  const dietProfile = {
    sex: profile.sex,
    age: input.age,
    goal: profile.goal,
    dietPrefs: profile.dietPrefs,
    excludedFoods: profile.excludedFoods,
    mealsPerDay: profile.mealsPerDay,
    portionStyle: profile.portionStyle,
    targetKcal: nutrition.targetKcal,
    proteinG: nutrition.proteinG,
    carbG: nutrition.carbG,
    fatG: nutrition.fatG,
  };

  /** Kurallı motor: yapay zeka olmadan, anında ve her seferinde plan üretir */
  async function planByRules(): Promise<{ workout: ValidatedPlan; menus: PlannedMenus }> {
    const workoutDays = softDays ?? planWorkoutDays(days, { goal: profile!.goal, experience: profile!.experience, limitations }, limits);
    const candidates = await loadMealCandidates(profile!.dietPrefs, profile!.excludedFoods);
    const planned = planMenusByRules(candidates, dietProfile);
    const totals = planned.map(menuTotals);
    const notes = [
      kcalNote(totals.map((t) => t.kcal), nutrition.targetKcal),
      proteinNote(totals.map((t) => t.proteinG), nutrition.proteinG, profile!.dietPrefs),
    ];
    return {
      workout: { explanation: soft ? softWorkoutExplanation(explainProfile) : workoutExplanation(explainProfile), days: workoutDays },
      menus: { explanation: [dietExplanation(explainProfile), ...notes].filter(Boolean).join("\n\n"), menus: planned },
    };
  }

  /** Yapay zeka ile plan (AI_ENGINE_ENABLED, şu an kapalı). Başarısız olursa kurallı motora dönülür */
  async function planByAi(): Promise<{ workout: ValidatedPlan; menus: PlannedMenus; provider: { name: string; model: string } }> {
    const provider = createAiProvider();
    const messages = buildWorkoutMessages(
      {
        sex: profile!.sex,
        age: input.age,
        goal: profile!.goal,
        experience: profile!.experience,
        trainingEnv: profile!.trainingEnv,
        daysPerWeek: profile!.daysPerWeek,
        limitations,
        split,
        targetKcal: nutrition.targetKcal,
        proteinG: nutrition.proteinG,
        carbG: nutrition.carbG,
        fatG: nutrition.fatG,
        expectedWeeklyChangeKg: nutrition.expectedWeeklyChangeKg,
      },
      days,
      refs,
      limits,
    );
    let lastError: unknown = null;
    let workout: ValidatedPlan | null = null;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS && !workout; attempt++) {
      try {
        const attemptMessages =
          lastError instanceof AiResponseError
            ? [
                ...messages,
                {
                  role: "user" as const,
                  content: `Your previous answer was rejected: ${lastError.message}. Return a corrected, complete JSON that follows every rule.`,
                },
              ]
            : messages;
        workout = parseWorkoutResponse(
          await provider.completeJson(attemptMessages, { jsonSchema: WORKOUT_JSON_SCHEMA }),
          days,
          refs,
          limits,
        );
      } catch (error) {
        if (!(error instanceof AiResponseError)) throw error;
        console.warn(`AI cevabı geçersiz (deneme ${attempt}):`, error.message);
        lastError = error;
      }
    }
    if (!workout) throw lastError;
    const menus = await planMenus(provider, dietProfile);
    return { workout, menus, provider: { name: provider.name, model: provider.model } };
  }

  let plan: { workout: ValidatedPlan; menus: PlannedMenus; provider: { name: string; model: string } };
  if (useAi && !soft) {
    try {
      plan = await planByAi();
    } catch (error) {
      console.warn("AI ile program üretilemedi, kurallı motora geçiliyor:", (error as Error).message);
      plan = { ...(await planByRules()), provider: RULES_ENGINE };
    }
  } else {
    plan = { ...(await planByRules()), provider: RULES_ENGINE };
  }
  const { workout: validPlan, menus } = plan;

  // 5. Kaydet: eski aktif program arşive, yenisi aktif
  const startDate = toDbDate(todayIn());
  const endDate = new Date(startDate);
  endDate.setUTCDate(endDate.getUTCDate() + PROGRAM_LENGTH_DAYS - 1);

  return prisma.$transaction(async (tx) => {
    // Başka sunucuda eş zamanlı istek varsa sırayla kaydedilir; sınır aşılmaz, iki aktif program kalmaz
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
    if ((await recentPrograms(tx, userId)) >= DAILY_PROGRAM_LIMIT) throw new ProgramLimitError();
    await tx.program.updateMany({
      where: { userId, status: "ACTIVE" },
      data: { status: "ARCHIVED" },
    });

    return tx.program.create({
      data: {
        userId,
        startDate,
        endDate,
        ...nutrition,
        kcalAdjustment: profile.kcalAdjustment,
        splitType: split,
        splitAdjusted: adjusted,
        daysPerWeek: profile.daysPerWeek,
        aiExplanation: validPlan.explanation,
        dietExplanation: menus.explanation,
        aiProvider: plan.provider.name,
        aiModel: plan.provider.model,
        inputsSnapshot: {
          ...input,
          trainingEnv: profile.trainingEnv,
          daysPerWeek: profile.daysPerWeek,
          experience: profile.experience,
          splitRequested: profile.splitType,
          dietPrefs: profile.dietPrefs,
          mealsPerDay: profile.mealsPerDay,
        },
        workoutDays: {
          create: validPlan.days.map((d) => ({
            dayIndex: d.dayIndex,
            key: (softDays ?? days)[d.dayIndex - 1].key,
            exercises: {
              create: d.exercises.map((e, i) => ({ ...e, order: i + 1 })),
            },
          })),
        },
        menuDays: {
          create: menus.menus.map((items, i) => ({
            menuIndex: i + 1,
            items: {
              create: items.map((item, order) => ({
                ...slotToMeal(item.slot),
                foodId: item.food.id,
                servings: item.servings,
                order: order + 1,
              })),
            },
          })),
        },
      },
      select: { id: true },
    });
    // Veritabanı uzaktayken varsayılan 5 saniye yetmeyebilir
  }, { timeout: 20_000 });
}