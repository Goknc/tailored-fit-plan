import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOnboardedUser } from "@/lib/session";
import { todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import type { ActivityKey } from "@/domain/training/activity";
import { formatReps } from "@/domain/training/program-view";
import { DEFAULT_EXTRA_REPS } from "@/domain/training/workout-log";
import { getWorkoutDay } from "@/server/workout-log";
import { DayNav } from "@/components/day-nav";
import { tr } from "@/i18n/tr";
import { ActivityForm } from "./activity-form";
import { DeleteLogButton } from "./delete-log-button";
import { WorkoutForm } from "./workout-form";

const t = tr.workout;
const p = tr.program;

type DayRef = { key: string; dayIndex: number };

function dayTitle(day: DayRef): string {
  return `${p.day(day.dayIndex)} · ${p.dayKeys[day.key] ?? day.key}`;
}

function sumKcal(rows: { kcalBurned: number }[]): number {
  return rows.reduce((sum, row) => sum + row.kcalBurned, 0);
}

function ActivityRows({
  activities,
}: {
  activities: { id: string; activity: string; durationMin: number; kcalBurned: number }[];
}) {
  if (activities.length === 0) return null;
  return (
    <ul className="divide-y">
      {activities.map((a) => (
        <li key={a.id} className="flex items-start justify-between gap-2 py-1">
          <p className="text-xs text-neutral-600">
            <span className="text-foreground">
              {t.activities[a.activity as ActivityKey] ?? a.activity}
            </span>{" "}
            · {t.activitySummary(a.durationMin, a.kcalBurned)}
          </p>
          <DeleteLogButton url={`/api/activities/${a.id}`} />
        </li>
      ))}
    </ul>
  );
}

function doneLabel(e: { plannedSets: number; completedSets: number; reps: number | null }) {
  const sets =
    e.plannedSets === 0 ? t.setsDone(e.completedSets) : t.setsOf(e.completedSets, e.plannedSets);
  const label = e.reps !== null && e.completedSets > 0 ? t.withReps(sets, e.reps) : sets;
  return e.plannedSets === 0 ? `${label} (${t.extraTag})` : label;
}

export default async function WorkoutPage({ searchParams }: PageProps<"/workout">) {
  const user = await requireOnboardedUser();
  const today = todayIn();
  const requested = (await searchParams).date;
  const date = typeof requested === "string" ? requested : today;
  if (!isLoggableDate(date, today)) redirect("/workout");

  const { logs, activities, days, weightKg } = await getWorkoutDay(user.id, date);
  const totalKcal = sumKcal([...logs, ...activities]);

  // Aynı programın günü: o güne ait antrenman ve aktiviteler tek grupta
  const dayIds = new Set([
    ...logs.map((l) => l.workoutDayId),
    ...activities.flatMap((a) => a.workoutDayId ?? []),
  ]);
  const groups = [...dayIds]
    .map((id) => {
      const log = logs.find((l) => l.workoutDayId === id);
      const dayActivities = activities.filter((a) => a.workoutDayId === id);
      return {
        id,
        day: (log?.workoutDay ?? dayActivities[0].workoutDay) as DayRef,
        log,
        activities: dayActivities,
        kcal: sumKcal([...(log ? [log] : []), ...dayActivities]),
      };
    })
    .sort((a, b) => a.day.dayIndex - b.day.dayIndex);
  const looseActivities = activities.filter((a) => a.workoutDayId === null);

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <header className="space-y-2">
        <Link href="/today" className="text-sm text-neutral-600 underline">
          {tr.settings.back}
        </Link>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <DayNav basePath="/workout" date={date} today={today} />
      </header>

      {(logs.length > 0 || activities.length > 0) && (
        <section aria-labelledby="logged-title" className="space-y-4 rounded-xl border p-4">
          <h2 id="logged-title" className="font-semibold">
            {t.logged} · {t.totalBurned(totalKcal)}
          </h2>
          {groups.map((group) => (
            <article key={group.id} className="space-y-2 border-t pt-3">
              <h3 className="text-sm font-semibold">
                {dayTitle(group.day)} · {t.totalBurned(group.kcal)}
              </h3>
              {group.log && (
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs text-neutral-600">
                      {t.summary(group.log.durationMin, group.log.kcalBurned)}
                    </p>
                    <DeleteLogButton url={`/api/workouts/${group.log.id}`} />
                  </div>
                  <ul className="text-xs text-neutral-600">
                    {group.log.exercises.map((e) => (
                      <li key={e.id}>
                        {e.exercise.nameTr ?? e.exercise.nameEn}: {doneLabel(e)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <ActivityRows activities={group.activities} />
            </article>
          ))}
          {looseActivities.length > 0 && (
            <article className="space-y-2 border-t pt-3">
              <h3 className="text-sm font-semibold">{t.otherActivities}</h3>
              <ActivityRows activities={looseActivities} />
            </article>
          )}
          <p className="text-xs text-neutral-600">{t.estimateNote}</p>
        </section>
      )}

      {days === null ? (
        <Link href="/program" className="block text-sm underline">
          {t.noProgram}
        </Link>
      ) : (
        days.map((day) => {
          const log = logs.find((l) => l.workoutDayId === day.id);
          return (
            <section
              key={day.id}
              aria-labelledby={`day-${day.id}`}
              className="space-y-2 rounded-xl border p-4"
            >
              <h2 id={`day-${day.id}`} className="font-semibold">
                {dayTitle(day)}
              </h2>
              <WorkoutForm
                date={date}
                workoutDayId={day.id}
                loggedDuration={log?.durationMin ?? null}
                loggedExtras={
                  // Programda artık olmayan hareketler de (değiştirilenler) plan dışı olarak korunur
                  log?.exercises
                    .filter((e) => !day.exercises.some((we) => we.exerciseId === e.exerciseId))
                    .map((e) => ({
                      exerciseId: e.exerciseId,
                      name: e.exercise.nameTr ?? e.exercise.nameEn,
                      completedSets: e.completedSets,
                      reps: e.reps ?? DEFAULT_EXTRA_REPS,
                    })) ?? []
                }
                weightKg={weightKg}
                exercises={day.exercises.map((we) => ({
                  id: we.id,
                  exerciseId: we.exerciseId,
                  name: we.exercise.nameTr ?? we.exercise.nameEn,
                  plannedSets: we.sets,
                  plannedReps: formatReps(we.repsMin, we.repsMax),
                  defaultReps: we.repsMin,
                  logged: log?.exercises.find((e) => e.exerciseId === we.exerciseId) ?? null,
                }))}
              />
            </section>
          );
        })
      )}

      <details className="rounded-xl border p-4">
        <summary className="cursor-pointer text-sm font-medium">{t.onlyActivity}</summary>
        <div className="mt-3">
          <ActivityForm date={date} workoutDayId={null} weightKg={weightKg} />
        </div>
      </details>
    </main>
  );
}
