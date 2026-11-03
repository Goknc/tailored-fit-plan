import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import {
  formatReps,
  formatSignedKcal,
  formatSignedKg,
  PROGRAM_WEEKS,
  programWeek,
} from "@/domain/training/program-view";
import { getCycleReview } from "@/server/weight-cycle";
import { nextGenerationAt } from "@/domain/program-limit";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";
import { SwapExercise } from "./swap-exercise";
import { ExerciseDialog } from "./exercise-dialog";
import { Menus } from "./menus";

const t = tr.program;
const n = t.nutrition;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

function DisclaimerBand() {
  return (
    <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      {tr.common.disclaimerBand}
    </p>
  );
}

function MacroStat({ label, grams }: { label: string; grams: number }) {
  return (
    <div className="rounded-lg bg-neutral-100 p-2 text-center">
      <div className="text-xs text-neutral-600">{label}</div>
      <div className="font-semibold">{n.grams(grams)}</div>
    </div>
  );
}

export default async function ProgramPage() {
  const user = await requireOnboardedUser();

  const today = todayIn();
  const [profile, program, review] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id }, select: { sex: true } }),
    prisma.program.findFirst({
      where: { userId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      include: {
        workoutDays: {
          orderBy: { dayIndex: "asc" },
          include: {
            exercises: {
              orderBy: { order: "asc" },
              include: { exercise: { select: { nameEn: true, nameTr: true } } },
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
                    nameTr: true,
                    servingUnit: true,
                    servingGrams: true,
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
    }),
    getCycleReview(user.id, today),
  ]);
  const floorKcal = MIN_KCAL[profile.sex];

  if (!program) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-6">
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <DisclaimerBand />
        <p>{t.empty}</p>
        <p className="text-sm text-neutral-600">{n.floor(floorKcal)}</p>
        <Link href="/settings" className="block text-sm underline">
          {t.editProfile}
        </Link>
        <GenerateProgramButton hasProgram={false} />
      </main>
    );
  }

  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  const cycleEnded = review?.programId === program.id && review.ended;
  // Arşivdekiler dahil en son oluşturulan program; aktif program her zaman en yenisi
  const availableAt = nextGenerationAt(program.createdAt, new Date());

  return (
    <main className="mx-auto max-w-md space-y-6 p-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <p className="text-sm text-neutral-600">
          {t.week(week, PROGRAM_WEEKS)} ·{" "}
          {t.dateRange(dateFormat.format(program.startDate), dateFormat.format(program.endDate))}
        </p>
        <div className="flex gap-4 text-sm">
          <Link href="/settings" className="underline">
            {t.editProfile}
          </Link>
          <Link href="/program/history" className="underline">
            {t.historyLink}
          </Link>
        </div>
      </header>

      <DisclaimerBand />

      {cycleEnded && review && (
        <CycleReview
          expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
          observedWeeklyChangeKg={review.observedWeeklyChangeKg}
          suggestion={review.suggestion}
          reviewed={review.reviewed}
        />
      )}

      <section aria-labelledby="nutrition-title" className="space-y-3 rounded-xl border p-4">
        <h2 id="nutrition-title" className="font-semibold">{n.title}</h2>
        <p className="text-3xl font-bold">
          {program.targetKcal} <span className="text-base font-normal">{n.kcal}</span>
        </p>
        <div className="grid grid-cols-3 gap-2">
          <MacroStat label={n.protein} grams={program.proteinG} />
          <MacroStat label={n.carb} grams={program.carbG} />
          <MacroStat label={n.fat} grams={program.fatG} />
        </div>
        <div className="space-y-1 text-sm text-neutral-600">
          <p>{n.weeklyChange(formatSignedKg(Number(program.expectedWeeklyChangeKg)))}</p>
          <p>{n.tdee(program.bmr, program.tdee)}</p>
          {program.kcalAdjustment !== 0 && (
            <p>{n.adjustment(formatSignedKcal(program.kcalAdjustment))}</p>
          )}
          <p>
            {n.floor(floorKcal)}. {n.floorHint}
          </p>
        </div>
        {program.clampedToFloor && (
          <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
            {n.clamped(floorKcal)}
          </p>
        )}
      </section>

      <section aria-labelledby="why-title" className="space-y-2">
        <h2 id="why-title" className="font-semibold">{t.why}</h2>
        {program.splitAdjusted && (
          <p className="text-sm text-neutral-600">
            {t.splitAdjusted(tr.enums.splitType[program.splitType])}
          </p>
        )}
        <p className="whitespace-pre-line">{program.aiExplanation}</p>
      </section>

      {program.menuDays.length > 0 ? (
        <Menus
          explanation={program.dietExplanation}
          days={program.menuDays.map((d) => ({
            ...d,
            items: d.items.map((i) => ({ ...i, servings: Number(i.servings) })),
          }))}
        />
      ) : (
        <section aria-labelledby="menus-title" className="space-y-2">
          <h2 id="menus-title" className="font-semibold">{t.menus.title}</h2>
          <p className="text-sm text-neutral-600">{t.menus.none}</p>
        </section>
      )}

      <section aria-labelledby="training-title" className="space-y-3">
        <h2 id="training-title" className="font-semibold">
          {t.training} · {tr.enums.splitType[program.splitType]}
        </h2>
        {program.workoutDays.map((day) => (
          <article key={day.id} className="rounded-xl border p-4">
            <h3 className="mb-2 font-medium">
              {t.day(day.dayIndex)} · {t.dayKeys[day.key] ?? day.key}
            </h3>
            <ol className="space-y-2">
              {day.exercises.map((we) => (
                <li key={we.id}>
                  <div className="flex flex-col">
                    <ExerciseDialog
                      exerciseId={we.exerciseId}
                      name={we.exercise.nameTr ?? we.exercise.nameEn}
                    />
                    <span className="text-sm text-neutral-600">
                      {t.setsReps(we.sets, formatReps(we.repsMin, we.repsMax))} ·{" "}
                      {t.rest(we.restSec)}
                    </span>
                  </div>
                  <SwapExercise key={we.exerciseId} workoutExerciseId={we.id} />
                </li>
              ))}
            </ol>
          </article>
        ))}
      </section>

      {!cycleEnded &&
        (availableAt ? (
          <p className="text-sm text-neutral-600">
            {t.regenerateAvailableAt(availableAtFormat.format(availableAt))}
          </p>
        ) : (
          <GenerateProgramButton hasProgram />
        ))}
    </main>
  );
}
