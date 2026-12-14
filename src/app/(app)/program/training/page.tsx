import Link from "next/link";
import { CalendarDays, Clock, Dumbbell, Layers } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveProgram } from "@/server/active-program";
import { estimateDayMinutes, formatReps, programWeek } from "@/domain/training/program-view";
import { dayVariant, rotatesWeekly, weekDays } from "@/domain/training/week-layout";
import { todayIn } from "@/domain/date";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { DetailDialog } from "@/components/dashboard/detail-dialog";
import { TONE_ORDER, Tag } from "@/components/kit/kit";
import { tr } from "@/i18n/tr";
import { ExerciseDialog, ExerciseMediaTrigger } from "../exercise-dialog";
import { SwapExercise } from "../swap-exercise";
import { MuscleFigures, dayMuscles, muscleLabel } from "@/components/muscle-map";
import { ExerciseThumb } from "@/components/dashboard/exercise-thumb";
import { NoProgram } from "../no-program";
import { normalizeExplanation } from "@/domain/explanation";

const t = tr.trainingPlan;
const p = tr.program;

export default async function TrainingPlanPage() {
  const user = await requireOnboardedUser();
  const program = await getActiveProgram(user.id);
  if (!program) return <NoProgram title={t.title} />;

  // Bu haftanın günleri; ek gün haftadan haftaya dönebilir
  const week = programWeek(program.startDate, new Date(`${todayIn()}T00:00:00Z`));
  const days = weekDays(program.workoutDays, program.daysPerWeek, week).map((day) => ({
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
      {rotatesWeekly(program.workoutDays, program.daysPerWeek) && (
        <p className="text-sm text-muted-foreground">
          {p.rotation(
            p.dayKeys[days[days.length - 1].key] ?? days[days.length - 1].key,
            (() => {
              const next = weekDays(program.workoutDays, program.daysPerWeek, week + 1);
              return p.dayKeys[next[next.length - 1].key] ?? next[next.length - 1].key;
            })(),
          )}
        </p>
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={CalendarDays} tone="blue" label={t.days} value={days.length} />
        <StatCard icon={Dumbbell} tone="green" label={t.exercises} value={totalExercises} />
        <StatCard icon={Layers} tone="amber" label={t.sets} value={weeklySets} />
        <StatCard icon={Clock} tone="blue" label={t.duration} value={t.durationValue(avgMinutes)} />
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {days.map((day, di) => {
          const ink = TONE_ORDER[di % TONE_ORDER.length];
          const name = `${p.dayKeys[day.key] ?? day.key}${p.variant(dayVariant(program.workoutDays, day))}`;
          return (
            <article key={day.id} className="rounded-xl flex flex-col overflow-hidden border bg-card">
              {/* Gün başlığı: çalışan bölgeyi gösteren figür, gün etiketi ve adı */}
              <div className="flex items-center gap-4 border-b bg-muted/40 p-5">
                <MuscleFigures {...dayMuscles(day.exercises.map((e) => e.exercise))} height={130} className="shrink-0" />
                <div className="min-w-0 space-y-1.5">
                  <Tag tone={ink}>{p.day(day.slot)}</Tag>
                  <h2 className="text-lg font-semibold tracking-tight">{name}</h2>
                  <p className="text-xs text-muted-foreground">{t.meta(day.exercises.length, day.sets, day.minutes)}</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-5">
                <ol className="divide-y text-sm">
                  {day.exercises.map((we) => (
                    <li key={we.id} className="flex items-center gap-3 py-2">
                      <ExerciseThumb image={we.exercise.images[0] ?? null} width={84} />
                      <span className="min-w-0 flex-1 font-medium leading-snug">{we.exercise.nameTr ?? we.exercise.nameEn}</span>
                      <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                        {we.sets} × {formatReps(we.repsMin, we.repsMax)}
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-auto grid grid-cols-2 gap-2 border-t pt-4">
                  <DetailDialog
                    id={`day-${day.id}`}
                    title={`${p.day(day.slot)} · ${name}`}
                    closeLabel={t.close}
                    trigger={t.detail}
                    size="wide"
                    footer={
                      <Link href="/workout" className={buttonVariants()}>
                        {t.logWorkout}
                      </Link>
                    }
                  >
                    <ol className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]">
                      {day.exercises.map((we, i) => {
                        const exerciseName = we.exercise.nameTr ?? we.exercise.nameEn;
                        return (
                          <li key={we.id} className="rounded-xl flex flex-col overflow-hidden border bg-card">
                            <div className="relative">
                              <ExerciseMediaTrigger exerciseId={we.exerciseId} name={exerciseName} image={we.exercise.images[0] ?? null} />
                              <span className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-full bg-black/70 text-sm font-semibold text-white">
                                {i + 1}
                              </span>
                            </div>
                            <div className="flex flex-1 flex-col gap-3 p-4">
                              <div>
                                <ExerciseDialog
                                  exerciseId={we.exerciseId}
                                  name={exerciseName}
                                  triggerClassName="text-left font-semibold hover:underline sm:text-base"
                                />
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {p.setsReps(we.sets, formatReps(we.repsMin, we.repsMax))} · {p.rest(we.restSec)}
                                </p>
                                {we.exercise.primaryMuscles.length > 0 && (
                                  // Çalışan kaslar: figürde koyu kırmızı ana, açık kırmızı yardımcı kaslar
                                  <div className="mt-3 flex items-center gap-3 rounded-lg bg-muted/40 p-2">
                                    <MuscleFigures
                                      primary={we.exercise.primaryMuscles}
                                      secondary={we.exercise.secondaryMuscles}
                                      height={96}
                                      className="shrink-0"
                                    />
                                    <p className="flex flex-wrap gap-1">
                                      {we.exercise.primaryMuscles.map((m) => (
                                        <span key={m} className="rounded-md bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-500/15 dark:text-red-300">
                                          {muscleLabel(m)}
                                        </span>
                                      ))}
                                    </p>
                                  </div>
                                )}
                              </div>
                              <div className="mt-auto border-t pt-3">
                                <SwapExercise key={we.exerciseId} workoutExerciseId={we.id} name={exerciseName} />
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
        <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{normalizeExplanation(program.aiExplanation)}</p>
      </Panel>
    </main>
  );
}
