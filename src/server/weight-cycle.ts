import { prisma } from "@/lib/prisma";
import { fromDbDate, toDbDate } from "@/domain/date";
import {
  actualCycleEnd,
  cycleWeights,
  isUnusualWeightChange,
  observedWeeklyChangeKg,
  suggestKcalAdjustment,
  type AdjustmentSuggestion,
} from "@/domain/weight";

export class CycleNotReviewableError extends Error {}

/** Önceki tartıya göre fark inandırıcı değil; kullanıcıdan onay istenir */
export class UnusualWeightChangeError extends Error {
  constructor(readonly previous: { date: string; weightKg: number }) {
    super("unusual_change");
  }
}

export async function getLastWeight(userId: string) {
  const last = await prisma.weightEntry.findFirst({
    where: { userId },
    orderBy: { date: "desc" },
    select: { date: true, weightKg: true },
  });
  return last && { date: fromDbDate(last.date), weightKg: Number(last.weightKg) };
}

/**
 * Fark olağandışıysa UnusualWeightChangeError atar. Önceki günlerin son tartısıyla karşılaştırır; öncesi
 * yoksa (kayıt olduğu gün) bugünkü tartıyla, böylece ilk gündeki yazım hatası da yakalanır.
 */
export async function assertPlausibleWeight(userId: string, today: string, weightKg: number) {
  const select = { date: true, weightKg: true } as const;
  const date = toDbDate(today);
  const before =
    (await prisma.weightEntry.findFirst({ where: { userId, date: { lt: date } }, orderBy: { date: "desc" }, select })) ??
    (await prisma.weightEntry.findFirst({ where: { userId, date }, select }));
  const previous = before && { date: fromDbDate(before.date), weightKg: Number(before.weightKg) };
  if (previous && isUnusualWeightChange(previous, weightKg, today)) throw new UnusualWeightChangeError(previous);
}

/**
 * Bugünün tartısını kaydeder; aynı gün tekrar girilirse üzerine yazar. Olağandışı farkı
 * kullanıcı onaylamadıkça kaydetmez.
 */
export async function saveTodayWeight(
  userId: string,
  today: string,
  { weightKg, confirmed }: { weightKg: number; confirmed: boolean },
) {
  const date = toDbDate(today);
  if (!confirmed) await assertPlausibleWeight(userId, today, weightKg);
  await prisma.weightEntry.upsert({
    where: { userId_date: { userId, date } },
    create: { userId, date, weightKg },
    update: { weightKg },
  });
}

/** Kullanıcının tartıları, eskiden yeniye (haftada bir girildiği için az sayıda) */
async function sortedWeights(userId: string) {
  const weights = await prisma.weightEntry.findMany({
    where: { userId },
    orderBy: { date: "asc" },
    select: { date: true, weightKg: true },
  });
  return weights.map((w) => ({ date: fromDbDate(w.date), weightKg: Number(w.weightKg) }));
}

export type CycleReview = {
  programId: string;
  endDate: string;
  ended: boolean;
  reviewed: boolean;
  expectedWeeklyChangeKg: number;
  /** Döngüdeki tartılar yetersizse null */
  observedWeeklyChangeKg: number | null;
  suggestion: AdjustmentSuggestion | null;
};

/** Aktif programın döngü durumu ve bitmişse kalori ayarı önerisi */
export async function getCycleReview(userId: string, today: string): Promise<CycleReview | null> {
  const [program, profile, points] = await Promise.all([
    prisma.program.findFirst({
      where: { userId, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.profile.findUniqueOrThrow({
      where: { userId },
      select: { sex: true, kcalAdjustment: true },
    }),
    sortedWeights(userId),
  ]);
  if (!program) return null;

  const endDate = fromDbDate(program.endDate);
  const expected = Number(program.expectedWeeklyChangeKg);
  const weights = cycleWeights(points, fromDbDate(program.startDate), endDate);
  const observed = observedWeeklyChangeKg(weights);

  return {
    programId: program.id,
    endDate,
    ended: today > endDate,
    reviewed: program.adjustmentReviewedAt !== null,
    expectedWeeklyChangeKg: expected,
    observedWeeklyChangeKg: observed,
    suggestion:
      observed === null
        ? null
        : suggestKcalAdjustment({
            expectedWeeklyChangeKg: expected,
            observedWeeklyChangeKg: observed,
            targetKcal: program.targetKcal,
            currentAdjustment: profile.kcalAdjustment,
            sex: profile.sex,
          }),
  };
}

/**
 * Döngü sonu önerisini kabul eder ya da geçer. Öneri istemciden alınmaz, burada yeniden
 * hesaplanır; kabul edilen ayar bir sonraki programın hesabına girer.
 */
export async function decideAdjustment(userId: string, today: string, accept: boolean) {
  const review = await getCycleReview(userId, today);
  if (!review || !review.ended || review.reviewed) throw new CycleNotReviewableError();
  const delta = accept && review.suggestion?.kind === "adjust" ? review.suggestion.deltaKcal : 0;

  await prisma.$transaction(async (tx) => {
    // Aynı anda iki istek gelirse yalnızca biri ayarı uygular
    const { count } = await tx.program.updateMany({
      where: { id: review.programId, adjustmentReviewedAt: null },
      data: { adjustmentReviewedAt: new Date() },
    });
    if (count === 0) throw new CycleNotReviewableError();
    if (delta !== 0) {
      await tx.profile.update({
        where: { userId },
        data: { kcalAdjustment: { increment: delta } },
      });
    }
  });
  return { deltaKcal: delta };
}

/** Tüm programlar (yeniden eskiye) ve her döngünün kilo seyri */
export async function getProgramHistory(userId: string) {
  const [programs, points] = await Promise.all([
    prisma.program.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        startDate: true,
        endDate: true,
        targetKcal: true,
        expectedWeeklyChangeKg: true,
        kcalAdjustment: true,
        splitType: true,
        workoutDays: { select: { key: true } },
      },
    }),
    sortedWeights(userId),
  ]);

  return programs.map((p, i) => {
    // Yeniden eskiye sıralı; bir öncekinin yerine geçen program listede hemen üstündedir
    const next = programs[i - 1];
    const endDate = fromDbDate(p.endDate);
    const end = actualCycleEnd(endDate, next ? fromDbDate(next.startDate) : null);
    const inCycle = cycleWeights(points, fromDbDate(p.startDate), end);
    return {
      ...p,
      endDate: toDbDate(end),
      replacedEarly: end < endDate,
      expectedWeeklyChangeKg: Number(p.expectedWeeklyChangeKg),
      startWeightKg: inCycle[0]?.weightKg ?? null,
      endWeightKg: inCycle.length >= 2 ? inCycle[inCycle.length - 1].weightKg : null,
      observedWeeklyChangeKg: observedWeeklyChangeKg(inCycle),
    };
  });
}
