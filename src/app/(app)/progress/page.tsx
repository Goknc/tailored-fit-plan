import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { formatDayMonth, todayIn } from "@/domain/date";
import {
  DEFAULT_RANGE,
  RANGES,
  datesInRange,
  parseRange,
  summarize,
  type DayPoint,
} from "@/domain/progress";
import { getProgress } from "@/server/progress";
import { buttonVariants } from "@/components/ui/button";
import { tr } from "@/i18n/tr";
import { ProgressCharts } from "./progress-charts";

const t = tr.progress;

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border p-3">
      <p className="text-xs text-neutral-600">{label}</p>
      <p className="font-bold">{value}</p>
      {hint && <p className="text-xs text-neutral-600">{hint}</p>}
    </div>
  );
}

function DaysTable({ days }: { days: DayPoint[] }) {
  const rows = days.filter(
    (d) => d.kcal !== null || d.burn !== null || d.weightKg !== null || d.workouts > 0,
  );
  if (rows.length === 0) return null;

  return (
    <details className="rounded-xl border p-4">
      <summary className="cursor-pointer text-sm font-medium">{t.table.title}</summary>
      <table className="mt-3 w-full text-right text-xs tabular-nums">
        <thead className="text-neutral-600">
          <tr>
            <th scope="col" className="py-1 text-left font-medium">{t.table.date}</th>
            <th scope="col" className="py-1 font-medium">{t.table.kcal}</th>
            <th scope="col" className="py-1 font-medium">{t.table.burn}</th>
            <th scope="col" className="py-1 font-medium">{t.table.weight}</th>
            <th scope="col" className="py-1 font-medium">{t.table.workouts}</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.toReversed().map((d) => (
            <tr key={d.date}>
              <th scope="row" className="py-1 text-left font-normal">{formatDayMonth(d.date)}</th>
              <td className="py-1">{d.kcal ?? t.table.empty}</td>
              <td className="py-1">{d.burn ?? t.table.empty}</td>
              <td className="py-1">{d.weightKg ?? t.table.empty}</td>
              <td className="py-1">{d.workouts || t.table.empty}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export default async function ProgressPage({ searchParams }: PageProps<"/progress">) {
  const user = await requireOnboardedUser();
  const range = parseRange((await searchParams).range);
  const { days, targetKcal } = await getProgress(user.id, datesInRange(todayIn(), range));
  const summary = summarize(days);
  const s = t.stats;

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <header className="space-y-2">
        <Link href="/today" className="text-sm text-neutral-600 underline">
          {tr.settings.back}
        </Link>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <nav aria-label={t.rangeLabel} className="flex gap-2">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={r === DEFAULT_RANGE ? "/progress" : `/progress?range=${r}`}
              aria-current={r === range ? "page" : undefined}
              className={buttonVariants({ size: "sm", variant: r === range ? "default" : "outline" })}
            >
              {t.range(r)}
            </Link>
          ))}
        </nav>
      </header>

      <section className="grid grid-cols-2 gap-2">
        <Stat
          label={s.avgKcal}
          value={summary.avgKcal === null ? s.none : s.avgKcalValue(summary.avgKcal)}
          hint={summary.avgKcal === null ? undefined : s.avgKcalHint(summary.loggedDays)}
        />
        <Stat label={s.workouts} value={s.workoutsValue(summary.workouts)} />
        <Stat label={s.burn} value={s.burnValue(summary.totalBurn)} />
        <Stat
          label={s.weightChange}
          value={summary.weightChange === null ? s.none : s.weightChangeValue(summary.weightChange)}
          hint={summary.weightChange === null ? undefined : s.weightChangeHint}
        />
      </section>

      <ProgressCharts days={days} targetKcal={targetKcal} />
      <DaysTable days={days} />
      <p className="text-xs text-neutral-600">{tr.workout.estimateNote}</p>
    </main>
  );
}
