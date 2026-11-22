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
import { Caption, CheckerFloor, Door, FloatingApple, GiltLink, Painting, Sphere, SurrealPage } from "@/components/surreal/surreal";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const s = d.surreal;
const TREND_DAYS = 30;

/** Panel (sürrealist): süzülen elma ve satranç zemin, duvarda tablolar, havada küreler, gökyüzüne açılan kapılar */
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

  return (
    <SurrealPage>
      {/* Sahne: solda metin, sağda süzülen elma; altta satranç zemin */}
      <section className="relative">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-6">
            <p className="text-sm tracking-[0.3em] uppercase">{week ? s.week(week, PROGRAM_WEEKS) : s.noProgram}</p>
            <h1 className="text-[clamp(3rem,6vw,5.5rem)] leading-[0.95]">{s.title(firstName)}</h1>
            <p className="max-w-lg text-2xl leading-snug">
              {!target ? s.noTarget : eaten === 0 ? s.empty : over ? s.over(eaten - target) : s.left(target - eaten)}
            </p>
            <div className="flex flex-wrap gap-6 pt-2">
              <GiltLink href="/log">{s.addFood}</GiltLink>
              <GiltLink href="/workout">{s.logWorkout}</GiltLink>
              <GiltLink href="/program">{s.program}</GiltLink>
            </div>
          </div>
          <div className="flex flex-col items-center">
            <FloatingApple value={target ? Math.abs(target - eaten) : eaten} label={!target ? s.appleNone : over ? s.appleOver : s.appleLeft} />
            <Caption className="mt-4">{s.caption}</Caption>
          </div>
        </div>
        <CheckerFloor className="mt-6" />
      </section>

      {cycleEnded && (
        <p role="status" className="border-l-4 border-gilt bg-cream/80 px-5 py-4 text-xl italic">
          {t.cycle.ended}{" "}
          <Link href="/program" className="font-semibold underline">
            {t.cycle.endedLink}
          </Link>
        </p>
      )}

      {/* Galeri: duvarda asılı tablolar */}
      <section>
        <h2 className="mb-2 text-4xl">{s.gallery}</h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 lg:grid-cols-4">
          <Painting title={s.paintings.eaten} value={eaten} note={target ? s.of(target, "kcal") : "kcal"} tilt={-2} />
          <Painting
            title={s.paintings.protein}
            value={`${Math.round(dayLog.total.proteinG)} g`}
            note={program ? s.of(program.proteinG, "g") : undefined}
            tilt={1.5}
          />
          <Painting title={s.paintings.weight} value={last ? last.weightKg.toFixed(1) : "—"} note={last ? `kg · ${formatDayMonth(last.date)}` : s.noWeight} tilt={-1} />
          <Painting title={s.paintings.workouts} value={trainingDays ? `${workouts7}/${trainingDays}` : workouts7} note={s.last7} tilt={2.5} />
        </div>
      </section>

      {/* Makrolar: havada asılı küreler + tartı */}
      <section className="grid items-end gap-12 lg:grid-cols-[1fr_22rem]">
        <div>
          <h2 className="mb-8 text-4xl">{s.spheres}</h2>
          {program ? (
            <div className="flex flex-wrap items-end justify-around gap-8">
              <Sphere label={tr.macros.protein} value={dayLog.total.proteinG} target={program.proteinG} color="linear-gradient(180deg,#e58c7a,#b03a2e)" />
              <Sphere label={tr.macros.carb} value={dayLog.total.carbG} target={program.carbG} color="linear-gradient(180deg,#8fb6dd,#2b3a67)" />
              <Sphere label={tr.macros.fat} value={dayLog.total.fatG} target={program.fatG} color="linear-gradient(180deg,#f1d27a,#b8913a)" />
            </div>
          ) : (
            <p className="text-xl">{d.noTarget}</p>
          )}
        </div>
        <div className="border-[8px] border-gilt bg-cream/90 shadow-[inset_0_0_0_2px_#e7cf8f]">
          <WeighInCard
            due={needsWeighIn(last?.date ?? null, today)}
            last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
          />
        </div>
      </section>

      {/* Antrenman günleri: gökyüzüne açılan kapılar */}
      <section>
        <h2 className="text-4xl">{s.doors}</h2>
        <Caption className="mt-2 mb-8 text-2xl">{s.doorsCaption}</Caption>
        {program && program.workoutDays.length > 0 ? (
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-4">
            {program.workoutDays.map((day) => (
              <Door
                key={day.id}
                href="/program/training"
                number={day.dayIndex}
                title={tr.program.dayKeys[day.key] ?? day.key}
                meta={`${d.exercisesCount(day.exercises.length)} · ${tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises))}`}
              />
            ))}
          </div>
        ) : (
          <p className="text-xl">{d.trainingDaysEmpty}</p>
        )}
      </section>
    </SurrealPage>
  );
}
