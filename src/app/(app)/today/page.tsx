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
import { Bubble, GlassLink, HoloPage, Prism, Projector } from "@/components/holo/holo";
import { FoilCard } from "@/components/holo/foil-card";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const h = d.holo;
const TREND_DAYS = 30;

/** Panel (holografik): sabun köpüğünde kalori, folyo istatistik kartları, prizma makrolar, hologram günler */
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
  const workouts7 = progress.days.slice(-7).reduce((sum, day) => sum + day.workouts, 0);
  const trainingDays = program?.workoutDays.length ?? 0;
  const firstName = user.name.split(" ")[0];

  const stats = [
    { label: h.stats.eaten, value: eaten, note: target ? h.of(target, "kcal") : "kcal" },
    { label: h.stats.protein, value: `${Math.round(dayLog.total.proteinG)} g`, note: program ? h.of(program.proteinG, "g") : "" },
    { label: h.stats.weight, value: last ? last.weightKg.toFixed(1) : "—", note: last ? `kg · ${formatDayMonth(last.date)}` : h.noWeight },
    { label: h.stats.workouts, value: trainingDays ? `${workouts7}/${trainingDays}` : workouts7, note: h.last7 },
  ];

  return (
    <HoloPage>
      <section className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <p className="glass inline-block rounded-full px-4 py-1.5 font-holo text-xs tracking-[0.2em] uppercase">
            {week ? h.week(week, PROGRAM_WEEKS) : h.noProgram}
          </p>
          <h1 className="chrome text-[clamp(2.8rem,6vw,5.5rem)] leading-[0.95] font-extrabold">{h.title(firstName)}</h1>
          <p className="max-w-lg text-xl text-muted-foreground">
            {!target ? h.noTarget : eaten === 0 ? h.empty : over ? h.over(eaten - target) : h.left(target - eaten)}
          </p>
          <div className="flex flex-wrap gap-3">
            <GlassLink href="/log" primary>
              {h.addFood}
            </GlassLink>
            <GlassLink href="/workout">{h.logWorkout}</GlassLink>
            <GlassLink href="/program">{h.program}</GlassLink>
          </div>
        </div>
        <Bubble value={target ? Math.abs(target - eaten) : eaten} label={!target ? h.bubbleNone : over ? h.bubbleOver : h.bubbleLeft} />
      </section>

      {cycleEnded && (
        <p role="status" className="glass rounded-2xl px-5 py-4">
          {t.cycle.ended}{" "}
          <Link href="/program" className="font-semibold text-primary underline">
            {t.cycle.endedLink}
          </Link>
        </p>
      )}

      <section className="grid grid-cols-2 gap-5 xl:grid-cols-4">
        {stats.map((s) => (
          <FoilCard key={s.label} className="p-6">
            <p className="font-holo text-[11px] tracking-[0.2em] text-[#4a4660] uppercase">{s.label}</p>
            <p className="mt-3 font-holo text-4xl font-extrabold text-[#1f1d2b] tabular-nums">{s.value}</p>
            <p className="mt-1 text-sm text-[#4a4660]">{s.note}</p>
          </FoilCard>
        ))}
      </section>

      <section className="grid items-center gap-10 lg:grid-cols-[1fr_22rem]">
        <div>
          <h2 className="mb-2 text-3xl">{h.prism}</h2>
          <p className="mb-6 text-muted-foreground">{h.prismHint}</p>
          {program ? (
            <Prism
              beams={[
                { label: tr.macros.protein, value: dayLog.total.proteinG, target: program.proteinG, color: "#ff6fb5" },
                { label: tr.macros.carb, value: dayLog.total.carbG, target: program.carbG, color: "#38c6ef" },
                { label: tr.macros.fat, value: dayLog.total.fatG, target: program.fatG, color: "#a98bff" },
              ]}
            />
          ) : (
            <p>{d.noTarget}</p>
          )}
        </div>
        <div className="glass overflow-hidden rounded-[1.5rem]">
          <WeighInCard
            due={needsWeighIn(last?.date ?? null, today)}
            last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-8 text-3xl">{h.projections}</h2>
        {program && program.workoutDays.length > 0 ? (
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {program.workoutDays.map((day) => (
              <Projector
                key={day.id}
                href="/program/training"
                index={day.dayIndex}
                title={tr.program.dayKeys[day.key] ?? day.key}
                meta={`${d.exercisesCount(day.exercises.length)} · ${tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises))}`}
              />
            ))}
          </div>
        ) : (
          <p>{d.trainingDaysEmpty}</p>
        )}
      </section>
    </HoloPage>
  );
}
