import { isChrome, isRedpill, isRenaissance, isSuperhot } from "@/lib/design";
import type { Metadata } from "next";
import Link from "next/link";
import { Activity, Flame, HeartPulse, Scale } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { formatDayMonth, fromDbDate, todayIn } from "@/domain/date";
import { DEFAULT_RANGE, RANGES, datesInRange, parseRange, summarize, type DayPoint } from "@/domain/progress";
import { calculateBmi } from "@/domain/profile/bmi";
import { PROGRAM_WEEKS, formatSignedKg, programWeek } from "@/domain/training/program-view";
import { getProgress } from "@/server/progress";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { TONE } from "@/components/kit/kit";
import { WeightTrendChart } from "@/components/dashboard/weight-trend-chart";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { ProgressCharts } from "./progress-charts";
import { MeasurementChart, MeasurementForm } from "./measurements";
import { DeleteLogButton } from "../workout/delete-log-button";
import { MEASUREMENT_KEYS, measurementSummary } from "@/domain/measurements";
import { getMeasurements } from "@/server/measurements";
import { getLoadHistory } from "@/server/workout-log";
import { StrengthProgress } from "./strength-progress";
import { formatDecimal } from "@/domain/format";

export const metadata: Metadata = { title: tr.nav.tracking };

const t = tr.progress;
const k = tr.tracking;
const WEIGHT_LOG_LIMIT = 12;
const MEASUREMENT_LOG_LIMIT = 6;

/** VKİ ölçeği: gösterilen aralık ve sınırlar (Dünya Sağlık Örgütü) */
const BMI_MIN = 15;
const BMI_MAX = 40;
// Kırmızı temalarda kırmızı "tehlike" gibi okunur; normal aralık siyah ya da fildişi, yükseldikçe kırmızı
const BMI_COLORS = isRenaissance
  ? { under: "#2b4a9b", normal: "#3d6b4c", over: "#c08a2c", obese: "#9e2f1c" }
  : isChrome
  ? { under: "#5f6c78", normal: "#ffffff", over: "#a9b3bc", obese: "#ff9a8f" }
  : isRedpill
  ? { under: "#8a6155", normal: "#ffe9e0", over: "#f59a7e", obese: "#f04a26" }
  : isSuperhot
    ? { under: "#b6bdc2", normal: "#17181a", over: "#f08a7d", obese: "#dc1d0c" }
    : null;
const BMI_BANDS = [
  { key: "under", from: BMI_MIN, to: 18.5, color: BMI_COLORS?.under ?? TONE.blue },
  { key: "normal", from: 18.5, to: 25, color: BMI_COLORS?.normal ?? TONE.green },
  { key: "over", from: 25, to: 30, color: BMI_COLORS?.over ?? TONE.amber },
  { key: "obese", from: 30, to: BMI_MAX, color: BMI_COLORS?.obese ?? "#ef4444" },
] as const;

function BmiStatus({ bmi }: { bmi: number }) {
  const band = BMI_BANDS.find((b) => bmi < b.to) ?? BMI_BANDS[BMI_BANDS.length - 1];
  const pos = ((Math.min(Math.max(bmi, BMI_MIN), BMI_MAX) - BMI_MIN) / (BMI_MAX - BMI_MIN)) * 100;
  return (
    <div className="space-y-3">
      <p className="text-center text-2xl font-semibold tracking-tight">
        <span className={BMI_COLORS && (band.key === "under" || band.key === "normal") ? undefined : "hl"}>{k.bmiLevels[band.key]}</span>
      </p>
      <div className="relative pt-4">
        <span
          aria-hidden
          className="absolute top-0 size-0 -translate-x-1/2 border-x-[7px] border-t-[10px] border-x-transparent border-t-foreground"
          style={{ left: `${pos}%` }}
        />
        <div className="flex h-2.5 overflow-hidden rounded-full" aria-hidden>
          {BMI_BANDS.map((b) => (
            <div key={b.key} className="border-r border-border last:border-r-0" style={{ width: `${((b.to - b.from) / (BMI_MAX - BMI_MIN)) * 100}%`, background: b.color }} />
          ))}
        </div>
      </div>
      <div className="flex justify-between text-[11px] text-muted-foreground">
        {BMI_BANDS.map((b) => (
          <span key={b.key}>{k.bmiLevels[b.key]}</span>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">{k.bmiNote}</p>
    </div>
  );
}

function DaysTable({ days }: { days: DayPoint[] }) {
  const rows = days.filter((d) => d.kcal !== null || d.burn !== null || d.weightKg !== null || d.workouts > 0);
  if (rows.length === 0) return null;

  return (
    <details className="rounded-xl border bg-card p-5">
      <summary className="cursor-pointer text-lg font-semibold tracking-tight">{t.table.title}</summary>
      <table className="mt-3 w-full text-right text-sm tabular-nums">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="py-2 text-left font-medium">{t.table.date}</th>
            <th scope="col" className="py-2 font-medium">{t.table.kcal}</th>
            <th scope="col" className="py-2 font-medium">{t.table.burn}</th>
            <th scope="col" className="py-2 font-medium">{t.table.weight}</th>
            <th scope="col" className="py-2 font-medium">{t.table.workouts}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.toReversed().map((d) => (
            <tr key={d.date}>
              <th scope="row" className="py-2 text-left font-normal">{formatDayMonth(d.date)}</th>
              <td className="py-2">{d.kcal ?? t.table.empty}</td>
              <td className="py-2">{d.burn ?? t.table.empty}</td>
              <td className="py-2">{d.weightKg ?? t.table.empty}</td>
              <td className="py-2">{d.workouts || t.table.empty}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export default async function TrackingPage({ searchParams }: PageProps<"/progress">) {
  const user = await requireOnboardedUser();
  const today = todayIn();
  const range = parseRange((await searchParams).range);

  const [{ days, targetKcal }, profile, entries, program, measurements, loadHistory] = await Promise.all([
    getProgress(user.id, datesInRange(today, range)),
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id }, select: { heightCm: true, goal: true } }),
    prisma.weightEntry.findMany({
      where: { userId: user.id },
      orderBy: { date: "desc" },
      take: WEIGHT_LOG_LIMIT + 1,
      select: { date: true, weightKg: true },
    }),
    prisma.program.findFirst({
      where: { userId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: { startDate: true, expectedWeeklyChangeKg: true },
    }),
    getMeasurements(user.id),
    getLoadHistory(user.id),
  ]);
  const measured = measurementSummary(measurements);
  const todayMeasurement = measurements.find((m) => m.date === today) ?? null;

  const summary = summarize(days);
  const s = t.stats;
  const log = entries.map((e) => ({ date: fromDbDate(e.date), weightKg: Number(e.weightKg) }));
  const current = log[0] ?? null;
  const bmi = current ? calculateBmi(current.weightKg, profile.heightCm) : null;
  const rangeWeights = days.flatMap((d) => (d.weightKg === null ? [] : [{ date: d.date, weightKg: d.weightKg }]));
  const week = program ? programWeek(program.startDate, new Date(`${today}T00:00:00Z`)) : null;

  return (
    <main className="space-y-6">
      <PageHeader
        title={k.title}
        subtitle={k.subtitle}
        actions={
          <nav aria-label={t.rangeLabel} className="flex gap-2">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={r === DEFAULT_RANGE ? "/progress" : `/progress?range=${r}`}
                aria-current={r === range ? "page" : undefined}
                className={buttonVariants({ variant: r === range ? "default" : "outline" })}
              >
                {t.range(r)}
              </Link>
            ))}
          </nav>
        }
      />

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={Scale}
          tone="blue"
          label={k.currentWeight}
          value={current ? `${formatDecimal(current.weightKg)} kg` : s.none}
          hint={summary.weightChange === null ? undefined : `${s.weightChangeValue(summary.weightChange)} · ${t.range(range)}`}
        />
        <StatCard icon={HeartPulse} tone="amber" label={k.bmi} value={bmi ? formatDecimal(bmi) : s.none} />
        <StatCard
          icon={Flame}
          tone="green"
          label={s.avgKcal}
          value={summary.avgKcal === null ? s.none : s.avgKcalValue(summary.avgKcal)}
          hint={summary.avgKcal === null ? undefined : s.avgKcalHint(summary.loggedDays)}
        />
        <StatCard icon={Activity} tone="blue" label={s.workouts} value={s.workoutsValue(summary.workouts)} hint={s.burnValue(summary.totalBurn)} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title={tr.progress.charts.weight} id="weight-trend" className="lg:col-span-2">
          {rangeWeights.length > 0 ? (
            <WeightTrendChart points={rangeWeights} height={280} />
          ) : (
            <p className="text-sm text-muted-foreground">{t.charts.noWeight}</p>
          )}
        </Panel>
        <div className="grid gap-5">
          <Panel title={k.bmiStatus} id="bmi-status">
            {bmi ? <BmiStatus bmi={bmi} /> : <p className="text-sm text-muted-foreground">{s.none}</p>}
          </Panel>
          <Panel title={k.cycle} id="cycle-progress">
            {program && week ? (
              <div className="space-y-3">
                <p className="text-lg font-semibold tracking-tight">{k.cycleWeek(week, PROGRAM_WEEKS)}</p>
                <div className="flex gap-1.5" aria-hidden>
                  {Array.from({ length: PROGRAM_WEEKS }, (_, i) => (
                    <div key={i} className={cn("h-2 flex-1 rounded-full", i + 1 === week ? "bg-primary" : i < week ? "bg-tone-green" : "bg-muted")} />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {k.expected(`${formatSignedKg(Number(program.expectedWeeklyChangeKg))} kg`)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{k.noProgram}</p>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ProgressCharts days={days} targetKcal={targetKcal} />
      </div>

      <Panel title={k.weightLog} id="weight-log">
        {log.length === 0 ? (
          <p className="text-sm text-muted-foreground">{k.weightLogEmpty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="text-xs text-muted-foreground">
                <tr className="border-b">
                  <th scope="col" className="py-3 text-left font-medium">{k.col.date}</th>
                  <th scope="col" className="py-3 text-right font-medium">{k.col.weight}</th>
                  <th scope="col" className="py-3 text-right font-medium">{k.col.change}</th>
                  <th scope="col" className="py-3 text-right font-medium">{k.col.bmi}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {log.slice(0, WEIGHT_LOG_LIMIT).map((row, i) => {
                  const prev = log[i + 1];
                  const change = prev ? Math.round((row.weightKg - prev.weightKg) * 10) / 10 : null;
                  // Değişim hedef yönündeyse yeşil, tersiyse sarı; kilo korumada nötr
                  const toward =
                    change === null || change === 0 || profile.goal === "MAINTAIN" || profile.goal === "MUSCLE"
                      ? null
                      : (change < 0) === (profile.goal === "LOSE");
                  return (
                    <tr key={row.date}>
                      <th scope="row" className="py-3 text-left font-normal">{formatDayMonth(row.date)}</th>
                      <td className="py-3 text-right font-semibold">{formatDecimal(row.weightKg)} kg</td>
                      <td className="py-3 text-right">
                        {change === null ? (
                          <span className="text-xs text-muted-foreground">{k.first}</span>
                        ) : (
                          <span
                            className={cn(
                              "rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums",
                              toward === null
                                ? "bg-muted text-muted-foreground"
                                : toward
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
                            )}
                          >
                            {formatSignedKg(change)} kg
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right text-muted-foreground">
                        {formatDecimal(calculateBmi(row.weightKg, profile.heightCm))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={k.strength.title} id="strength">
        <StrengthProgress rows={loadHistory} />
      </Panel>

      <Panel title={k.measurements.title} id="measurements">
        <div className="grid gap-8 xl:grid-cols-2">
          <div className="space-y-6">
            {Object.keys(measured).length > 0 ? (
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {MEASUREMENT_KEYS.filter((key) => measured[key]).map((key) => {
                  const { latest, change } = measured[key]!;
                  return (
                    <div key={key} className="rounded-lg border bg-card p-3">
                      <dt className="text-[11px] font-semibold text-muted-foreground">
                        {k.measurements.labels[key]}
                      </dt>
                      <dd className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-semibold tracking-tight tabular-nums">{formatDecimal(latest)} cm</span>
                        {change !== null && change !== 0 && (
                          <span className="text-xs text-muted-foreground tabular-nums">
                            {change > 0 ? "+" : ""}
                            {formatDecimal(change)}
                          </span>
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">{k.measurements.empty}</p>
            )}
            {measurements.length > 0 && <MeasurementChart entries={measurements} />}
          </div>
          <div className="space-y-6">
            <MeasurementForm key={todayMeasurement?.id ?? "new"} today={todayMeasurement} />
            {measurements.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-semibold">{k.measurements.history}</p>
                <ul className="divide-y divide-border border-y">
                  {measurements
                    .toReversed()
                    .slice(0, MEASUREMENT_LOG_LIMIT)
                    .map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{formatDayMonth(m.date)}</p>
                          <p className="text-xs text-muted-foreground">
                            {MEASUREMENT_KEYS.filter((key) => m[key] != null)
                              .map((key) => `${k.measurements.short[key]} ${formatDecimal(m[key]!)}`)
                              .join(" · ")}
                          </p>
                        </div>
                        <DeleteLogButton url={`/api/measurements/${m.id}`} />
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </div>
        </div>
        <p className="mt-6 text-xs text-muted-foreground">{k.measurements.note}</p>
      </Panel>

      <DaysTable days={days} />
      <p className="text-xs text-muted-foreground">{tr.workout.estimateNote}</p>
    </main>
  );
}
