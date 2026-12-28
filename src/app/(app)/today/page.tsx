import type { Metadata } from "next";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Activity, Dumbbell, Flame, Plus, Scale } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { formatDayMonth, fromDbDate, todayIn } from "@/domain/date";
import { PROGRAM_WEEKS, estimateDayMinutes, programWeek } from "@/domain/training/program-view";
import { dayVariant, weekDays } from "@/domain/training/week-layout";
import { datesInRange } from "@/domain/progress";
import { needsWeighIn } from "@/domain/weight";
import { getLastWeight } from "@/server/weight-cycle";
import { getGoalLimit } from "@/server/goal-limit";
import { getActiveProgram } from "@/server/active-program";
import { getDayLog } from "@/server/meal-log";
import { getProgress } from "@/server/progress";
import { getWeeklyMeasurementStatus } from "@/server/measurements";
import { Page, StatTile, Tag, TextLink } from "@/components/kit/kit";
import { MuscleFigures, dayMuscles } from "@/components/muscle-map";
import { KcalRing, MACRO_COLORS, MacroProgress, Notice, PageHeader, Panel, SectionHeading } from "@/components/dashboard/ui";
import { buttonVariants } from "@/components/ui/button";
import { WeightTrendChart } from "@/components/dashboard/weight-trend-chart";
import { GoalLimitNotice } from "@/components/goal-limit-notice";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";
import { MeasurementReminder } from "./measurement-reminder";
import { formatDecimal } from "@/domain/format";

export const metadata: Metadata = { title: tr.nav.dashboard };

const t = tr.today;
const d = tr.dashboard;
const h = d.home;
const TREND_DAYS = 30;

/** Panel: günün özeti (kalori, makrolar), tartı ve kilo trendi, antrenman günleri */
export default async function DashboardPage() {
  const user = await requireOnboardedUser();
  const today = todayIn();

  const [last, program, dayLog, progress, measure] = await Promise.all([
    getLastWeight(user.id),
    getActiveProgram(user.id),
    getDayLog(user.id, today),
    getProgress(user.id, datesInRange(today, TREND_DAYS)),
    getWeeklyMeasurementStatus(user.id, today),
    // GoalLimitNotice aynı sonucu kullanır; sorgu sayfanın sonunu beklemez
    getGoalLimit(user.id),
  ]);

  const cycleEnded = program !== null && today > fromDbDate(program.endDate);
  const week = program ? programWeek(program.startDate, new Date(`${today}T00:00:00Z`)) : null;
  const eaten = Math.round(dayLog.total.kcal);
  const target = program?.targetKcal ?? null;
  const over = target !== null && eaten > target;
  const workouts7 = progress.days.slice(-7).reduce((sum, day) => sum + day.workouts, 0);
  const weights = progress.days.flatMap((day) => (day.weightKg === null ? [] : [{ date: day.date, weightKg: day.weightKg }]));
  // Bu haftanın antrenman günleri (ek gün haftadan haftaya dönebilir)
  const thisWeekDays = program && week ? weekDays(program.workoutDays, program.daysPerWeek, week) : [];
  const trainingDays = thisWeekDays.length;
  const firstName = user.name.split(" ")[0];
  const protein = Math.round(dayLog.total.proteinG);

  return (
    <Page>
      <PageHeader
        title={h.greeting(firstName)}
        subtitle={week ? d.subtitleWeek(week, PROGRAM_WEEKS) : d.subtitleNoProgram}
        actions={
          <>
            <Link href="/log" className={buttonVariants()}>
              <Plus className="size-4" aria-hidden />
              {h.addFood}
            </Link>
            <Link href="/workout" className={buttonVariants({ variant: "outline" })}>
              <Activity className="size-4" aria-hidden />
              {h.logWorkout}
            </Link>
          </>
        }
      />

      <GoalLimitNotice userId={user.id} />

      {measure.due && <MeasurementReminder hasPrevious={measure.hasPrevious} />}

      {cycleEnded && (
        <Notice role="status">
          {t.cycle.ended}{" "}
          <Link href="/program" className="font-medium underline">
            {t.cycle.endedLink}
          </Link>
        </Notice>
      )}

      {/* Özet: dört kutu tek sırada */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile
          tone="green"
          icon={Flame}
          label={h.stats.eaten}
          value={eaten}
          note={target ? h.of(target, "kcal") : "kcal"}
          progress={target ? eaten / target : null}
        />
        <StatTile
          tone="blue"
          label={h.stats.protein}
          value={`${protein} g`}
          note={program ? h.of(program.proteinG, "g") : undefined}
          progress={program ? protein / program.proteinG : null}
        />
        <StatTile tone="blue" icon={Scale} label={h.stats.weight} value={last ? `${formatDecimal(last.weightKg)} kg` : "—"} note={last ? formatDayMonth(last.date) : h.noWeight} />
        <StatTile
          tone="amber"
          icon={Dumbbell}
          label={h.stats.workouts}
          value={trainingDays ? `${workouts7} / ${trainingDays}` : workouts7}
          note={h.last7}
          progress={trainingDays ? workouts7 / trainingDays : null}
        />
      </section>

      {/* Beslenme, tartı ve kilo trendi tek sırada: grafik de geniş alan alır */}
      <section className="grid items-stretch gap-6 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)_minmax(0,1.25fr)]">
        <Panel title={h.macros} id="macros-title" action={<TextLink href="/log">{tr.nav.foodLog}</TextLink>}>
          {program ? (
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center lg:flex-col lg:items-stretch">
              <div className="flex flex-col items-center gap-2">
                <KcalRing value={eaten} target={target} size={148} />
                <p className={cn("max-w-56 text-center text-sm", over ? "font-medium text-tone-amber-text" : "text-muted-foreground")}>
                  {!target ? h.noTarget : eaten === 0 ? h.empty : over ? h.over(eaten - target) : h.left(target - eaten)}
                </p>
              </div>
              <div className="min-w-0 flex-1 space-y-5">
                <MacroProgress label={tr.macros.protein} value={dayLog.total.proteinG} target={program.proteinG} color={MACRO_COLORS.protein} />
                <MacroProgress label={tr.macros.carb} value={dayLog.total.carbG} target={program.carbG} color={MACRO_COLORS.carb} />
                <MacroProgress label={tr.macros.fat} value={dayLog.total.fatG} target={program.fatG} color={MACRO_COLORS.fat} />
                <p className="text-xs text-muted-foreground">{h.macrosHint}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{d.noTarget}</p>
          )}
        </Panel>
        <WeighInCard
          due={needsWeighIn(last?.date ?? null, today)}
          last={last && { weightKg: formatDecimal(last.weightKg), date: formatDayMonth(last.date) }}
        />
        <Panel title={d.weightTrend} id="trend-title" className="lg:col-span-2 2xl:col-span-1" action={<TextLink href="/progress">{d.seeAll}</TextLink>}>
          {weights.length > 0 ? <WeightTrendChart points={weights} height={200} /> : <p className="text-sm text-muted-foreground">{d.weightTrendEmpty}</p>}
        </Panel>
      </section>

      {/* Antrenman günleri */}
      <section className="space-y-4">
        <SectionHeading action={program ? <TextLink href="/program/training">{tr.program.page.seeTraining}</TextLink> : undefined}>{h.days}</SectionHeading>
        {program && thisWeekDays.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {thisWeekDays.map((day) => (
              <Link key={day.id} href="/program/training" className="group overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md">
                {/* Günün çalıştırdığı bölge: aletlerdeki gibi vücut figürü */}
                <div className="relative bg-muted/40 px-4 pt-10 pb-3">
                  <Tag tone="dark" className="absolute top-3 left-3">
                    {tr.program.day(day.slot)}
                  </Tag>
                  <MuscleFigures {...dayMuscles(day.exercises.map((e) => e.exercise))} height={170} />
                </div>
                <div className="border-t p-4">
                  <p className="font-medium group-hover:text-primary">
                    {tr.program.dayKeys[day.key] ?? day.key}
                    {tr.program.variant(dayVariant(program.workoutDays, day))}
                  </p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {d.exercisesCount(day.exercises.length)} · {tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises, day.key))}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{d.trainingDaysEmpty}</p>
        )}
      </section>
    </Page>
  );
}
