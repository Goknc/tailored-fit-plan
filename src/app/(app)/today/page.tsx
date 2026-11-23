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
import { Duotone, InkBlock, MacroOverprint, Misprint, PrintArea, RisoPage, TypeLink, exercisePhoto } from "@/components/riso/riso";
import { Panel } from "@/components/dashboard/ui";
import { WeightTrendChart } from "@/components/dashboard/weight-trend-chart";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const r = d.riso;
const TREND_DAYS = 30;
const PHOTO_INKS = ["pink", "blue", "yellow"] as const;

const shortDate = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

/** Panel (risograph): fanzin kapağı, mürekkep blokları, üst üste binen makro daireleri, duoton gün sayfaları */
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
  const weights = progress.days.flatMap((day) => (day.weightKg === null ? [] : [{ date: day.date, weightKg: day.weightKg }]));
  const trainingDays = program?.workoutDays.length ?? 0;
  const firstName = user.name.split(" ")[0];
  const coverPhoto = exercisePhoto(program?.workoutDays[0]?.exercises[0]?.exercise.images[0]);

  return (
    <RisoPage>
      {/* Kapak */}
      <PrintArea>
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div className="space-y-6">
            <p className="font-type text-xs uppercase">
              {r.issue(week ?? 0, PROGRAM_WEEKS)} · {shortDate.format(new Date(`${today}T00:00:00Z`))} · {firstName}
            </p>
            <Misprint as="h1" className="text-[clamp(3.5rem,9vw,8rem)] leading-[0.85]">
              {r.title}
            </Misprint>
            <p className="max-w-md text-xl">
              {!target ? r.noTarget : eaten === 0 ? r.empty : over ? r.over(eaten - target) : r.left(target - eaten)}
            </p>
            <div className="flex flex-wrap gap-5">
              <TypeLink href="/log" ink="pink">
                {r.addFood}
              </TypeLink>
              <TypeLink href="/workout" ink="yellow">
                {r.logWorkout}
              </TypeLink>
              <TypeLink href="/program" ink="blue">
                {r.program}
              </TypeLink>
            </div>
          </div>
          <div className="relative">
            <Duotone src={coverPhoto} ink="pink" className="aspect-[4/3] w-full" />
            <div className="absolute -bottom-10 left-4 bg-riso-paper px-4 pt-2 pb-3 sm:left-8">
              <Misprint as="p" base="blue" over="yellow" offset={[6, 4]} className="text-[clamp(5rem,13vw,10rem)] leading-none font-extrabold tracking-tighter">
                {target ? Math.abs(target - eaten) : eaten}
              </Misprint>
              <p className="font-type text-sm uppercase">{!target ? r.kcal : over ? r.kcalOver : r.kcalLeft}</p>
            </div>
          </div>
        </div>
      </PrintArea>

      {cycleEnded && (
        <p role="status" className="font-type border-2 border-riso-ink bg-riso-yellow px-5 py-3 text-sm">
          {t.cycle.ended}{" "}
          <Link href="/program" className="font-semibold underline">
            {t.cycle.endedLink}
          </Link>
        </p>
      )}

      {/* Mürekkep blokları */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <InkBlock ink="pink" shape="yellow" label={r.stats.eaten} value={eaten} note={target ? r.of(target, "kcal") : "kcal"} />
        <InkBlock
          ink="yellow"
          shape="blue"
          label={r.stats.protein}
          value={`${Math.round(dayLog.total.proteinG)}g`}
          note={program ? r.of(program.proteinG, "g") : undefined}
        />
        <InkBlock ink="blue" shape="pink" label={r.stats.weight} value={last ? last.weightKg.toFixed(1) : "—"} note={last ? `kg · ${formatDayMonth(last.date)}` : r.noWeight} />
        <InkBlock ink="yellow" shape="pink" label={r.stats.workouts} value={trainingDays ? `${workouts7}/${trainingDays}` : workouts7} note={r.last7} />
      </section>

      {/* Makrolar + tartı */}
      <section className="grid items-start gap-12 lg:grid-cols-[1fr_22rem]">
        <div>
          <Misprint as="h2" base="pink" over="blue" offset={[3, 2]} className="mb-6 text-4xl">
            {r.macros}
          </Misprint>
          {program ? (
            <MacroOverprint
              items={[
                { label: tr.macros.protein, value: dayLog.total.proteinG, target: program.proteinG, ink: "pink" },
                { label: tr.macros.carb, value: dayLog.total.carbG, target: program.carbG, ink: "blue" },
                { label: tr.macros.fat, value: dayLog.total.fatG, target: program.fatG, ink: "yellow" },
              ]}
            />
          ) : (
            <p>{d.noTarget}</p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="font-type text-xs">{r.macrosHint}</p>
            <TypeLink href="/log" ink="pink">
              {tr.nav.foodLog}
            </TypeLink>
          </div>
        </div>
        <div className="space-y-8">
          <WeighInCard
            due={needsWeighIn(last?.date ?? null, today)}
            last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
          />
          <Panel
            title={d.weightTrend}
            id="trend-title"
            ink="blue"
            action={
              <TypeLink href="/progress" ink="blue">
                {d.seeAll}
              </TypeLink>
            }
          >
            {weights.length > 0 ? <WeightTrendChart points={weights} height={180} /> : <p className="text-sm text-muted-foreground">{d.weightTrendEmpty}</p>}
          </Panel>
        </div>
      </section>

      {/* Antrenman günleri: duoton fotoğraflı fanzin sayfaları */}
      <section>
        <Misprint as="h2" base="blue" over="pink" offset={[3, 2]} className="mb-6 text-4xl">
          {r.days}
        </Misprint>
        {program && program.workoutDays.length > 0 ? (
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            {program.workoutDays.map((day, i) => (
              <Link key={day.id} href="/program/training" className="group block">
                <div className="relative">
                  <Duotone src={exercisePhoto(day.exercises[0]?.exercise.images[0])} ink={PHOTO_INKS[i % 3]} className="aspect-[3/4] w-full transition-transform group-hover:-rotate-1" />
                  <span className="absolute top-3 left-3 bg-riso-paper px-2 pt-1">
                    <Misprint base="blue" over="pink" className="text-5xl leading-none font-extrabold">
                      {String(day.dayIndex).padStart(2, "0")}
                    </Misprint>
                  </span>
                </div>
                <p className="mt-3 text-2xl leading-tight font-extrabold">{tr.program.dayKeys[day.key] ?? day.key}</p>
                <p className="font-type text-xs uppercase">
                  {d.exercisesCount(day.exercises.length)} · {tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises))}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p>{d.trainingDaysEmpty}</p>
        )}
      </section>
    </RisoPage>
  );
}
