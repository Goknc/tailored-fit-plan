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
import { CollagePage, CutHeading, Cutout, Dymo, Note, Paper, PaperStrip, Ransom, Scribble, Staple, Tape, exercisePhoto, rand, type Scrap } from "@/components/collage/collage";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const c = d.collage;
const TREND_DAYS = 30;
const DAY_TONES: Scrap[] = ["pink", "mustard", "mint", "cobalt", "red"];

const shortDate = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Panel (kolaj): fidye notu başlık, kesik fotoğraf üstünde kalan kalori, kâğıt parçaları, kâğıt şerit makrolar, polaroid günler */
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
  const coverPhoto = exercisePhoto(program?.workoutDays[0]?.exercises[0]?.exercise.images[0]);

  const stats: { tone: Scrap; label: string; value: string | number; note?: string; rotate: number }[] = [
    { tone: "cream", label: c.stats.eaten, value: eaten, note: target ? c.of(target, "kcal") : "kcal", rotate: -2 },
    { tone: "pink", label: c.stats.protein, value: `${Math.round(dayLog.total.proteinG)}g`, note: program ? c.of(program.proteinG, "g") : undefined, rotate: 1.5 },
    { tone: "mint", label: c.stats.weight, value: last ? last.weightKg.toFixed(1) : "—", note: last ? `kg · ${formatDayMonth(last.date)}` : c.noWeight, rotate: -1 },
    { tone: "mustard", label: c.stats.workouts, value: trainingDays ? `${workouts7}/${trainingDays}` : workouts7, note: c.last7, rotate: 2.5 },
  ];

  return (
    <CollagePage>
      {/* Kapak: fidye notu başlık + kesik fotoğraf üstünde kalan kalori */}
      <section className="grid items-center gap-16 lg:grid-cols-[1fr_1.05fr]">
        <div className="space-y-8">
          <Paper tone="news" torn="all" seed={2} rotate={-1} className="inline-block">
            <p className="px-4 py-1.5 text-xs uppercase">
              {c.issue(week, PROGRAM_WEEKS)} · {shortDate.format(new Date(`${today}T00:00:00Z`))} · {firstName}
            </p>
          </Paper>
          <Ransom text={c.title} seed={4} className="text-[clamp(4rem,10vw,8.5rem)]" />
          <div className="relative max-w-lg">
            <Tape className="-top-3 left-8" rotate={-6} />
            <Paper tone="cream" torn="both" seed={9} rotate={0.8}>
              <p className="px-6 pt-6 pb-5 text-lg leading-relaxed">
                {!target ? c.noTarget : eaten === 0 ? c.empty : over ? c.over(eaten - target) : c.left(target - eaten)}
              </p>
            </Paper>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Dymo href="/log" tone="red" rotate={-2}>
              + {c.addFood}
            </Dymo>
            <Dymo href="/workout" tone="ink" rotate={1.5}>
              {c.logWorkout}
            </Dymo>
            <Dymo href="/program" tone="cobalt" rotate={-1}>
              {c.program}
            </Dymo>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-xl pb-16">
          <Paper tone="mustard" torn="all" seed={21} rotate={6} className="absolute -top-6 -right-2 h-40 w-40 sm:h-52 sm:w-52" />
          <Cutout src={coverPhoto} seed={13} rotate={-3} className="aspect-[4/3] w-[92%]" />
          <Tape className="-top-2 left-1/3" rotate={3} />
          <div className="absolute right-0 -bottom-2 sm:right-2">
            <Paper tone="pink" torn="all" seed={17} rotate={-4}>
              <div className="px-7 pt-5 pb-4 text-center">
                <p className="font-cut text-[clamp(4.5rem,11vw,8rem)] leading-none tracking-tighter">{target ? Math.abs(target - eaten) : eaten}</p>
                <p className="mt-1 text-sm uppercase">{!target ? c.kcal : over ? c.kcalOver : c.kcalLeft}</p>
              </div>
            </Paper>
            <Scribble kind="circle" className="-top-5 -left-6 h-[calc(100%+2.5rem)] w-[calc(100%+3rem)]" />
            {target && (
              <div className="absolute -bottom-4 -left-44 hidden w-44 sm:block">
                <Note rotate={-8}>{over ? c.noteOver : c.noteLeft}</Note>
                <Scribble kind="arrow" className="top-6 left-28 h-12 w-20" />
                <p className="font-hand mt-1 text-lg text-scrap-ink/70" style={{ transform: "rotate(-6deg)" }}>
                  {c.noteEaten(eaten, target)}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {cycleEnded && (
        <div className="relative max-w-2xl">
          <Tape className="-top-3 -left-3" rotate={-25} />
          <Paper tone="mustard" torn="all" seed={31} rotate={-0.5}>
            <p role="status" className="px-6 py-4 text-sm">
              {t.cycle.ended}{" "}
              <Link href="/program" className="font-cut underline">
                {t.cycle.endedLink}
              </Link>
            </p>
          </Paper>
        </div>
      )}

      {/* Kâğıt parçaları */}
      <section className="grid grid-cols-2 gap-x-6 gap-y-10 xl:grid-cols-4">
        {stats.map((s, i) => (
          <div key={s.label} className="relative">
            {i % 2 === 0 ? <Tape className="-top-3 left-1/2 -translate-x-1/2" rotate={i * 3 - 4} /> : <Staple className="top-3 left-6 -rotate-12" />}
            <Paper tone={s.tone} torn={i % 2 === 0 ? "bottom" : "all"} seed={40 + i} rotate={s.rotate} className="h-full">
              <div className="px-5 pt-7 pb-6">
                <p className="text-xs uppercase">{s.label}</p>
                <p className="font-mag mt-3 text-5xl leading-none tabular-nums sm:text-6xl">{s.value}</p>
                {s.note && <p className="font-hand mt-2 text-xl">{s.note}</p>}
              </div>
            </Paper>
          </div>
        ))}
      </section>

      {/* Makrolar: kâğıt şeritler + tartı kartı */}
      <section className="grid items-start gap-12 lg:grid-cols-[1fr_24rem]">
        <div>
          <CutHeading tone="cobalt" note={c.macrosNote} seed={51}>
            {c.macros}
          </CutHeading>
          <Paper surface="lined" torn="top" seed={55} rotate={-0.4}>
            <div className="space-y-12 py-14 pr-6 pl-16 sm:pr-10">
              {program ? (
                <>
                  <PaperStrip label={tr.macros.protein} value={dayLog.total.proteinG} target={program.proteinG} tone="pink" seed={61} targetLabel={c.target} />
                  <PaperStrip label={tr.macros.carb} value={dayLog.total.carbG} target={program.carbG} tone="mustard" seed={62} targetLabel={c.target} />
                  <PaperStrip label={tr.macros.fat} value={dayLog.total.fatG} target={program.fatG} tone="mint" seed={63} targetLabel={c.target} />
                </>
              ) : (
                <p>{d.noTarget}</p>
              )}
            </div>
          </Paper>
        </div>
        <div className="relative lg:mt-24">
          <Tape className="-top-3 -left-4" rotate={-30} />
          <Tape className="-top-3 -right-4" rotate={30} />
          <div className="scrap rotate-[1.5deg] [&>section]:rounded-none [&>section]:border-0 [&>section]:border-t-4 [&>section]:border-t-scrap-red [&>section]:p-6">
            <WeighInCard
              due={needsWeighIn(last?.date ?? null, today)}
              last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
            />
          </div>
        </div>
      </section>

      {/* Antrenman günleri: polaroidler */}
      <section>
        <CutHeading tone="red" note={c.daysNote} seed={71} rotate={1}>
          {c.days}
        </CutHeading>
        {program && program.workoutDays.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-4">
            {program.workoutDays.map((day, i) => {
              const tone = DAY_TONES[i % DAY_TONES.length];
              return (
                <Link key={day.id} href="/program/training" className="lift relative block" style={{ transform: `rotate(${((rand(80, i) - 0.5) * 7).toFixed(1)}deg)` }}>
                  <Tape className="-top-3 left-1/2 -translate-x-1/2" rotate={(rand(81, i) - 0.5) * 14} />
                  <div className="scrap bg-white p-3 pb-5">
                    <Cutout src={exercisePhoto(day.exercises[0]?.exercise.images[0])} seed={90 + i} fallback={tone} className="aspect-square w-full" />
                    <p className="font-hand mt-3 text-3xl leading-none">{tr.program.dayKeys[day.key] ?? day.key}</p>
                    <p className="mt-1 text-xs uppercase">
                      {d.exercisesCount(day.exercises.length)} · {tr.trainingPlan.durationValue(estimateDayMinutes(day.exercises))}
                    </p>
                  </div>
                  <Paper tone={tone} torn="all" seed={100 + i} rotate={-8} className="absolute -top-4 -left-4">
                    <span className="font-cut block px-3 pt-1.5 pb-1 text-3xl leading-none">{String(day.dayIndex).padStart(2, "0")}</span>
                  </Paper>
                </Link>
              );
            })}
          </div>
        ) : (
          <p>{d.trainingDaysEmpty}</p>
        )}
      </section>
    </CollagePage>
  );
}
