import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import { estimateDayMinutes, formatReps, formatSignedKcal, formatSignedKg, PROGRAM_WEEKS, programWeek } from "@/domain/training/program-view";
import { getCycleReview } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { nextGenerationAt } from "@/domain/program-limit";
import { Figure, Poster, Row, SwissPage } from "@/components/swiss/swiss";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const s = t.swiss;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

/** Programım (Swiss): afiş, numaralı satırlarda hesap, zaman çizgisi, gün sütunları, menü sütunları */
export default async function ProgramPage() {
  const user = await requireOnboardedUser();

  const today = todayIn();
  const [profile, program, review] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id }, select: { sex: true, goal: true } }),
    getActiveProgram(user.id),
    getCycleReview(user.id, today),
  ]);
  const floorKcal = MIN_KCAL[profile.sex];

  if (!program) {
    return (
      <SwissPage>
        <h1 className="text-6xl font-extrabold tracking-tight">{t.title}</h1>
        <div className="mt-8 max-w-xl space-y-4">
          <p className="text-xl">{t.empty}</p>
          <p className="text-sm text-neutral-500">{n.floor(floorKcal)}</p>
          <Link href="/settings" className="font-semibold underline">
            {t.editProfile}
          </Link>
          <GenerateProgramButton hasProgram={false} />
        </div>
      </SwissPage>
    );
  }

  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  const cycleEnded = review?.programId === program.id && review.ended;
  const availableAt = nextGenerationAt(program.createdAt, new Date());
  const diff = program.targetKcal - program.tdee;
  const goalReason = profile.goal === "LOSE" ? n.reasonLose : profile.goal === "GAIN" ? n.reasonGain : n.reasonMaintain;
  const totalDays = PROGRAM_WEEKS * 7;
  const dayNumber = Math.min(totalDays, Math.max(1, Math.round((Date.parse(`${today}T00:00:00Z`) - program.startDate.getTime()) / 86_400_000) + 1));

  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      meal: item.meal,
      name: item.food.nameTr,
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    return {
      id: day.id,
      index: day.menuIndex,
      total: Math.round(sumMacros(rows.map((r) => r.macros)).kcal),
      meals: MEALS.map((meal) => {
        const items = rows.filter((r) => r.meal === meal);
        return { meal, names: items.map((i) => i.name), kcal: Math.round(sumMacros(items.map((i) => i.macros)).kcal) };
      }).filter((m) => m.names.length > 0),
    };
  });

  const calcRows: [string, string][] = [
    [s.calc.bmr, `${program.bmr} kcal`],
    [s.calc.tdee, `${program.tdee} kcal`],
    [goalReason, `${diff >= 0 ? "+" : "−"} ${Math.abs(diff)} kcal`],
    ...(program.kcalAdjustment !== 0 ? ([[s.calc.adjustment, `${formatSignedKcal(program.kcalAdjustment)} kcal`]] as [string, string][]) : []),
  ];

  return (
    <SwissPage>
      <Poster
        meta={[
          "GokoFit",
          `${dateFormat.format(program.startDate)} – ${dateFormat.format(program.endDate)}`,
          s.week(week, PROGRAM_WEEKS),
          tr.enums.splitType[program.splitType],
        ]}
        title={t.title}
        figure={program.targetKcal}
        figureLabel={s.figureLabel}
        lead={s.lead(program.workoutDays.length, program.menuDays.length)}
        links={[
          { href: "/program/diet", label: tr.nav.diet },
          { href: "/program/training", label: tr.nav.training },
          { href: "/settings", label: t.editProfile },
          { href: "/program/history", label: t.historyLink },
        ]}
      />

      <p className="border-t border-black py-4 text-sm text-neutral-600">{tr.common.disclaimerBand}</p>

      {cycleEnded && review && (
        <div className="border-t border-black py-6">
          <CycleReview
            expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
            observedWeeklyChangeKg={review.observedWeeklyChangeKg}
            suggestion={review.suggestion}
            reviewed={review.reviewed}
          />
        </div>
      )}

      <Row index="01" title={s.rows.calc}>
        <div className="grid grid-cols-9 gap-x-6 gap-y-8">
          <dl className="col-span-9 lg:col-span-5">
            {calcRows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 border-b border-neutral-200 py-2.5">
                <dt>{k}</dt>
                <dd className="font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-6 border-b-2 border-black py-3 text-xl font-bold">
              <dt>{s.calc.result}</dt>
              <dd className="text-swiss-red tabular-nums">{program.targetKcal} kcal</dd>
            </div>
            <p className="mt-3 text-sm text-neutral-500">{s.calc.note(formatSignedKg(Number(program.expectedWeeklyChangeKg)), floorKcal)}</p>
            {program.clampedToFloor && <p className="mt-3 border-l-4 border-swiss-red pl-3 text-sm">{n.clamped(floorKcal)}</p>}
          </dl>
          <div className="col-span-9 grid grid-cols-3 gap-x-6 lg:col-span-4">
            <Figure label={tr.macros.protein} value={program.proteinG} note="g" />
            <Figure label={tr.macros.carb} value={program.carbG} note="g" />
            <Figure label={tr.macros.fat} value={program.fatG} note="g" />
          </div>
        </div>
      </Row>

      <Row index="02" title={s.rows.cycle}>
        {/* Zaman çizgisi: 28 gün, bugüne kadar kırmızı; hafta sınırları altta */}
        <div className="relative h-10">
          <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-black" />
          <span aria-hidden className="absolute top-1/2 left-0 h-2 -translate-y-1/2 bg-swiss-red" style={{ width: `${(dayNumber / totalDays) * 100}%` }} />
          <span aria-hidden className="absolute top-0 size-10 -translate-x-1/2 rounded-full bg-swiss-red" style={{ left: `${(dayNumber / totalDays) * 100}%` }} />
        </div>
        <ol className="mt-4 grid grid-cols-4 gap-x-6">
          {Array.from({ length: PROGRAM_WEEKS }, (_, i) => (
            <li key={i} className={cn("border-t border-black pt-2", i + 1 === week && "border-t-4 border-swiss-red")}>
              <p className={cn("text-sm font-bold", i + 1 === week && "text-swiss-red")}>{s.weekLabel(i + 1)}</p>
              <p className="text-sm text-neutral-500">{s.weekNames[i]}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-neutral-500">{s.cycleNote(dayNumber, totalDays)}</p>
      </Row>

      <Row index="03" title={s.rows.training}>
        <div className="grid gap-x-6 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
          {program.workoutDays.map((day) => (
            <div key={day.id} className="border-t-2 border-black pt-3">
              <p className="text-sm font-bold text-swiss-red tabular-nums">{String(day.dayIndex).padStart(2, "0")}</p>
              <h3 className="text-2xl leading-tight font-bold tracking-tight">{t.dayKeys[day.key] ?? day.key}</h3>
              <p className="mb-3 text-sm text-neutral-500">{tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}</p>
              <ol className="divide-y divide-neutral-200 text-sm">
                {day.exercises.map((e, i) => (
                  <li key={e.id} className="grid grid-cols-[1.75rem_1fr_auto] gap-2 py-1.5">
                    <span className="text-neutral-400 tabular-nums">{i + 1}</span>
                    <span>{e.exercise.nameTr ?? e.exercise.nameEn}</span>
                    <span className="text-neutral-500 tabular-nums">
                      {e.sets}×{formatReps(e.repsMin, e.repsMax)}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </Row>

      {menus.length > 0 && (
        <Row index="04" title={s.rows.menus}>
          <div className="grid gap-x-6 gap-y-10 lg:grid-cols-3">
            {menus.map((m) => (
              <div key={m.id} className="border-t-2 border-black pt-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-2xl font-bold tracking-tight">{t.menus.menu(m.index)}</h3>
                  <span className="text-sm font-bold text-swiss-red tabular-nums">{m.total} kcal</span>
                </div>
                <dl className="mt-3 divide-y divide-neutral-200 text-sm">
                  {m.meals.map((meal) => (
                    <div key={meal.meal} className="py-2">
                      <div className="flex justify-between gap-4">
                        <dt className="font-semibold">{tr.log.meals[meal.meal]}</dt>
                        <dd className="tabular-nums">{meal.kcal} kcal</dd>
                      </div>
                      <dd className="text-neutral-500">{meal.names.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>
        </Row>
      )}

      <Row index={menus.length > 0 ? "05" : "04"} title={t.why}>
        {program.splitAdjusted && <p className="mb-2 text-sm font-semibold">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
        <p className="max-w-3xl text-xl leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
        <div className="mt-8">
          {!cycleEnded &&
            (availableAt ? (
              <p className="text-sm text-neutral-500">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
            ) : (
              <GenerateProgramButton hasProgram />
            ))}
        </div>
      </Row>
    </SwissPage>
  );
}
