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
import { INK } from "@/components/riso/riso";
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

const t = tr.progress;
const k = tr.tracking;
const WEIGHT_LOG_LIMIT = 12;
const MEASUREMENT_LOG_LIMIT = 6;

/** VKİ ölçeği: gösterilen aralık ve sınırlar (Dünya Sağlık Örgütü) */
const BMI_MIN = 15;
const BMI_MAX = 40;
const BMI_BANDS = [
  { key: "under", from: BMI_MIN, to: 18.5, color: INK.blue },
  { key: "normal", from: 18.5, to: 25, color: INK.yellow },
  { key: "over", from: 25, to: 30, color: INK.pink },
  { key: "obese", from: 30, to: BMI_MAX, color: "#d9342b" },
] as const;

function BmiStatus({ bmi }: { bmi: number }) {
  const band = BMI_BANDS.find((b) => bmi < b.to) ?? BMI_BANDS[BMI_BANDS.length - 1];
  const pos = ((Math.min(Math.max(bmi, BMI_MIN), BMI_MAX) - BMI_MIN) / (BMI_MAX - BMI_MIN)) * 100;
  return (
    <div className="space-y-3">
      <p className="text-center text-2xl font-extrabold tracking-tight">
        <span className="hl">{k.bmiLevels[band.key]}</span>
      </p>
      <div className="relative pt-4">
        <span
          aria-hidden
          className="absolute top-0 size-0 -translate-x-1/2 border-x-[7px] border-t-[10px] border-x-transparent border-t-riso-ink"
          style={{ left: `${pos}%` }}
        />
        <div className="flex h-4 border-2 border-riso-ink" aria-hidden>
          {BMI_BANDS.map((b) => (
            <div key={b.key} className="border-r border-riso-ink/40 mix-blend-multiply last:border-r-0" style={{ width: `${((b.to - b.from) / (BMI_MAX - BMI_MIN)) * 100}%`, background: b.color }} />
          ))}
        </div>
      </div>
      <div className="font-type flex justify-between text-[11px] text-muted-foreground">
        {BMI_BANDS.map((b) => (
          <span key={b.key}>{k.bmiLevels[b.key]}</span>
        ))}
      </div>
      <p className="font-type text-xs text-muted-foreground">{k.bmiNote}</p>
    </div>
  );
}

function DaysTable({ days }: { days: DayPoint[] }) {
  const rows = days.filter((d) => d.kcal !== null || d.burn !== null || d.weightKg !== null || d.workouts > 0);
  if (rows.length === 0) return null;

  return (
    <details className="border bg-card p-5">
      <summary className="cursor-pointer text-lg font-extrabold tracking-tight">{t.table.title}</summary>
      <table className="mt-3 w-full text-right text-sm tabular-nums">
        <thead className="font-type text-xs text-muted-foreground uppercase">
          <tr>
            <th scope="col" className="py-2 text-left font-medium">{t.table.date}</th>
            <th scope="col" className="py-2 font-medium">{t.table.kcal}</th>
            <th scope="col" className="py-2 font-medium">{t.table.burn}</th>
            <th scope="col" className="py-2 font-medium">{t.table.weight}</th>
            <th scope="col" className="py-2 font-medium">{t.table.workouts}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-dashed divide-riso-ink/25">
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

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          icon={Scale}
          ink="blue"
          label={k.currentWeight}
          value={current ? `${current.weightKg.toFixed(1)} kg` : s.none}
          hint={summary.weightChange === null ? undefined : `${s.weightChangeValue(summary.weightChange)} · ${t.range(range)}`}
        />
        <StatCard icon={HeartPulse} ink="yellow" label={k.bmi} value={bmi ? bmi.toFixed(1) : s.none} />
        <StatCard
          icon={Flame}
          ink="pink"
          label={s.avgKcal}
          value={summary.avgKcal === null ? s.none : s.avgKcalValue(summary.avgKcal)}
          hint={summary.avgKcal === null ? undefined : s.avgKcalHint(summary.loggedDays)}
        />
        <StatCard icon={Activity} ink="blue" label={s.workouts} value={s.workoutsValue(summary.workouts)} hint={s.burnValue(summary.totalBurn)} />
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title={tr.progress.charts.weight} id="weight-trend" ink="blue" className="lg:col-span-2">
          {rangeWeights.length > 0 ? (
            <WeightTrendChart points={rangeWeights} height={280} />
          ) : (
            <p className="text-sm text-muted-foreground">{t.charts.noWeight}</p>
          )}
        </Panel>
        <div className="grid gap-5">
          <Panel title={k.bmiStatus} id="bmi-status" ink="yellow">
            {bmi ? <BmiStatus bmi={bmi} /> : <p className="text-sm text-muted-foreground">{s.none}</p>}
          </Panel>
          <Panel title={k.cycle} id="cycle-progress" ink="pink">
            {program && week ? (
              <div className="space-y-3">
                <p className="text-lg font-extrabold tracking-tight">{k.cycleWeek(week, PROGRAM_WEEKS)}</p>
                <div className="flex gap-1.5" aria-hidden>
                  {Array.from({ length: PROGRAM_WEEKS }, (_, i) => (
                    <div key={i} className={cn("h-5 flex-1 border-2 border-riso-ink", i + 1 === week ? "bg-riso-pink" : i < week ? "bg-riso-blue" : "bg-riso-sheet")} />
                  ))}
                </div>
                <p className="font-type text-xs text-muted-foreground">
                  {k.expected(`${formatSignedKg(Number(program.expectedWeeklyChangeKg))} kg`)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">{k.noProgram}</p>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ProgressCharts days={days} targetKcal={targetKcal} />
      </div>

      <Panel title={k.weightLog} id="weight-log" ink="blue">
        {log.length === 0 ? (
          <p className="text-sm text-muted-foreground">{k.weightLogEmpty}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm tabular-nums">
              <thead className="font-type text-xs text-muted-foreground uppercase">
                <tr className="border-b-2 border-riso-ink">
                  <th scope="col" className="py-3 text-left font-medium">{k.col.date}</th>
                  <th scope="col" className="py-3 text-right font-medium">{k.col.weight}</th>
                  <th scope="col" className="py-3 text-right font-medium">{k.col.change}</th>
                  <th scope="col" className="py-3 text-right font-medium">{k.col.bmi}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-riso-ink/25">
                {log.slice(0, WEIGHT_LOG_LIMIT).map((row, i) => {
                  const prev = log[i + 1];
                  const change = prev ? Math.round((row.weightKg - prev.weightKg) * 10) / 10 : null;
                  // Değişim hedef yönündeyse yeşil, tersiyse sarı; kilo korumada nötr
                  const toward =
                    change === null || change === 0 || profile.goal === "MAINTAIN"
                      ? null
                      : (change < 0) === (profile.goal === "LOSE");
                  return (
                    <tr key={row.date}>
                      <th scope="row" className="py-3 text-left font-normal">{formatDayMonth(row.date)}</th>
                      <td className="py-3 text-right font-semibold">{row.weightKg.toFixed(1)} kg</td>
                      <td className="py-3 text-right">
                        {change === null ? (
                          <span className="font-type text-xs text-muted-foreground">{k.first}</span>
                        ) : (
                          <span
                            className={cn(
                              "font-type border px-1.5 py-0.5 text-xs font-semibold",
                              toward === null
                                ? "border-riso-ink/30 text-muted-foreground"
                                : toward
                                  ? "border-riso-blue bg-riso-blue text-white"
                                  : "border-riso-ink bg-riso-pink text-riso-ink",
                            )}
                          >
                            {formatSignedKg(change)} kg
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right text-muted-foreground">
                        {calculateBmi(row.weightKg, profile.heightCm).toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title={k.strength.title} id="strength" ink="pink">
        <StrengthProgress rows={loadHistory} />
      </Panel>

      <Panel title={k.measurements.title} id="measurements" ink="yellow">
        <div className="grid gap-8 xl:grid-cols-2">
          <div className="space-y-6">
            {Object.keys(measured).length > 0 ? (
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {MEASUREMENT_KEYS.filter((key) => measured[key]).map((key) => {
                  const { latest, change } = measured[key]!;
                  return (
                    <div key={key} className="border-2 border-riso-ink bg-riso-sheet p-3">
                      <dt className="font-type text-[11px] font-semibold text-muted-foreground uppercase">
                        {k.measurements.labels[key]}
                      </dt>
                      <dd className="mt-1 flex items-baseline gap-2">
                        <span className="text-2xl font-extrabold tracking-tight tabular-nums">{latest.toFixed(1)} cm</span>
                        {change !== null && change !== 0 && (
                          <span className="font-type text-xs text-muted-foreground tabular-nums">
                            {change > 0 ? "+" : ""}
                            {change.toFixed(1)}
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
                <p className="text-sm font-extrabold">{k.measurements.history}</p>
                <ul className="divide-y divide-dashed divide-riso-ink/30 border-y-2 border-riso-ink">
                  {measurements
                    .toReversed()
                    .slice(0, MEASUREMENT_LOG_LIMIT)
                    .map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-3 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold">{formatDayMonth(m.date)}</p>
                          <p className="font-type text-xs text-muted-foreground">
                            {MEASUREMENT_KEYS.filter((key) => m[key] != null)
                              .map((key) => `${k.measurements.short[key]} ${m[key]!.toFixed(1)}`)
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
        <p className="font-type mt-6 text-xs text-muted-foreground">{k.measurements.note}</p>
      </Panel>

      <DaysTable days={days} />
      <p className="font-type text-xs text-muted-foreground">{tr.workout.estimateNote}</p>
    </main>
  );
}
