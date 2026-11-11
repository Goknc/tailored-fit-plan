import Link from "next/link";
import { Activity, ChevronLeft, ChevronRight, Dumbbell, Flame, Utensils } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { addDays, fromDbDate, toDbDate, todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import { estimateDayMinutes, planRemainingWeek, weekdayIndex } from "@/domain/training/program-view";
import { getProgress } from "@/server/progress";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, StatCard } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

const t = tr.calendar;
const MAX_WEEKS_BACK = 52;

const dayMonth = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });
const fmt = (date: string) => dayMonth.format(new Date(`${date}T00:00:00Z`));

function parseOffset(value: unknown): number {
  const n = typeof value === "string" ? Number.parseInt(value, 10) : 0;
  if (!Number.isFinite(n)) return 0;
  return Math.min(0, Math.max(-MAX_WEEKS_BACK, n));
}

/** Kayıt türlerinin renkleri: sol çizgi ve etiket */
const KINDS = {
  nutrition: { border: "border-l-emerald-400", text: "text-emerald-400" },
  workout: { border: "border-l-sky-400", text: "text-sky-400" },
  activity: { border: "border-l-amber-400", text: "text-amber-400" },
  weighIn: { border: "border-l-violet-400", text: "text-violet-400" },
  planned: { border: "border-dashed border-l-sky-400/60 bg-transparent", text: "text-sky-300" },
} as const;

/** Gün kartındaki tek kayıt: solda renkli çizgi, üstte tür etiketi */
function EventCard({
  href,
  kind,
  label,
  title,
  meta,
  progress,
}: {
  href?: string;
  kind: keyof typeof KINDS;
  label: string;
  title: string;
  meta?: string;
  progress?: number;
}) {
  const body = (
    <>
      <p className={cn("text-[11px] font-semibold tracking-wider uppercase", KINDS[kind].text)}>{label}</p>
      <p className="mt-0.5 text-sm font-semibold">{title}</p>
      {meta && <p className="text-xs text-muted-foreground">{meta}</p>}
      {progress !== undefined && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div
            className={cn("h-full rounded-full", progress > 1 ? "bg-amber-400" : "bg-primary")}
            style={{ width: `${Math.min(progress, 1) * 100}%` }}
          />
        </div>
      )}
    </>
  );
  const className = cn("block rounded-xl border border-l-[3px] bg-background/40 p-3", KINDS[kind].border);
  return href ? (
    <Link href={href} className={cn(className, "transition-colors hover:bg-white/[0.03]")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  const user = await requireOnboardedUser();
  const today = todayIn();
  const offset = parseOffset((await searchParams).hafta);
  const monday = addDays(addDays(today, -weekdayIndex(today)), offset * 7);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const where = { userId: user.id, date: { gte: toDbDate(dates[0]), lte: toDbDate(dates[6]) } };

  const [{ days, targetKcal }, workouts, activities, program] = await Promise.all([
    getProgress(user.id, dates),
    prisma.workoutLog.findMany({
      where,
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        date: true,
        durationMin: true,
        kcalBurned: true,
        workoutDayId: true,
        workoutDay: { select: { key: true, dayIndex: true } },
        _count: { select: { exercises: true } },
      },
    }),
    prisma.activityLog.findMany({
      where,
      orderBy: { createdAt: "asc" },
      select: { id: true, date: true, activity: true, durationMin: true, kcalBurned: true },
    }),
    // Planlanan günler sadece bu hafta için gösterilir
    offset === 0
      ? prisma.program.findFirst({
          where: { userId: user.id, status: "ACTIVE" },
          orderBy: { createdAt: "desc" },
          select: {
            workoutDays: {
              orderBy: { dayIndex: "asc" },
              select: { id: true, key: true, exercises: { select: { sets: true, restSec: true } } },
            },
          },
        })
      : null,
  ]);

  const plannedDays = program?.workoutDays ?? [];
  const plan = planRemainingWeek(
    plannedDays.map((d) => d.id),
    new Set(workouts.map((w) => w.workoutDayId)),
    new Set(workouts.map((w) => weekdayIndex(fromDbDate(w.date)))),
    weekdayIndex(today),
  );

  const byDate = (date: string) => ({
    day: days.find((d) => d.date === date)!,
    workouts: workouts.filter((w) => fromDbDate(w.date) === date),
    activities: activities.filter((a) => fromDbDate(a.date) === date),
  });
  const totalBurn = days.reduce((sum, d) => sum + (d.burn ?? 0), 0);
  const loggedDays = days.filter((d) => d.kcal !== null).length;
  const query = (base: string, date: string) => (date === today ? base : `${base}?date=${date}`);

  return (
    <main className="space-y-6">
      <PageHeader
        title={t.title}
        subtitle={t.subtitle}
        actions={
          <>
            <Link href={`/calendar?hafta=${offset - 1}`} className={buttonVariants({ variant: "outline", size: "icon" })} aria-label={t.prev}>
              <ChevronLeft />
            </Link>
            {offset !== 0 && (
              <Link href="/calendar" className={buttonVariants({ variant: "outline" })}>
                {t.thisWeek}
              </Link>
            )}
            {offset < 0 && (
              <Link href={`/calendar?hafta=${offset + 1}`} className={buttonVariants({ variant: "outline", size: "icon" })} aria-label={t.next}>
                <ChevronRight />
              </Link>
            )}
          </>
        }
      />

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={Dumbbell} label={t.stats.workouts} value={workouts.length} />
        <StatCard icon={Activity} label={t.stats.activities} value={activities.length} />
        <StatCard icon={Utensils} label={t.stats.loggedDays} value={`${loggedDays} / 7`} progress={loggedDays / 7} />
        <StatCard icon={Flame} label={t.stats.burn} value={t.kcal(totalBurn)} />
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h2 className="mb-4 flex items-center gap-2.5 font-semibold">
          <span aria-hidden className="h-4 w-1 rounded-full bg-primary" />
          {t.week(fmt(dates[0]), fmt(dates[6]))}
        </h2>
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
          {dates.map((date, i) => {
            const { day, workouts: dayWorkouts, activities: dayActivities } = byDate(date);
            const isToday = date === today;
            const loggable = isLoggableDate(date, today);
            const plannedId = plan.get(i);
            const planned = plannedId ? plannedDays.find((d) => d.id === plannedId) : undefined;
            const isEmpty = day.kcal === null && day.weightKg === null && dayWorkouts.length === 0 && dayActivities.length === 0;
            return (
              <li key={date} className="flex flex-col gap-2">
                <div
                  className={cn(
                    "rounded-xl border p-3 text-center",
                    isToday ? "border-primary/40 bg-primary/10" : "bg-background/40",
                  )}
                >
                  <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">{t.weekdays[i]}</p>
                  <p className={cn("font-hero text-xl font-semibold", isToday && "text-primary")}>
                    {new Date(`${date}T00:00:00Z`).getUTCDate()}
                  </p>
                </div>

                {day.kcal !== null && (
                  <EventCard
                    href={loggable ? query("/log", date) : undefined}
                    kind="nutrition"
                    label={t.nutrition}
                    title={targetKcal ? `${day.kcal} / ${targetKcal}` : t.kcal(day.kcal)}
                    meta={targetKcal ? "kcal" : undefined}
                    progress={targetKcal ? day.kcal / targetKcal : undefined}
                  />
                )}
                {dayWorkouts.map((w) => (
                  <EventCard
                    key={w.id}
                    href={loggable ? query("/workout", date) : undefined}
                    kind="workout"
                    label={t.workout}
                    title={tr.program.dayKeys[w.workoutDay.key] ?? w.workoutDay.key}
                    meta={`${t.duration(w.durationMin)} · ${t.burned(w.kcalBurned)}`}
                  />
                ))}
                {dayActivities.map((a) => (
                  <EventCard
                    key={a.id}
                    href={loggable ? query("/workout", date) : undefined}
                    kind="activity"
                    label={t.activity}
                    title={tr.workout.activities[a.activity as keyof typeof tr.workout.activities] ?? a.activity}
                    meta={`${t.duration(a.durationMin)} · ${t.burned(a.kcalBurned)}`}
                  />
                ))}
                {day.weightKg !== null && (
                  <EventCard kind="weighIn" label={t.weighIn} title={`${day.weightKg.toFixed(1)} kg`} />
                )}
                {planned && (
                  <EventCard
                    href={isToday ? "/workout" : undefined}
                    kind="planned"
                    label={t.planned}
                    title={tr.program.dayKeys[planned.key] ?? planned.key}
                    meta={t.plannedMeta(planned.exercises.length, estimateDayMinutes(planned.exercises))}
                  />
                )}
                {isEmpty && !planned && (
                  <p className="rounded-xl border border-dashed p-3 text-center text-xs text-muted-foreground">
                    {t.empty}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        {plan.size > 0 && <p className="mt-4 text-xs text-muted-foreground">{t.plannedNote}</p>}
      </section>
    </main>
  );
}
