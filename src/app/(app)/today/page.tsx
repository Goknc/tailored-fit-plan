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
import { Figure, MonoPhoto, Poster, Row, Scale, SwissPage } from "@/components/swiss/swiss";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const s = d.swiss;
const TREND_DAYS = 30;

const longDate = new Intl.DateTimeFormat("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Panel (Swiss): afiş başlığı, dev kırmızı rakam, numaralı ızgara satırları */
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

  return (
    <SwissPage>
      <Poster
        meta={[
          "GokoFit",
          longDate.format(new Date(`${today}T00:00:00Z`)),
          week ? s.week(week, PROGRAM_WEEKS) : s.noProgram,
          firstName,
        ]}
        title={s.title}
        figure={target ? Math.abs(target - eaten) : eaten}
        figureLabel={!target ? s.figureEaten : over ? s.figureOver : s.figureLeft}
        lead={!target ? s.noTarget : eaten === 0 ? s.empty : over ? s.over(eaten - target) : s.left(eaten, target)}
        links={[
          { href: "/log", label: s.addFood },
          { href: "/workout", label: s.logWorkout },
          { href: "/program", label: s.program },
        ]}
      />

      {cycleEnded && (
        <p role="status" className="border-t-[6px] border-swiss-red py-4 text-lg font-semibold">
          {t.cycle.ended}{" "}
          <Link href="/program" className="text-swiss-red underline">
            {t.cycle.endedLink}
          </Link>
        </p>
      )}

      <Row index="01" title={s.rows.today}>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          <Figure label={s.figures.eaten} value={eaten} note={target ? s.of(target, "kcal") : "kcal"} />
          <Figure
            label={s.figures.protein}
            value={Math.round(dayLog.total.proteinG)}
            note={program ? s.of(program.proteinG, "g") : "g"}
          />
          <Figure label={s.figures.weight} value={last ? last.weightKg.toFixed(1) : "—"} note={last ? `kg, ${formatDayMonth(last.date)}` : s.noWeight} />
          <Figure
            label={s.figures.workouts}
            value={trainingDays ? `${workouts7}/${trainingDays}` : workouts7}
            note={s.last7}
            accent
          />
        </div>
      </Row>

      <Row index="02" title={s.rows.macros}>
        {program ? (
          <div className="divide-y divide-neutral-200 border-y border-neutral-200">
            <Scale label={tr.macros.protein} value={dayLog.total.proteinG} target={program.proteinG} unit="g" />
            <Scale label={tr.macros.carb} value={dayLog.total.carbG} target={program.carbG} unit="g" />
            <Scale label={tr.macros.fat} value={dayLog.total.fatG} target={program.fatG} unit="g" />
          </div>
        ) : (
          <p>{d.noTarget}</p>
        )}
      </Row>

      <Row index="03" title={s.rows.weight}>
        <div className="grid grid-cols-9 gap-x-6 gap-y-8">
          <div className="col-span-9 lg:col-span-5">
            {weights.length > 0 ? (
              <table className="w-full text-sm tabular-nums">
                <thead>
                  <tr className="border-b border-black text-left">
                    <th className="py-2 font-bold">{s.col.date}</th>
                    <th className="py-2 text-right font-bold">{s.col.kg}</th>
                    <th className="py-2 text-right font-bold">{s.col.delta}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {weights
                    .slice(-6)
                    .toReversed()
                    .map((w, i, list) => {
                      const prev = list[i + 1];
                      const delta = prev ? w.weightKg - prev.weightKg : null;
                      return (
                        <tr key={w.date}>
                          <td className="py-2">{formatDayMonth(w.date)}</td>
                          <td className="py-2 text-right font-semibold">{w.weightKg.toFixed(1)}</td>
                          <td className="py-2 text-right text-neutral-500">{delta === null ? "—" : `${delta > 0 ? "+" : ""}${delta.toFixed(1)}`}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            ) : (
              <p className="text-sm">{d.weightTrendEmpty}</p>
            )}
            <Link href="/progress" className="mt-4 inline-block text-sm font-semibold hover:text-swiss-red">
              {s.allProgress} →
            </Link>
          </div>
          <div className="col-span-9 lg:col-span-4">
            <WeighInCard
              due={needsWeighIn(last?.date ?? null, today)}
              last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
            />
          </div>
        </div>
      </Row>

      <Row index="04" title={s.rows.days}>
        {program && program.workoutDays.length > 0 ? (
          <ol className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
            {program.workoutDays.map((day) => (
              <li key={day.id}>
                <Link href="/program/training" className="group block">
                  <MonoPhoto image={day.exercises[0]?.exercise.images[0] ?? null} />
                  <p className="mt-3 text-sm font-bold text-swiss-red tabular-nums">{String(day.dayIndex).padStart(2, "0")}</p>
                  <p className="text-xl leading-tight font-bold tracking-tight group-hover:text-swiss-red">
                    {tr.program.dayKeys[day.key] ?? day.key}
                  </p>
                  <p className="mt-1 text-sm text-neutral-500">
                    {d.exercisesCount(day.exercises.length)}, {tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises))}
                  </p>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p>{d.trainingDaysEmpty}</p>
        )}
      </Row>
    </SwissPage>
  );
}
