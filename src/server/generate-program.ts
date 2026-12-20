import { prisma } from "@/lib/prisma";
import { ageOn } from "@/domain/profile/onboarding-schema";
import { canChooseWeightLoss } from "@/domain/profile/bmi";
import { calculateNutritionPlan } from "@/domain/nutrition/calculate";
import { resolveSplit } from "@/domain/training/split";
import { buildProgramDays } from "@/domain/training/week-layout";
import { selectCandidates } from "@/domain/training/candidates";
import type { Limitation } from "@/domain/training/suitability";
import { LIMITATIONS } from "@/domain/profile/enums";
import { excludedExerciseIds } from "@/server/exercise-swap";
import { planMenus } from "@/server/meal-plan";
import { slotToMeal } from "@/domain/nutrition/meal-plan";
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

const PROGRAM_LENGTH_DAYS = 28;
/** Geçersiz cevapta yeniden deneme; ret nedeni bir sonraki denemede AI'a bildirilir */
const MAX_ATTEMPTS = 3;

export class ProfileIncompleteError extends Error {}
/** VKİ 18.5 altındayken kilo verme hedefiyle program istenirse */
export class WeightLossBlockedError extends Error {}

export async function generateProgram(userId: string) {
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

  // 1. Hesaplamalar (kod)
  const input = {
    sex: profile.sex,
    age: ageOn(profile.birthDate.toISOString().slice(0, 10)),
    heightCm: profile.heightCm,
    weightKg: Number(weight.weightKg),
    activityLevel: profile.activityLevel,
    goal: profile.goal,
    pace: profile.pace,
  };
  const nutrition = calculateNutritionPlan(input, profile.kcalAdjustment);
  const { split, adjusted } = resolveSplit(
    profile.splitType,
    profile.daysPerWeek,
    profile.experience,
  );

  // 2. İskelet ve adaylar (kod); kullanıcının "bir daha önerme" dedikleri aday olmaz
  const excludedIds = await excludedExerciseIds(userId);
  const catalog = await prisma.exercise.findMany({
    where: { category: "strength" },
    select: {
      id: true,
      nameEn: true,
      level: true,
      mechanic: true,
      equipment: true,
      primaryMuscles: true,
    },
  });
  const limitations = profile.limitations.filter((l): l is Limitation => (LIMITATIONS as readonly string[]).includes(l));
  // Bölüm haftaya oturmuyorsa ek gün haftadan haftaya döner; ikinci kez gelen türler için B varyantı da üretilir
  const days: PlanDayInput[] = buildProgramDays(split, profile.daysPerWeek).map((t, i) => ({
    dayIndex: i + 1,
    key: t.key,
    focus: t.focus,
    candidates: selectCandidates(catalog, t, profile.trainingEnv, profile.experience, excludedIds, limitations),
  }));

  // 3. Hareket seçimi ve açıklama (AI), doğrulamayla birlikte
  const refs = assignRefs(days);
  const limits = exerciseCountLimits(profile.experience, limitations.includes("GENTLE"));
  const messages = buildWorkoutMessages(
    {
      sex: profile.sex,
      age: input.age,
      goal: profile.goal,
      experience: profile.experience,
      trainingEnv: profile.trainingEnv,
      daysPerWeek: profile.daysPerWeek,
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

  const provider = createAiProvider();
  async function planWorkout(): Promise<ValidatedPlan> {
    let lastError: unknown = null;
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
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
        return parseWorkoutResponse(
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
    throw lastError;
  }

  // 4. Örnek menüler (AI besin seçer, kod porsiyonlar). Sağlayıcının dakikalık token
  // sınırı düşük olduğu için antrenmandan sonra, sırayla istenir.
  const validPlan = await planWorkout();
  const menus = await planMenus(provider, {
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
  });

  // 5. Kaydet: eski aktif program arşive, yenisi aktif
  const startDate = new Date(new Date().toISOString().slice(0, 10));
  const endDate = new Date(startDate);
  endDate.setUTCDate(endDate.getUTCDate() + PROGRAM_LENGTH_DAYS - 1);

  return prisma.$transaction(async (tx) => {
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
        aiProvider: provider.name,
        aiModel: provider.model,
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
            key: days[d.dayIndex - 1].key,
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
  });
}