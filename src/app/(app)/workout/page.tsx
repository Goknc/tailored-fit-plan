import type { Metadata } from "next";
import Link from "next/link";
import { dayVariant } from "@/domain/training/week-layout";
import { redirect } from "next/navigation";
import { Activity, Clock, Dumbbell, Flame } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import type { ActivityKey } from "@/domain/training/activity";
import { isSoftDay, repsNote } from "@/domain/training/soft-exercises";
import { estimateDayMinutes, formatReps } from "@/domain/training/program-view";
import { DEFAULT_EXTRA_REPS, splitKcalBySets, suggestLoad, usesLoad } from "@/domain/training/workout-log";
import { getWorkoutDay } from "@/server/workout-log";
import { DayNav } from "@/components/day-nav";
import { PageHeader, Panel, SectionHeading, StatCard } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { ActivityForm } from "./activity-form";
import { DeleteLogButton } from "./delete-log-button";
import { WorkoutDayCard } from "./workout-form";
import { ExerciseMediaTrigger } from "../program/exercise-dialog";

export const metadata: Metadata = { title: tr.nav.workoutLog };

const t = tr.workout;
const p = tr.program;

type DayRef = { key: string; dayIndex: number; slot: number };
type WorkoutDayData = Awaited<ReturnType<typeof getWorkoutDay>>;
type Log = WorkoutDayData["logs"][number];
type ActivityRow = WorkoutDayData["activities"][number];

/** "2. gün · Pull (çekiş) · B": haftadaki sıra, gün türü ve varsa varyant */
function dayTitle(day: DayRef, allDays: readonly Omit<DayRef, "slot">[]): string {
  return `${p.day(day.slot)} · ${p.dayKeys[day.key] ?? day.key}${p.variant(dayVariant(allDays, day))}`;
}

function sumKcal(rows: { kcalBurned: number }[]): number {
  return rows.reduce((sum, row) => sum + row.kcalBurned, 0);
}

function ActivityRows({ activities }: { activities: ActivityRow[] }) {
  if (activities.length === 0) return null;
  return (
    <ul className="divide-y divide-border border-y">
      {activities.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-3 px-3 py-2">
          <p className="flex flex-wrap items-center gap-2 text-sm">
            <Activity className="size-4 text-tone-green-text" aria-hidden />
            <span className="font-semibold">{t.activities[a.activity as ActivityKey] ?? a.activity}</span>
            <span className="text-xs text-muted-foreground">· {t.activitySummary(a.durationMin, a.kcalBurned)}</span>
          </p>
          <DeleteLogButton url={`/api/activities/${a.id}`} />
        </li>
      ))}
    </ul>
  );
}

function loggedRow(log: Log | undefined, exerciseId: string) {
  const row = log?.exercises.find((e) => e.exerciseId === exerciseId);
  if (!row) return null;
  return { completedSets: row.completedSets, reps: row.reps, weightKg: row.weightKg === null ? null : Number(row.weightKg) };
}

const kgFormat = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

function doneLabel(e: { plannedSets: number; completedSets: number; reps: number | null; weightKg: unknown }) {
  const sets = e.plannedSets === 0 ? t.setsDone(e.completedSets) : t.setsOf(e.completedSets, e.plannedSets);
  const withReps = e.reps !== null && e.completedSets > 0 ? t.withReps(sets, e.reps) : sets;
  const label = e.weightKg != null ? `${withReps} · ${kgFormat.format(Number(e.weightKg))} kg` : withReps;
  return e.plannedSets === 0 ? `${label} (${t.extraTag})` : label;
}

/** Kayıtlı günün özeti: süre/yakım, yapılan hareketler (hareket başına tahmini yakım) ve aktiviteler */
function LoggedSummary({ log, activities }: { log: Log | undefined; activities: ActivityRow[] }) {
  const parts = log ? splitKcalBySets(log.kcalBurned, log.exercises.map((e) => e.completedSets)) : [];
  return (
    <div className="space-y-3">
      {log && (
        <>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-4 text-tone-blue-text" aria-hidden />
            {t.summary(log.durationMin, log.kcalBurned)}
          </p>
          <ul className="grid gap-3 grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
            {log.exercises.map((e, i) => e.completedSets > 0 && (
              <li key={e.id} className="rounded-xl overflow-hidden border bg-card">
                <ExerciseMediaTrigger
                  exerciseId={e.exerciseId}
                  name={e.exercise.nameTr ?? e.exercise.nameEn}
                  image={e.exercise.images[0] ?? null}
                />
                <div className="space-y-0.5 p-3">
                  <p className="text-sm font-semibold">{e.exercise.nameTr ?? e.exercise.nameEn}</p>
                  <p className="text-xs text-muted-foreground">{doneLabel(e)}</p>
                  {parts[i] > 0 && (
                    <p className="text-xs font-semibold text-tone-blue-text tabular-nums">{t.exerciseKcal(parts[i])}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <ActivityRows activities={activities} />
    </div>
  );
}

export default async function WorkoutPage({ searchParams }: PageProps<"/workout">) {
  const user = await requireOnboardedUser();
  const today = todayIn();
  const requested = (await searchParams).date;
  const date = typeof requested === "string" ? requested : today;
  if (!isLoggableDate(date, today)) redirect("/workout");

  const { logs, activities, days, allDays, weightKg, lastLoads } = await getWorkoutDay(user.id, date);
  const totalKcal = sumKcal([...logs, ...activities]);
  const looseActivities = activities.filter((a) => a.workoutDayId === null);

  const cards = (days ?? []).map((day) => {
    const log = logs.find((l) => l.workoutDayId === day.id);
    const dayActivities = activities.filter((a) => a.workoutDayId === day.id);
    return { day, log, dayActivities, logged: Boolean(log) || dayActivities.length > 0 };
  });
  const loggedCards = cards.filter((c) => c.logged);
  const plannedCards = cards.filter((c) => !c.logged);

  function renderCard({ day, log, dayActivities }: (typeof cards)[number]) {
    const kcal = sumKcal([...(log ? [log] : []), ...dayActivities]);
    return (
      <WorkoutDayCard
        key={day.id}
        date={date}
        workoutDayId={day.id}
        dayIndex={day.dayIndex}
        softMinutes={isSoftDay(day.key) ? estimateDayMinutes(day.exercises, day.key) : null}
        title={dayTitle(day, allDays)}
        meta={
          log || dayActivities.length > 0
            ? `${t.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises, day.key))} · ${t.totalBurned(kcal)}`
            : t.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises, day.key))
        }
        loggedDuration={log?.durationMin ?? null}
        loggedExtras={
          // Programda artık olmayan hareketler de (değiştirilenler) plan dışı olarak korunur
          log?.exercises
            .filter((e) => !day.exercises.some((we) => we.exerciseId === e.exerciseId))
            .map((e) => ({
              exerciseId: e.exerciseId,
              name: e.exercise.nameTr ?? e.exercise.nameEn,
              image: e.exercise.images[0] ?? null,
              completedSets: e.completedSets,
              reps: e.reps ?? DEFAULT_EXTRA_REPS,
              weightKg: e.weightKg === null ? null : Number(e.weightKg),
              usesLoad: usesLoad(e.exercise.equipment),
            })) ?? []
        }
        weightKg={weightKg}
        exercises={day.exercises.map((we) => ({
          id: we.id,
          exerciseId: we.exerciseId,
          name: we.exercise.nameTr ?? we.exercise.nameEn,
          image: we.exercise.images[0] ?? null,
          plannedSets: we.sets,
          plannedReps: [formatReps(we.repsMin, we.repsMax), repsNote(we.exercise.externalId)].filter(Boolean).join(" · "),
          defaultReps: we.repsMin,
          logged: loggedRow(log, we.exerciseId),
          usesLoad: usesLoad(we.exercise.equipment),
          last: lastLoads.get(we.exerciseId) ?? null,
          suggestion: suggestLoad(
            lastLoads.get(we.exerciseId) ?? null,
            { sets: we.sets, repsMin: we.repsMin, repsMax: we.repsMax },
            we.exercise.equipment,
          ),
        }))}
        summary={log || dayActivities.length > 0 ? <LoggedSummary log={log} activities={dayActivities} /> : undefined}
        headerExtra={log ? <DeleteLogButton url={`/api/workouts/${log.id}`} /> : undefined}
      />
    );
  }

  return (
    <main className="space-y-6">
      <PageHeader title={t.title} />
      <div className="rounded-lg border bg-card p-2">
        <DayNav basePath="/workout" date={date} today={today} />
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={Flame} tone="green" label={t.summaryBurn} value={`${totalKcal} kcal`} />
        <StatCard icon={Dumbbell} tone="blue" label={t.summaryWorkouts} value={logs.length} />
        <StatCard icon={Activity} tone="amber" label={t.summaryActivities} value={activities.length} />
      </section>

      {days === null ? (
        <Panel>
          <Link href="/program" className="text-sm underline">
            {t.noProgram}
          </Link>
        </Panel>
      ) : (
        <>
          {loggedCards.length > 0 && (
            <section className="space-y-4">
              <SectionHeading hint={t.totalBurned(sumKcal([...logs, ...activities.filter((a) => a.workoutDayId)]))}>
                {t.logged}
              </SectionHeading>
              <div className="grid items-start gap-4 xl:grid-cols-2">{loggedCards.map(renderCard)}</div>
            </section>
          )}
          <section className="space-y-4">
            <SectionHeading hint={plannedCards.length > 0 ? t.plannedHint : undefined}>
              {t.plannedTitle}
            </SectionHeading>
            {plannedCards.length > 0 ? (
              <div className="grid items-start gap-4 xl:grid-cols-2">{plannedCards.map(renderCard)}</div>
            ) : (
              <Panel>
                <p className="text-sm text-muted-foreground">{t.allLogged}</p>
              </Panel>
            )}
          </section>
        </>
      )}

      <Panel title={t.onlyActivityTitle} id="activity-title">
        <div className={cn("grid gap-6", looseActivities.length > 0 && "lg:grid-cols-2")}>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">{t.onlyActivityHint}</p>
            <ActivityForm date={date} workoutDayId={null} weightKg={weightKg} />
          </div>
          {looseActivities.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-semibold">{t.otherActivities}</p>
              <ActivityRows activities={looseActivities} />
            </div>
          )}
        </div>
      </Panel>

      <p className="text-xs text-muted-foreground">{t.estimateNote}</p>
    </main>
  );
}
