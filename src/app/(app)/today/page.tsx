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
import { Boombox, BrickWall, Cassette, GoldChain, HipHopPage, StickerLink, Tag, Tracklist, Vinyl } from "@/components/hiphop/hiphop";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;
const d = tr.dashboard;
const h = d.hiphop;
const TREND_DAYS = 30;

/** Panel (90'lar hip-hop): tuğla duvarda graffiti ve teyp, kasetler, plak ve şarkı listesi */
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

  const bars = program
    ? [
        { label: "P", ratio: dayLog.total.proteinG / program.proteinG, color: "#ff2e88" },
        { label: "K", ratio: dayLog.total.carbG / program.carbG, color: "#00b3a4" },
        { label: "Y", ratio: dayLog.total.fatG / program.fatG, color: "#f5c518" },
        { label: "KCAL", ratio: target ? eaten / target : 0, color: "#7b2cbf" },
      ]
    : [];

  return (
    <HipHopPage>
      <BrickWall>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="space-y-8">
            <p className="inline-block rotate-1 bg-hh-asphalt px-3 py-1 font-sign text-sm text-hh-teal">
              {week ? h.week(week, PROGRAM_WEEKS) : h.noProgram}
            </p>
            <Tag>{h.title(firstName)}</Tag>
            <p className="max-w-md bg-hh-asphalt/80 p-3 text-lg font-semibold">
              {!target ? h.noTarget : eaten === 0 ? h.empty : over ? h.over(eaten - target) : h.left(target - eaten)}
            </p>
            <div className="flex flex-wrap gap-4">
              <StickerLink href="/log">{h.addFood}</StickerLink>
              <StickerLink href="/workout" color="teal" tilt={2}>
                {h.logWorkout}
              </StickerLink>
              <StickerLink href="/program" color="pink" tilt={-1}>
                {h.program}
              </StickerLink>
            </div>
          </div>
          <Boombox value={target ? Math.abs(target - eaten) : eaten} label={!target ? h.lcdNone : over ? h.lcdOver : h.lcdLeft} bars={bars} />
        </div>
      </BrickWall>

      {cycleEnded && (
        <p role="status" className="border-4 border-hh-gold bg-hh-asphalt px-4 py-3 font-semibold">
          {t.cycle.ended}{" "}
          <Link href="/program" className="text-hh-gold underline">
            {t.cycle.endedLink}
          </Link>
        </p>
      )}

      <GoldChain />

      <section>
        <h2 className="mb-6 text-3xl text-hh-gold">{h.tapes}</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <Cassette side="A" title={h.cassettes.eaten} value={eaten} note={target ? h.of(target, "kcal") : "kcal"} color="#ff2e88" />
          <Cassette
            side="B"
            title={h.cassettes.protein}
            value={`${Math.round(dayLog.total.proteinG)}g`}
            note={program ? h.of(program.proteinG, "g") : undefined}
            color="#00b3a4"
          />
          <Cassette side="A" title={h.cassettes.weight} value={last ? last.weightKg.toFixed(1) : "—"} note={last ? `kg · ${formatDayMonth(last.date)}` : h.noWeight} color="#f5c518" />
          <Cassette side="B" title={h.cassettes.workouts} value={trainingDays ? `${workouts7}/${trainingDays}` : workouts7} note={h.last7} color="#7b2cbf" />
        </div>
      </section>

      <GoldChain />

      <section className="grid items-start gap-10 lg:grid-cols-[auto_1fr_22rem]">
        <Vinyl label={h.vinylLabel} sub={week ? h.week(week, PROGRAM_WEEKS) : undefined} className="mx-auto" />
        <div>
          <h2 className="mb-5 text-3xl text-hh-gold">{h.tracks}</h2>
          {program && program.workoutDays.length > 0 ? (
            <Tracklist
              side={h.sideA}
              tracks={program.workoutDays.map((day) => ({
                title: tr.program.dayKeys[day.key] ?? day.key,
                meta: d.exercisesCount(day.exercises.length),
                duration: `${estimateDayMinutes(day.exercises)}:00`,
                href: "/program/training",
              }))}
            />
          ) : (
            <p>{d.trainingDaysEmpty}</p>
          )}
        </div>
        <div className="rounded-xl border-4 border-[#0d0d0d] bg-hh-cream text-hh-asphalt shadow-[6px_6px_0_#f5c518]">
          <WeighInCard
            due={needsWeighIn(last?.date ?? null, today)}
            last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
          />
        </div>
      </section>
    </HipHopPage>
  );
}
