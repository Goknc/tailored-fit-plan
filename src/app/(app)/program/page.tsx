import type { Metadata } from "next";
import Link from "next/link";
import { CalendarRange, Dumbbell, Flame, Scale } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { todayIn } from "@/domain/date";
import { repsNote, repsText } from "@/domain/training/soft-exercises";
import { estimateDayMinutes, formatReps, formatSignedKcal, formatSignedKg, PROGRAM_WEEKS, programTypeLabel, programWeek } from "@/domain/training/program-view";
import { dayVariant, rotatesWeekly, weekDays } from "@/domain/training/week-layout";
import { getCycleReview } from "@/server/weight-cycle";
import { getGoalLimit } from "@/server/goal-limit";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { CycleCalendar, Page, StatTile, Tag, TextLink, TONE } from "@/components/kit/kit";
import { MEAL_TONES } from "@/components/meal-style";
import { normalizeExplanation } from "@/domain/explanation";
import { MuscleFigures, dayMuscles } from "@/components/muscle-map";
import { ExerciseDialog } from "./exercise-dialog";
import { ExerciseThumb } from "@/components/dashboard/exercise-thumb";
import { GoalLimitNotice } from "@/components/goal-limit-notice";
import { DisclaimerNote, MacroBar, PageHeader, Panel, SectionHeading } from "@/components/dashboard/ui";
import { buttonVariants } from "@/components/ui/button";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

export const metadata: Metadata = { title: tr.nav.overview };

const t = tr.program;
const n = t.nutrition;
const pg = t.page;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });


/** Programım: hedef özeti, hesap dökümü, 28 günlük döngü, antrenman günleri ve örnek menüler */
export default async function ProgramPage() {
  const user = await requireOnboardedUser();

  const today = todayIn();
  const [profile, program, review] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id }, select: { sex: true, goal: true } }),
    getActiveProgram(user.id),
    getCycleReview(user.id, today),
    // GoalLimitNotice aynı sonucu kullanır; sorgu sayfanın sonunu beklemez
    getGoalLimit(user.id),
  ]);
  const floorKcal = MIN_KCAL[profile.sex];

  if (!program) {
    return (
      <Page>
        <PageHeader title={t.title} subtitle={t.empty} />
        <GoalLimitNotice userId={user.id} />
        <Panel className="max-w-xl space-y-4">
          <p className="text-sm text-muted-foreground">{n.floor(floorKcal)}</p>
          <div className="flex flex-wrap items-center gap-4">
            <GenerateProgramButton hasProgram={false} />
            <TextLink href="/settings">{t.editProfile}</TextLink>
          </div>
        </Panel>
      </Page>
    );
  }

  const programType = programTypeLabel(program, tr.enums.splitType, t.softType);
  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  // Bu haftanın antrenman günleri (ek gün haftadan haftaya dönebilir)
  const thisWeekDays = weekDays(program.workoutDays, program.daysPerWeek, week);
  const perWeek = thisWeekDays.length;
  const rotation = rotatesWeekly(program.workoutDays, program.daysPerWeek)
    ? t.rotation(
        t.dayKeys[thisWeekDays[perWeek - 1].key] ?? thisWeekDays[perWeek - 1].key,
        (() => {
          const next = weekDays(program.workoutDays, program.daysPerWeek, week + 1);
          return t.dayKeys[next[next.length - 1].key] ?? next[next.length - 1].key;
        })(),
      )
    : null;
  const cycleEnded = review?.programId === program.id && review.ended;
  // Döngü ayarı ayrı satırda gösterilir
  const diff = program.targetKcal - program.tdee - program.kcalAdjustment;
  const goalReason = profile.goal === "LOSE" ? n.reasonLose : profile.goal === "GAIN" ? n.reasonGain : profile.goal === "MUSCLE" ? n.reasonMuscle : n.reasonMaintain;
  const totalDays = PROGRAM_WEEKS * 7;
  const dayNumber = Math.min(totalDays, Math.max(1, Math.round((Date.parse(`${today}T00:00:00Z`) - program.startDate.getTime()) / 86_400_000) + 1));

  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      meal: item.meal,
      key: item.food.key,
      category: item.food.category,
      name: item.food.nameTr,
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    const total = sumMacros(rows.map((x) => x.macros));
    return {
      id: day.id,
      index: day.menuIndex,
      total,
      headline: dinnerMain(rows),
      meals: MEALS.map((meal) => {
        // Öğünün en kalorili besini öne çıkarılır, diğerleri sade listelenir
        const items = rows.filter((x) => x.meal === meal).toSorted((a, b) => b.macros.kcal - a.macros.kcal);
        return { meal, main: items[0]?.name ?? null, rest: items.slice(1).map((i) => i.name), kcal: Math.round(sumMacros(items.map((i) => i.macros)).kcal) };
      }),
    };
  });

  const calcRows: [string, string, boolean?][] = [
    [pg.formula.bmr, `${program.bmr} kcal`],
    [pg.formula.tdee, `${program.tdee} kcal`],
    [`${pg.formula.goal} (${goalReason})`, `${diff >= 0 ? "+" : "−"}${Math.abs(diff)} kcal`],
    ...(program.kcalAdjustment !== 0 ? ([[pg.formula.adjustment, `${formatSignedKcal(program.kcalAdjustment)} kcal`]] as [string, string][]) : []),
    [pg.formula.result, `${program.targetKcal} kcal`, true],
    [pg.formula.macros, pg.formula.macrosValue(program.proteinG, program.carbG, program.fatG)],
    [pg.formula.change, pg.formula.changeValue(formatSignedKg(Number(program.expectedWeeklyChangeKg)))],
    [pg.formula.floor, `${floorKcal} kcal`],
  ];

  return (
    <Page>
      <PageHeader
        eyebrow={`${pg.week(week, PROGRAM_WEEKS)} · ${dateFormat.format(program.startDate)} – ${dateFormat.format(program.endDate)}`}
        title={t.title}
        subtitle={pg.lead(perWeek, program.menuDays.length, programType)}
        actions={
          <>
            <Link href="/program/diet" className={buttonVariants({ variant: "outline" })}>
              {tr.nav.diet}
            </Link>
            <Link href="/program/training" className={buttonVariants({ variant: "outline" })}>
              {tr.nav.training}
            </Link>
            <Link href="/program/history" className={buttonVariants({ variant: "ghost" })}>
              {t.historyLink}
            </Link>
            {!cycleEnded && <GenerateProgramButton hasProgram inline />}
          </>
        }
      />

      <GoalLimitNotice userId={user.id} />

      {cycleEnded && review && (
        <CycleReview
          expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
          observedWeeklyChangeKg={review.observedWeeklyChangeKg}
          suggestion={review.suggestion}
          reviewed={review.reviewed}
        />
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile tone="green" icon={Flame} label={pg.target} value={`${program.targetKcal} kcal`} note={pg.formula.macrosValue(program.proteinG, program.carbG, program.fatG)} />
        <StatTile
          tone="blue"
          icon={Scale}
          label={t.overview.weeklyChange}
          value={`${formatSignedKg(Number(program.expectedWeeklyChangeKg))} kg`}
          note={goalReason}
        />
        <StatTile tone="amber" icon={Dumbbell} label={t.overview.training} value={t.overview.daysPerWeek(perWeek)} note={programType} />
        <StatTile
          tone="green"
          icon={CalendarRange}
          label={t.overview.cycle}
          value={`${dayNumber} / ${totalDays}`}
          note={t.overview.daysLeft(totalDays - dayNumber)}
          progress={dayNumber / totalDays}
        />
      </section>

      <section className="grid items-stretch gap-6 lg:grid-cols-2">
        <Panel title={pg.calc} id="calc-title">
          <dl className="divide-y text-sm">
            {calcRows.map(([label, value, strong]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className={strong ? "font-medium" : "text-muted-foreground"}>{label}</dt>
                <dd className={strong ? "font-semibold text-primary tabular-nums" : "text-right tabular-nums"}>{value}</dd>
              </div>
            ))}
          </dl>
          {program.clampedToFloor && <p className="mt-3 text-sm text-tone-amber-text">{n.clamped(floorKcal, Number(program.expectedWeeklyChangeKg) < 0)}</p>}
        </Panel>
        <Panel title={pg.cycle} id="cycle-title" className="flex flex-col">
          <CycleCalendar day={dayNumber} total={totalDays} weekLabel={pg.weekLabel} className="flex-1" />
          <p className="mt-3 text-sm text-muted-foreground">{pg.cycleNote(dayNumber, totalDays)}</p>
        </Panel>
      </section>

      {/* Antrenman günleri */}
      <section className="space-y-4">
        <SectionHeading action={<TextLink href="/program/training">{pg.seeTraining}</TextLink>}>{pg.training}</SectionHeading>
        {rotation && <p className="text-sm text-muted-foreground">{rotation}</p>}
        <div className="grid gap-4 md:grid-cols-2 min-[1800px]:grid-cols-4">
          {thisWeekDays.map((day) => (
            <article key={day.id} className="overflow-hidden rounded-xl border bg-card">
              <Link href="/program/training" className="relative block bg-muted/40 px-4 pt-10 pb-3">
                <Tag tone="dark" className="absolute top-3 left-3">
                  {t.day(day.slot)}
                </Tag>
                <MuscleFigures {...dayMuscles(day.exercises.map((e) => e.exercise))} height={150} />
              </Link>
              <div className="p-4">
                <h3 className="font-medium">
                  {t.dayKeys[day.key] ?? day.key}
                  {t.variant(dayVariant(program.workoutDays, day))}
                </h3>
                <p className="text-sm text-muted-foreground">{tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises, day.key))}</p>
                <ol className="mt-3 divide-y border-t text-sm sm:text-[0.9375rem]">
                  {day.exercises.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 py-2.5">
                      {/* Görsele veya ada tıklayınca hareket penceresi (video, anlatım) açılır */}
                      <ExerciseDialog
                        exerciseId={e.exerciseId}
                        name={e.exercise.nameTr ?? e.exercise.nameEn}
                        triggerClassName="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                        trigger={
                          <>
                            <ExerciseThumb image={e.exercise.images[0] ?? null} width={120} />
                            <span className="min-w-0 flex-1 font-medium leading-snug group-hover:underline">
                              {e.exercise.nameTr ?? e.exercise.nameEn}
                            </span>
                          </>
                        }
                      />
                      <span className="max-w-[45%] shrink-0 text-right text-muted-foreground tabular-nums">
                        {repsText(e.sets, formatReps(e.repsMin, e.repsMax), e.exercise.externalId)}
                        {repsNote(e.exercise.externalId) && <span className="block text-xs">{repsNote(e.exercise.externalId)}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Örnek menüler */}
      {menus.length > 0 && (
        <section className="space-y-4">
          <SectionHeading action={<TextLink href="/program/diet">{pg.editMenus}</TextLink>}>{pg.menus}</SectionHeading>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {menus.map((m) => (
              <Link
                key={m.id}
                href="/program/diet"
                className="group flex flex-col rounded-xl border bg-card p-5 transition-colors hover:border-primary"
              >
                {/* Başlık: menü numarası, akşamın ana yemeği, toplam kalori ve makro dağılımı */}
                <div className="flex items-start justify-between gap-3">
                  <span className="font-hero text-4xl leading-none text-primary">{String(m.index).padStart(2, "0")}</span>
                  <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground tabular-nums">
                    {Math.round(m.total.kcal)} kcal
                  </span>
                </div>
                <p className="mt-4 text-xs font-medium tracking-wide text-muted-foreground uppercase">{pg.tonight}</p>
                <h3 className="mt-1 text-xl leading-tight group-hover:text-primary">{m.headline ?? t.menus.menu(m.index)}</h3>
                <div className="mt-4">
                  <MacroBar proteinG={m.total.proteinG} carbG={m.total.carbG} fatG={m.total.fatG} />
                </div>
                <dl className="mt-5 space-y-3 border-t pt-4 text-sm">
                  {m.meals
                    .filter((meal) => meal.main)
                    .map((meal) => (
                      <div key={meal.meal} className="flex gap-3">
                        <span aria-hidden className="mt-1 w-1 shrink-0 self-stretch rounded-full" style={{ background: TONE[MEAL_TONES[meal.meal]] }} />
                        <div className="min-w-0 flex-1">
                          <dt className="flex justify-between gap-3 text-xs text-muted-foreground">
                            <span className="font-medium tracking-wide uppercase">{tr.log.meals[meal.meal]}</span>
                            <span className="tabular-nums">{meal.kcal} kcal</span>
                          </dt>
                          <dd className="mt-0.5 leading-snug">
                            <span className="font-semibold">{meal.main}</span>
                            {meal.rest.length > 0 && <span className="text-muted-foreground"> · {meal.rest.join(", ")}</span>}
                          </dd>
                        </div>
                      </div>
                    ))}
                </dl>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Panel title={t.why} id="why-title">
        {program.splitAdjusted && <p className="mb-3 text-sm font-medium">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
        <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{normalizeExplanation(program.aiExplanation)}</p>
        {!cycleEnded && (
          // Yeniden oluşturma: profil değiştiyse yeni program; vurgulu kutu içinde
          <div className="mt-6 flex flex-col gap-4 rounded-lg border bg-muted/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-medium">{t.regenerateTitle}</p>
              <p className="text-sm text-muted-foreground">
                {t.regenerateHint}
              </p>
            </div>
            <div className="sm:w-72 sm:shrink-0">
              <GenerateProgramButton hasProgram />
            </div>
          </div>
        )}
      </Panel>

      <DisclaimerNote />
    </Page>
  );
}

/** Ana yemek kategorileri: menü kartının başlığı akşam yemeğindeki ana yemektir */
const MAIN_DISH_CATEGORIES = new Set(["MEAT", "FISH", "LEGUME"]);

/** Menü kartı başlığı: akşam yemeğinin ana yemeği (et, balık, baklagil); yoksa akşamın en kalorili besini */
function dinnerMain(rows: { meal: string; name: string; category: string; macros: { kcal: number } }[]) {
  const dinner = rows.filter((r) => r.meal === "DINNER");
  const pick = dinner.find((r) => MAIN_DISH_CATEGORIES.has(r.category)) ?? dinner.toSorted((a, b) => b.macros.kcal - a.macros.kcal)[0];
  return pick?.name ?? null;
}
