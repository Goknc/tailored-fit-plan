import type { Metadata } from "next";
import Link from "next/link";
import { weekDays } from "@/domain/training/week-layout";
import { programWeek } from "@/domain/training/program-view";
import { Activity, ChevronLeft, ChevronRight, Dumbbell, Flame, Utensils } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { addDays, APP_TIME_ZONE, fromDbDate, toDbDate, todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import { estimateDayMinutes, planRemainingWeek, weekdayIndex } from "@/domain/training/program-view";
import { getProgress } from "@/server/progress";
import { buttonVariants } from "@/components/ui/button";
import { Panel, PageHeader, StatCard } from "@/components/dashboard/ui";
import { TONE, TONE_SOFT, TONE_TEXT } from "@/components/kit/kit";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { formatDecimal } from "@/domain/format";

export const metadata: Metadata = { title: tr.nav.calendar };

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
  nutrition: { band: TONE.amber, tag: TONE_SOFT.amber, tagText: TONE_TEXT.amber, dashed: false },
  workout: { band: TONE.blue, tag: TONE_SOFT.blue, tagText: TONE_TEXT.blue, dashed: false },
  activity: { band: TONE.green, tag: TONE_SOFT.green, tagText: TONE_TEXT.green, dashed: false },
  weighIn: { band: "#71717a", tag: "var(--muted)", tagText: "var(--muted-foreground)", dashed: false },
  planned: { band: "#d4d4d8", tag: "transparent", tagText: "#71717a", dashed: true },
} as const;

/** Gün kartındaki tek kayıt: solda renkli bant, üstte tür etiketi */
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
        className={cn("inline-block px-1 text-[10px] font-semibold uppercase", k.dashed && "border border-dashed")}
        style={{ background: k.tag, color: k.tagText, borderColor: k.dashed ? k.band : undefined }}
      >
        {label}
      </span>
      <p className="mt-1 text-sm leading-snug font-semibold">{title}</p>
      {meta && <p className="text-[11px] text-muted-foreground">{meta}</p>}
      {progress !== undefined && (
        <div className="rounded-lg mt-2 h-2 border border-border bg-card" aria-hidden>
          <div className="h-full" style={{ width: `${Math.min(progress, 1) * 100}%`, background: progress > 1 ? TONE.green : TONE.blue }} />
        </div>
      )}
    </>
  );
  const className = cn(
    "block border border-l-[7px] p-2.5",
    k.dashed ? "border-dashed bg-transparent" : "border-border bg-card",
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
            startDate: true,
            daysPerWeek: true,
            workoutDays: {
              orderBy: { dayIndex: "asc" },
              select: { id: true, key: true, dayIndex: true, exercises: { select: { sets: true, restSec: true } } },
            },
          },
        })
      : null,
  ]);

  // Bu haftanın planlanan günleri (ek gün haftadan haftaya dönebilir)
  const plannedDays = program
    ? weekDays(program.workoutDays, program.daysPerWeek, programWeek(program.startDate, new Date(`${today}T00:00:00Z`)))
    : [];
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
  // Hesap açılmadan önceki günler "eksik" sayılmaz
  const joined = todayIn(APP_TIME_ZONE, user.createdAt);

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

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={Dumbbell} tone="blue" label={t.stats.workouts} value={workouts.length} />
        <StatCard icon={Activity} tone="green" label={t.stats.activities} value={activities.length} />
        <StatCard icon={Utensils} tone="amber" label={t.stats.loggedDays} value={`${loggedDays} / 7`} progress={loggedDays / 7} />
        <StatCard icon={Flame} tone="green" label={t.stats.burn} value={t.kcal(totalBurn)} />
      </section>

      <Panel title={t.week(fmt(dates[0]), fmt(dates[6]))} id="week-title">
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
          {dates.map((date, i) => {
            const { day, workouts: dayWorkouts, activities: dayActivities } = byDate(date);
            const isToday = date === today;
            const loggable = isLoggableDate(date, today);
            const plannedId = plan.get(i);
            const planned = plannedId ? plannedDays.find((d) => d.id === plannedId) : undefined;
            const isEmpty = day.kcal === null && day.weightKg === null && dayWorkouts.length === 0 && dayActivities.length === 0;
            // Geçmişte hiçbir şey girilmemiş gün: sakin gri, geriye dönük ekleme bağlantılarıyla
            const missed = isEmpty && loggable && date < today && date >= joined;
            return (
              <li key={date} className="flex flex-col gap-2">
                <div className="flex items-center justify-between border-b pb-1.5 xl:flex-col xl:items-start xl:gap-1">
                  <p className="text-xs font-semibold">{t.weekdays[i]}</p>
                  <p
                    className={cn(
                      "flex size-9 items-center justify-center rounded-full text-lg font-semibold tabular-nums",
                      isToday && "bg-primary text-primary-foreground",
                      missed && "text-muted-foreground",
                    )}
                    aria-current={isToday ? "date" : undefined}
                  >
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
                  <EventCard kind="weighIn" label={t.weighIn} title={`${formatDecimal(day.weightKg)} kg`} />
                )}
                {planned && (
                  <EventCard
                    href={isToday ? "/workout" : undefined}
                    kind="planned"
                    label={t.planned}
                    title={tr.program.dayKeys[planned.key] ?? planned.key}
                    meta={t.plannedMeta(planned.exercises.length, estimateDayMinutes(planned.exercises, planned.key))}
                  />
                )}
                {missed ? (
                  <div className="space-y-2 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                    <p>{t.missed}</p>
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                      <Link href={query("/log", date)} className="font-medium text-foreground underline hover:no-underline">
                        {t.addFood}
                      </Link>
                      <Link href={query("/workout", date)} className="font-medium text-foreground underline hover:no-underline">
                        {t.addWorkout}
                      </Link>
                    </div>
                  </div>
                ) : (
                  isEmpty &&
                  !planned && (
                    <p className="rounded-lg border border-dashed p-3 text-center text-xs text-muted-foreground">
                      {t.empty}
                    </p>
                  )
                )}
              </li>
            );
          })}
        </ol>
        {plan.size > 0 && <p className="mt-4 text-xs text-muted-foreground">{t.plannedNote}</p>}
      </Panel>
    </main>
  );
}
