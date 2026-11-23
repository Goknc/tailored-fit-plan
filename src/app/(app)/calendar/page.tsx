import Link from "next/link";
import { Activity, ChevronLeft, ChevronRight, Dumbbell, Flame, Utensils } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { addDays, fromDbDate, toDbDate, todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import { estimateDayMinutes, planRemainingWeek, weekdayIndex } from "@/domain/training/program-view";
import { getProgress } from "@/server/progress";
import { buttonVariants } from "@/components/ui/button";
import { Panel, PageHeader, StatCard } from "@/components/dashboard/ui";
import { INK } from "@/components/riso/riso";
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

/** Kayıt türlerinin mürekkebi: soldaki kalın bant ve etiket zemini */
const KINDS = {
  nutrition: { band: INK.yellow, tag: INK.yellow, tagText: "#1d1d2c", dashed: false },
  workout: { band: INK.blue, tag: INK.blue, tagText: "#ffffff", dashed: false },
  activity: { band: INK.pink, tag: INK.pink, tagText: "#1d1d2c", dashed: false },
  weighIn: { band: "#1d1d2c", tag: "#1d1d2c", tagText: "#fffaf0", dashed: false },
  planned: { band: INK.blue, tag: "transparent", tagText: INK.blue, dashed: true },
} as const;

/** Gün kartındaki tek kayıt: solda mürekkep bant, üstte tür etiketi */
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
  const k = KINDS[kind];
  const body = (
    <>
      <span
        className={cn("font-type inline-block px-1 text-[10px] font-semibold uppercase", k.dashed && "border border-dashed")}
        style={{ background: k.tag, color: k.tagText, borderColor: k.dashed ? k.band : undefined }}
      >
        {label}
      </span>
      <p className="mt-1 text-sm leading-snug font-extrabold">{title}</p>
      {meta && <p className="font-type text-[11px] text-muted-foreground">{meta}</p>}
      {progress !== undefined && (
        <div className="mt-2 h-2 border border-riso-ink bg-riso-sheet" aria-hidden>
          <div className="h-full mix-blend-multiply" style={{ width: `${Math.min(progress, 1) * 100}%`, background: progress > 1 ? INK.pink : INK.blue }} />
        </div>
      )}
    </>
  );
  const className = cn(
    "block border-2 border-l-[7px] p-2.5",
    k.dashed ? "border-dashed bg-transparent" : "border-riso-ink bg-riso-sheet",
  );
  const style = { borderLeftColor: k.band, borderColor: k.dashed ? k.band : undefined, borderLeftStyle: "solid" as const };
  return href ? (
    <Link href={href} className={cn(className, "transition-transform hover:-translate-y-0.5")} style={style}>
      {body}
    </Link>
  ) : (
    <div className={className} style={style}>
      {body}
    </div>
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
        <StatCard icon={Dumbbell} ink="blue" label={t.stats.workouts} value={workouts.length} />
        <StatCard icon={Activity} ink="pink" label={t.stats.activities} value={activities.length} />
        <StatCard icon={Utensils} ink="yellow" label={t.stats.loggedDays} value={`${loggedDays} / 7`} progress={loggedDays / 7} />
        <StatCard icon={Flame} ink="pink" label={t.stats.burn} value={t.kcal(totalBurn)} />
      </section>

      <Panel title={t.week(fmt(dates[0]), fmt(dates[6]))} id="week-title" ink="pink">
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
                <div className="flex items-center justify-between border-b-2 border-riso-ink pb-1.5 xl:flex-col xl:items-start xl:gap-1">
                  <p className="font-type text-xs font-semibold uppercase">{t.weekdays[i]}</p>
                  <p className="relative text-3xl leading-none font-extrabold tabular-nums" aria-current={isToday ? "date" : undefined}>
                    {isToday && <span aria-hidden className="absolute -inset-x-2 -inset-y-1.5 rounded-full bg-riso-pink mix-blend-multiply" />}
                    <span className="relative">{new Date(`${date}T00:00:00Z`).getUTCDate()}</span>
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
                  <p className="font-type border-2 border-dashed border-riso-ink/25 p-3 text-center text-xs text-muted-foreground">
                    {t.empty}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        {plan.size > 0 && <p className="font-type mt-4 text-xs text-muted-foreground">{t.plannedNote}</p>}
      </Panel>
    </main>
  );
}
