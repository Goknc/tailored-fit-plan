import Link from "next/link";
import { CalendarDays, Clock, Dumbbell, Layers } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveProgram } from "@/server/active-program";
import { estimateDayMinutes, formatReps } from "@/domain/training/program-view";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { DetailDialog } from "@/components/dashboard/detail-dialog";
import { dayGradient } from "@/components/dashboard/day-style";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { ExerciseDialog, ExerciseMediaTrigger } from "../exercise-dialog";
import { SwapExercise } from "../swap-exercise";
import { NoProgram } from "../no-program";

const t = tr.trainingPlan;
const p = tr.program;

export default async function TrainingPlanPage() {
  const user = await requireOnboardedUser();
  const program = await getActiveProgram(user.id);
  if (!program) return <NoProgram title={t.title} />;

  const days = program.workoutDays.map((day) => ({
    ...day,
    minutes: estimateDayMinutes(day.exercises),
    sets: day.exercises.reduce((sum, e) => sum + e.sets, 0),
  }));
  const totalExercises = days.reduce((sum, d) => sum + d.exercises.length, 0);
  const weeklySets = days.reduce((sum, d) => sum + d.sets, 0);
  const avgMinutes = days.length ? Math.round(days.reduce((s, d) => s + d.minutes, 0) / days.length) : 0;
  const split = tr.enums.splitType[program.splitType];

  return (
    <main className="space-y-6">
      <PageHeader title={t.title} subtitle={t.subtitle(split, days.length)} />

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={CalendarDays} label={t.days} value={days.length} />
        <StatCard icon={Dumbbell} label={t.exercises} value={totalExercises} />
        <StatCard icon={Layers} label={t.sets} value={weeklySets} />
        <StatCard icon={Clock} label={t.duration} value={t.durationValue(avgMinutes)} />
      </section>

      <section className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {days.map((day) => {
          const gradient = dayGradient(day.key);
          const name = p.dayKeys[day.key] ?? day.key;
          return (
            <article key={day.id} className="overflow-hidden rounded-2xl border bg-card">
              <div className={cn("relative flex h-28 items-center justify-center bg-gradient-to-br ring-1 ring-white/5 ring-inset", gradient)}>
                <span aria-hidden className="font-condensed text-4xl tracking-wide text-white/90 uppercase">{name}</span>
                <span className="absolute top-3 left-3 rounded-md bg-black/30 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur">
                  {p.day(day.dayIndex)}
                </span>
              </div>
              <div className="space-y-4 p-5">
                <div>
                  <h2 className="font-hero text-lg font-semibold">{name}</h2>
                  <p className="text-sm text-muted-foreground">{t.meta(day.exercises.length, day.sets, day.minutes)}</p>
                </div>
                <ul className="space-y-1.5 text-sm">
                  {day.exercises.map((we) => (
                    <li key={we.id} className="flex items-baseline justify-between gap-3">
                      <span className="flex gap-2">
                        <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                        {we.exercise.nameTr ?? we.exercise.nameEn}
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {we.sets} × {formatReps(we.repsMin, we.repsMax)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="grid grid-cols-2 gap-2 border-t pt-4">
                  <DetailDialog
                    id={`day-${day.id}`}
                    title={`${p.day(day.dayIndex)} · ${name}`}
                    closeLabel={t.close}
                    trigger={t.detail}
                    size="wide"
                    footer={
                      <Link href="/workout" className={buttonVariants()}>
                        {t.logWorkout}
                      </Link>
                    }
                  >
                    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {day.exercises.map((we, i) => {
                        const exerciseName = we.exercise.nameTr ?? we.exercise.nameEn;
                        return (
                          <li key={we.id} className="flex flex-col overflow-hidden rounded-xl border bg-background/40">
                            <div className="relative">
                              <ExerciseMediaTrigger exerciseId={we.exerciseId} name={exerciseName} image={we.exercise.images[0] ?? null} />
                              <span className="absolute top-2 left-2 flex size-7 items-center justify-center rounded-lg bg-black/75 text-xs font-semibold text-white">
                                {i + 1}
                              </span>
                            </div>
                            <div className="flex flex-1 flex-col gap-3 p-4">
                              <div>
                                <ExerciseDialog
                                  exerciseId={we.exerciseId}
                                  name={exerciseName}
                                  triggerClassName="text-left font-semibold hover:text-primary sm:text-base"
                                />
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {p.setsReps(we.sets, formatReps(we.repsMin, we.repsMax))} · {p.rest(we.restSec)}
                                </p>
                              </div>
                              <div className="mt-auto border-t pt-3">
                                <SwapExercise key={we.exerciseId} workoutExerciseId={we.id} />
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </DetailDialog>
                  <Link href="/workout" className={buttonVariants()}>
                    {tr.dashboard.logWorkout}
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      <Panel title={p.why} id="why-title">
        <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">{program.aiExplanation}</p>
      </Panel>
    </main>
  );
}
