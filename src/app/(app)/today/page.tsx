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
import { BrushLink, Byobu, Hanko, Print, ScrollSection, Tanzaku, Tokaido, UkiyoPage, WaveBand, WaveScene } from "@/components/ukiyo/ukiyo";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const u = d.ukiyo;
const TREND_DAYS = 30;

/** Panel (ukiyo-e): baskı çerçevesinde dalga sahnesi, paravan istatistikler, bambu makrolar, Tōkaidō günleri */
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

  const macros = program
    ? [
        { label: tr.macros.protein, value: dayLog.total.proteinG, target: program.proteinG, color: "bg-vermillion" },
        { label: tr.macros.carb, value: dayLog.total.carbG, target: program.carbG, color: "bg-prussian" },
        { label: tr.macros.fat, value: dayLog.total.fatG, target: program.fatG, color: "bg-[#c99a3b]" },
      ]
    : [];

  return (
    <UkiyoPage>
      <Print
        scene={<WaveScene />}
        tanzaku={<Tanzaku title={firstName} sub={week ? u.week(week, PROGRAM_WEEKS) : u.noProgram} />}
        seal={
          <Hanko
            value={target ? Math.abs(target - eaten) : eaten}
            label={!target ? u.sealNone : over ? u.sealOver : u.sealLeft}
          />
        }
        caption={!target ? u.noTarget : eaten === 0 ? u.empty : over ? u.over(eaten - target) : u.left(target - eaten)}
        actions={
          <>
            <BrushLink href="/log" red>
              {u.addFood}
            </BrushLink>
            <BrushLink href="/workout">{u.logWorkout}</BrushLink>
            <BrushLink href="/program">{u.program}</BrushLink>
          </>
        }
      />

      {cycleEnded && (
        <p role="status" className="border-l-4 border-vermillion bg-[#f5ecd8] px-4 py-3">
          {t.cycle.ended}{" "}
          <Link href="/program" className="font-bold text-vermillion underline">
            {t.cycle.endedLink}
          </Link>
        </p>
      )}

      <Byobu
        panels={[
          { label: u.panels.eaten, value: eaten, hint: target ? u.of(target, "kcal") : "kcal" },
          {
            label: u.panels.protein,
            value: `${Math.round(dayLog.total.proteinG)} g`,
            hint: program ? u.of(program.proteinG, "g") : undefined,
          },
          { label: u.panels.weight, value: last ? `${last.weightKg.toFixed(1)}` : "—", hint: last ? `kg · ${formatDayMonth(last.date)}` : u.noWeight },
          { label: u.panels.workouts, value: trainingDays ? `${workouts7}/${trainingDays}` : workouts7, hint: u.last7 },
        ]}
      />

      <ScrollSection title={u.balance}>
        <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
          {/* Bambu makrolar: alttan dolan dikey çubuklar */}
          {macros.length > 0 ? (
            <div className="flex items-end justify-around gap-6 border-b-2 border-sumi pb-0">
              {macros.map((m) => {
                const ratio = Math.min(m.value / m.target, 1);
                return (
                  <div key={m.label} className="flex flex-col items-center gap-3">
                    <span className="text-sm font-bold tabular-nums">
                      {Math.round(m.value)}
                      <span className="text-muted-foreground">/{m.target} g</span>
                    </span>
                    <div className="relative h-56 w-14 overflow-hidden border-2 border-sumi bg-[#f5ecd8]">
                      {/* Bambu boğumları */}
                      {[0.25, 0.5, 0.75].map((y) => (
                        <span key={y} aria-hidden className="absolute inset-x-0 z-10 h-0.5 bg-sumi/40" style={{ bottom: `${y * 100}%` }} />
                      ))}
                      <div className={cn("absolute inset-x-0 bottom-0", m.color, m.value > m.target && "bg-[repeating-linear-gradient(45deg,#c4391d_0_6px,#1c1a17_6px_9px)]")} style={{ height: `${ratio * 100}%` }} />
                    </div>
                    <span className="font-brush text-lg">{m.label}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p>{d.noTarget}</p>
          )}
          <WeighInCard
            due={needsWeighIn(last?.date ?? null, today)}
            last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
          />
        </div>
      </ScrollSection>

      <ScrollSection title={u.road}>
        {program && program.workoutDays.length > 0 ? (
          <Tokaido
            stations={program.workoutDays.map((day) => ({
              key: day.id,
              title: tr.program.dayKeys[day.key] ?? day.key,
              meta: `${d.exercisesCount(day.exercises.length)} · ${tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises))}`,
              href: "/program/training",
            }))}
          />
        ) : (
          <p>{d.trainingDaysEmpty}</p>
        )}
        <p className="mt-6 text-sm text-muted-foreground">
          {u.roadHint} <Link href="/progress" className="font-bold text-indigo underline">{u.allProgress}</Link>
        </p>
      </ScrollSection>

      <WaveBand />
    </UkiyoPage>
  );
}
