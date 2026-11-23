import Link from "next/link";
import { CalendarDays, Clock, Dumbbell, Layers } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { getActiveProgram } from "@/server/active-program";
import { estimateDayMinutes, formatReps } from "@/domain/training/program-view";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { DetailDialog } from "@/components/dashboard/detail-dialog";
import { INK, INK_ORDER, InkTag, ON_INK } from "@/components/riso/riso";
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
        <StatCard icon={CalendarDays} ink="blue" label={t.days} value={days.length} />
        <StatCard icon={Dumbbell} ink="pink" label={t.exercises} value={totalExercises} />
        <StatCard icon={Layers} ink="yellow" label={t.sets} value={weeklySets} />
        <StatCard icon={Clock} ink="blue" label={t.duration} value={t.durationValue(avgMinutes)} />
      </section>

      <section className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
        {days.map((day, di) => {
          const ink = INK_ORDER[di % INK_ORDER.length];
          const over = INK_ORDER[(di + 1) % INK_ORDER.length];
          const name = p.dayKeys[day.key] ?? day.key;
          return (
            <article key={day.id} className="flex flex-col overflow-hidden border bg-card">
              {/* Gün başlığı: düz mürekkep blok, köşede overprint daire */}
              <div className="relative flex h-32 items-end overflow-hidden border-b-2 border-riso-ink p-4" style={{ background: INK[ink], color: ON_INK[ink] }}>
                <span aria-hidden className="absolute -top-10 -right-8 size-36 rounded-full opacity-80 mix-blend-multiply" style={{ background: INK[over] }} />
                <InkTag ink="ink" className="absolute top-3 left-3">
                  {p.day(day.dayIndex)}
                </InkTag>
                <h2 className="relative text-3xl leading-none font-extrabold tracking-tight">{name}</h2>
              </div>
              <div className="flex flex-1 flex-col gap-4 p-5">
                <p className="font-type text-xs text-muted-foreground uppercase">{t.meta(day.exercises.length, day.sets, day.minutes)}</p>
                <ol className="divide-y divide-dashed divide-riso-ink/30 text-sm">
                  {day.exercises.map((we, j) => (
                    <li key={we.id} className="flex items-baseline justify-between gap-3 py-1.5">
                      <span className="flex gap-2">
                        <span aria-hidden className="font-type w-5 shrink-0 text-xs text-muted-foreground">{String(j + 1).padStart(2, "0")}</span>
                        <span className="font-semibold">{we.exercise.nameTr ?? we.exercise.nameEn}</span>
                      </span>
                      <span className="font-type shrink-0 text-xs tabular-nums">
                        {we.sets} × {formatReps(we.repsMin, we.repsMax)}
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-auto grid grid-cols-2 gap-2 border-t-2 border-riso-ink pt-4">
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
                          <li key={we.id} className="flex flex-col overflow-hidden border-2 border-riso-ink bg-riso-sheet">
                            <div className="relative">
                              <ExerciseMediaTrigger exerciseId={we.exerciseId} name={exerciseName} image={we.exercise.images[0] ?? null} />
                              <span className="absolute top-2 left-2 flex size-8 items-center justify-center rounded-full border-2 border-riso-ink text-sm font-extrabold" style={{ background: INK[ink], color: ON_INK[ink] }}>
                                {i + 1}
                              </span>
                            </div>
                            <div className="flex flex-1 flex-col gap-3 p-4">
                              <div>
                                <ExerciseDialog
                                  exerciseId={we.exerciseId}
                                  name={exerciseName}
                                  triggerClassName="text-left font-extrabold underline decoration-riso-pink decoration-2 underline-offset-4 hover:decoration-4 sm:text-base"
                                />
                                <p className="font-type mt-1 text-xs text-muted-foreground">
                                  {p.setsReps(we.sets, formatReps(we.repsMin, we.repsMax))} · {p.rest(we.restSec)}
                                </p>
                              </div>
                              <div className="mt-auto border-t-2 border-dashed border-riso-ink/30 pt-3">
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

      <Panel title={p.why} id="why-title" ink="pink">
        <p className="max-w-3xl text-base leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
      </Panel>
    </main>
  );
}
