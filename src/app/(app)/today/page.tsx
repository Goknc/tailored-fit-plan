import Link from "next/link";
import { Beef, Dumbbell, Flame, Plus, Scale } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { formatDayMonth, fromDbDate, todayIn } from "@/domain/date";
import { PROGRAM_WEEKS, estimateDayMinutes, programWeek } from "@/domain/training/program-view";
import { datesInRange } from "@/domain/progress";
import { needsWeighIn } from "@/domain/weight";
import { getLastWeight } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { getDayLog } from "@/server/meal-log";
import { getProgress } from "@/server/progress";
import { buttonVariants } from "@/components/ui/button";
import { KcalRing, MACRO_COLORS, MacroProgress, Panel, StatCard } from "@/components/dashboard/ui";
import { MemphisHero, MemphisPage, NumberBadge, SHAPE_CLASSES } from "@/components/memphis/memphis";
import { WeightTrendChart } from "@/components/dashboard/weight-trend-chart";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const TREND_DAYS = 30;

export default async function DashboardPage() {
  const user = await requireOnboardedUser();
  const today = todayIn();

  const [last, program, dayLog, progress] = await Promise.all([
    getLastWeight(user.id),
    getActiveProgram(user.id),
    getDayLog(user.id, today),
    getProgress(user.id, datesInRange(today, TREND_DAYS)),
  ]);

  const cycleEnded = program !== null && today > fromDbDate(program.endDate);
  const week = program ? programWeek(program.startDate, new Date(`${today}T00:00:00Z`)) : null;
  const eaten = Math.round(dayLog.total.kcal);
  const target = program?.targetKcal ?? null;
  const weights = progress.days.flatMap((day) => (day.weightKg === null ? [] : [{ date: day.date, weightKg: day.weightKg }]));
  const workouts7 = progress.days.slice(-7).reduce((sum, day) => sum + day.workouts, 0);
  const trainingDays = program?.workoutDays.length ?? 0;

  return (
    <MemphisPage>
      <MemphisHero
        kicker={week ? d.memphis.kicker(week, PROGRAM_WEEKS) : d.memphis.kickerNone}
        title={d.memphis.title(user.name)}
        subtitle={
          !target
            ? d.memphis.noProgram
            : eaten === 0
              ? d.memphis.empty
              : eaten > target
                ? d.memphis.over(eaten - target)
                : d.memphis.left(target - eaten)
        }
        aside={
          <NumberBadge
            value={target ? Math.abs(target - eaten) : eaten}
            label={!target ? d.memphis.none_ : eaten > target ? d.memphis.over_ : d.memphis.left_}
          />
        }
        actions={
          <>
            <Link href="/log" className={buttonVariants({ size: "lg" })}>
              <Plus /> {d.addFood}
            </Link>
            <Link href="/workout" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "bg-white!")}>
              <Dumbbell /> {d.logWorkout}
            </Link>
          </>
        }
      />

      {cycleEnded && (
        <p role="status" className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
          {t.cycle.ended}{" "}
          <Link href="/program" className="font-medium underline">
            {t.cycle.endedLink}
          </Link>
        </p>
      )}

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          icon={Flame}
          label={d.stats.kcal}
          value={d.stats.kcalValue(eaten, target)}
          progress={target ? eaten / target : null}
        />
        <StatCard
          icon={Beef}
          label={d.stats.protein}
          value={d.stats.proteinValue(Math.round(dayLog.total.proteinG), program?.proteinG ?? null)}
          progress={program ? dayLog.total.proteinG / program.proteinG : null}
        />
        <StatCard
          icon={Scale}
          label={d.stats.weight}
          value={last ? `${last.weightKg.toFixed(1)} kg` : d.stats.weightNone}
          hint={last ? d.stats.weightHint(formatDayMonth(last.date)) : undefined}
        />
        <StatCard
          icon={Dumbbell}
          label={d.stats.workouts}
          value={trainingDays ? `${workouts7} / ${trainingDays}` : d.stats.workoutsValue(workouts7)}
          progress={trainingDays ? workouts7 / trainingDays : null}
        />
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel
          title={d.nutrition}
          id="nutrition-title"
          className="lg:col-span-2"
          action={
            <Link href="/log" className="text-sm text-primary hover:underline">
              {tr.nav.foodLog}
            </Link>
          }
        >
          {program ? (
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              <div className="flex flex-col items-center gap-2">
                <KcalRing value={eaten} target={target} size={148} />
                <p className={cn("text-sm font-medium", target && eaten > target ? "text-amber-400" : "text-muted-foreground")}>
                  {d.remaining((target ?? 0) - eaten)}
                </p>
              </div>
              <div className="min-w-0 flex-1 space-y-4">
                <MacroProgress label={tr.macros.protein} value={dayLog.total.proteinG} target={program.proteinG} color={MACRO_COLORS.protein} />
                <MacroProgress label={tr.macros.carb} value={dayLog.total.carbG} target={program.carbG} color={MACRO_COLORS.carb} />
                <MacroProgress label={tr.macros.fat} value={dayLog.total.fatG} target={program.fatG} color={MACRO_COLORS.fat} />
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{d.noTarget}</p>
          )}
        </Panel>

        <WeighInCard
          due={needsWeighIn(last?.date ?? null, today)}
          last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel
          title={d.weightTrend}
          id="trend-title"
          className="lg:col-span-2"
          action={
            <Link href="/progress" className="text-sm text-primary hover:underline">
              {d.seeAll}
            </Link>
          }
        >
          {weights.length > 0 ? (
            <WeightTrendChart points={weights} />
          ) : (
            <p className="text-sm text-muted-foreground">{d.weightTrendEmpty}</p>
          )}
        </Panel>

        <Panel
          title={d.trainingDays}
          id="days-title"
          action={
            program && (
              <Link href="/program/training" className="text-sm text-primary hover:underline">
                {d.seeAll}
              </Link>
            )
          }
        >
          {program && program.workoutDays.length > 0 ? (
            <ul className="space-y-2">
              {program.workoutDays.map((day) => {
                return (
                  <li key={day.id}>
                    <Link
                      href="/program/training"
                      className="flex items-center gap-3 rounded-xl border bg-background/40 p-3 transition-colors hover:border-primary/40"
                    >
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center border-2 border-m-ink font-memphis text-base font-extrabold text-m-ink",
                          SHAPE_CLASSES[(day.dayIndex - 1) % SHAPE_CLASSES.length],
                        )}
                        aria-hidden
                      >
                        {day.dayIndex}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">
                          {tr.program.day(day.dayIndex)} · {tr.program.dayKeys[day.key] ?? day.key}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {d.exercisesCount(day.exercises.length)} ·{" "}
                          {tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises))}
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{d.trainingDaysEmpty}</p>
          )}
        </Panel>
      </div>
    </MemphisPage>
  );
}
