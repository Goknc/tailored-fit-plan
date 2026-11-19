import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { formatDayMonth, fromDbDate, todayIn } from "@/domain/date";
import { PROGRAM_WEEKS, estimateDayMinutes, programWeek } from "@/domain/training/program-view";
import { datesInRange } from "@/domain/progress";
import { needsWeighIn } from "@/domain/weight";
import { getLastWeight } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { getDayLog } from "@/server/meal-log";
import { getProgress } from "@/server/progress";
import { AsciiBar, BlockLink, BrutalPage, Cell, LeaderRow, Strip, Ticker, percent } from "@/components/brutal/brutal";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const b = d.brutal;
const TREND_DAYS = 30;

const longDate = new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

/** Panel (brutalist): dev kalan kalori, kenar paylaşan hücreler, metin çubukları, ham tablolar */
export default async function DashboardPage() {
  const user = await requireOnboardedUser();
  const today = todayIn();

  const [last, program, dayLog, progress] = await Promise.all([
    getLastWeight(user.id),
    getActiveProgram(user.id),
    getDayLog(user.id, today),
    getProgress(user.id, datesInRange(today, TREND_DAYS)),
  ]);

  const cycleEnded = program !== null && today > fromDbDate(program.endDate);
  const week = program ? programWeek(program.startDate, new Date(`${today}T00:00:00Z`)) : null;
  const eaten = Math.round(dayLog.total.kcal);
  const target = program?.targetKcal ?? null;
  const over = target !== null && eaten > target;
  const weights = progress.days.flatMap((day) => (day.weightKg === null ? [] : [{ date: day.date, weightKg: day.weightKg }]));
  const workouts7 = progress.days.slice(-7).reduce((sum, day) => sum + day.workouts, 0);
  const trainingDays = program?.workoutDays.length ?? 0;
  const firstName = user.name.split(" ")[0];

  const macros = program
    ? [
        { label: tr.macros.protein, value: dayLog.total.proteinG, target: program.proteinG },
        { label: tr.macros.carb, value: dayLog.total.carbG, target: program.carbG },
        { label: tr.macros.fat, value: dayLog.total.fatG, target: program.fatG },
      ]
    : [];

  return (
    <BrutalPage>
      <Strip
        items={[
          "GokoFit",
          b.strip,
          longDate.format(new Date(`${today}T00:00:00Z`)),
          week ? b.week(week, PROGRAM_WEEKS) : b.noProgram,
          firstName,
        ]}
      />

      {cycleEnded && (
        <p role="status" className="border-b-[3px] border-black bg-[#ff3d00] px-4 py-3 font-bold text-white uppercase sm:px-6 lg:px-10">
          {t.cycle.ended}{" "}
          <Link href="/program" className="underline">
            {t.cycle.endedLink}
          </Link>
        </p>
      )}

      {/* Dev rakam + eylem blokları */}
      <div className="grid border-b-[3px] border-black lg:grid-cols-12">
        <div className="relative overflow-hidden border-black p-4 sm:p-6 lg:col-span-8 lg:border-r-[3px] lg:p-10">
          <p className="text-xs font-bold tracking-[0.2em] uppercase">{target ? (over ? b.over : b.left) : b.eaten}</p>
          <div className="flex items-end gap-4">
            <span className={cn("font-display text-[clamp(5rem,16vw,14rem)] leading-[0.82] tracking-[-0.06em]", over && "text-[#ff3d00]")}>
              {target ? Math.abs(target - eaten) : eaten}
            </span>
            <span className="mb-3 font-display text-2xl leading-none [writing-mode:vertical-rl] sm:text-3xl">KCAL</span>
          </div>
          <p className="mt-4 text-sm font-bold uppercase">
            {target ? b.summary(target, eaten) : b.noTarget}
          </p>
        </div>
        <div className="grid content-start gap-0 lg:col-span-4">
          <div className="space-y-[-3px] p-4 sm:p-6">
            <BlockLink href="/log" accent>
              {b.addFood}
            </BlockLink>
            <BlockLink href="/workout">{b.logWorkout}</BlockLink>
            <BlockLink href="/program">{b.program}</BlockLink>
          </div>
        </div>
      </div>

      {/* Özet hücreleri: aralarında boşluk yok, kenarlar ortak */}
      <div className="grid grid-cols-2 pr-[3px] pb-[3px] xl:grid-cols-4">
        <Cell label={b.cells.eaten}>
          <p className="font-display text-4xl tabular-nums">{eaten}</p>
          <p className="text-xs uppercase">{target ? b.of(target, "kcal") : "kcal"}</p>
        </Cell>
        <Cell label={b.cells.protein}>
          <p className="font-display text-4xl tabular-nums">{Math.round(dayLog.total.proteinG)}</p>
          <p className="text-xs uppercase">{program ? b.of(program.proteinG, "g") : "g"}</p>
        </Cell>
        <Cell label={b.cells.weight}>
          <p className="font-display text-4xl tabular-nums">{last ? last.weightKg.toFixed(1) : "—"}</p>
          <p className="text-xs uppercase">{last ? `kg · ${formatDayMonth(last.date)}` : b.noWeight}</p>
        </Cell>
        <Cell label={b.cells.workouts} invert>
          <p className="font-display text-4xl tabular-nums text-[#c6ff00]">
            {workouts7}
            {trainingDays ? `/${trainingDays}` : ""}
          </p>
          <p className="text-xs uppercase">{b.last7}</p>
        </Cell>
      </div>

      <div className="grid pr-[3px] pb-[3px] lg:grid-cols-12">
        {/* Makrolar: metin çubukları */}
        <Cell label={b.macros} className="lg:col-span-7">
          {macros.length > 0 ? (
            <div className="space-y-2 overflow-x-auto text-sm">
              {macros.map((m) => (
                <div key={m.label} className="grid grid-cols-[7.5rem_auto_1fr] items-center gap-3 whitespace-nowrap">
                  <span className="font-bold uppercase">{m.label}</span>
                  <AsciiBar value={m.value} target={m.target} width={22} />
                  <span className="text-right tabular-nums">
                    {Math.round(m.value)}/{m.target} g · {percent(m.value, m.target)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm">{d.noTarget}</p>
          )}
        </Cell>

        {/* Tartı formu (mevcut bileşen, temaya uyar) */}
        <div className="-mr-[3px] -mb-[3px] border-[3px] border-black lg:col-span-5 [&>*]:border-0">
          <WeighInCard
            due={needsWeighIn(last?.date ?? null, today)}
            last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
          />
        </div>

        {/* Kilo kayıtları: ham tablo */}
        <Cell label={b.weights} className="lg:col-span-5">
          {weights.length > 0 ? (
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b-2 border-black text-left text-[11px] uppercase">
                  <th className="py-1 font-bold">{b.col.date}</th>
                  <th className="py-1 text-right font-bold">{b.col.kg}</th>
                  <th className="py-1 text-right font-bold">{b.col.delta}</th>
                </tr>
              </thead>
              <tbody>
                {weights
                  .slice(-7)
                  .toReversed()
                  .map((w, i, list) => {
                    const prev = list[i + 1];
                    const delta = prev ? w.weightKg - prev.weightKg : null;
                    return (
                      <tr key={w.date} className="border-b border-dashed border-black/40">
                        <td className="py-1.5">{formatDayMonth(w.date)}</td>
                        <td className="py-1.5 text-right font-bold">{w.weightKg.toFixed(1)}</td>
                        <td className="py-1.5 text-right">{delta === null ? "—" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}`}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          ) : (
            <p className="text-sm">{d.weightTrendEmpty}</p>
          )}
          <Link href="/progress" className="mt-3 inline-block text-sm font-bold uppercase">
            {b.allWeights} →
          </Link>
        </Cell>

        {/* Antrenman günleri: numaralı satırlar */}
        <Cell label={b.days} className="lg:col-span-7">
          {program && program.workoutDays.length > 0 ? (
            <ol className="divide-y-2 divide-black border-y-2 border-black">
              {program.workoutDays.map((day) => (
                <li key={day.id}>
                  <Link
                    href="/program/training"
                    className="group grid grid-cols-[3rem_1fr_auto] items-center gap-3 py-3 transition-colors hover:bg-black hover:text-[#c6ff00]"
                  >
                    <span className="pl-2 font-display text-2xl">{String(day.dayIndex).padStart(2, "0")}</span>
                    <span className="font-display text-lg">{tr.program.dayKeys[day.key] ?? day.key}</span>
                    <span className="pr-2 text-xs uppercase tabular-nums">
                      {d.exercisesCount(day.exercises.length)} · {tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises))} →
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm">{d.trainingDaysEmpty}</p>
          )}
          {program && (
            <div className="mt-4 space-y-1 text-sm">
              <LeaderRow left={b.weeklyTarget} right={b.weeklyValue(workouts7, trainingDays)} />
            </div>
          )}
        </Cell>
      </div>

      <Ticker text={target ? (over ? b.tickerOver(eaten - target) : b.tickerLeft(target - eaten, firstName)) : b.tickerNone} />
    </BrutalPage>
  );
}
