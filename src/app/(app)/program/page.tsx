import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import { estimateDayMinutes, formatReps, formatSignedKcal, formatSignedKg, PROGRAM_WEEKS, programWeek } from "@/domain/training/program-view";
import { getCycleReview } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { nextGenerationAt } from "@/domain/program-limit";
import { CdDisc, GlassLink, HoloPage, Projector } from "@/components/holo/holo";
import { FoilCard } from "@/components/holo/foil-card";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const h = t.holo;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

/** Programım (holografik): nadir holo program kartı, cam hesap paneli, CD diski haftalar, hologram günler, folyo menüler */
export default async function ProgramPage() {
  const user = await requireOnboardedUser();

  const today = todayIn();
  const [profile, program, review] = await Promise.all([
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id }, select: { sex: true, goal: true } }),
    getActiveProgram(user.id),
    getCycleReview(user.id, today),
  ]);
  const floorKcal = MIN_KCAL[profile.sex];

  if (!program) {
    return (
      <HoloPage>
        <h1 className="chrome text-6xl font-extrabold">{t.title}</h1>
        <div className="glass max-w-xl space-y-4 rounded-[1.5rem] p-6">
          <p className="text-lg">{t.empty}</p>
          <p className="text-sm text-muted-foreground">{n.floor(floorKcal)}</p>
          <GlassLink href="/settings">{t.editProfile}</GlassLink>
          <GenerateProgramButton hasProgram={false} />
        </div>
      </HoloPage>
    );
  }

  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  const cycleEnded = review?.programId === program.id && review.ended;
  const availableAt = nextGenerationAt(program.createdAt, new Date());
  const diff = program.targetKcal - program.tdee;
  const goalReason = profile.goal === "LOSE" ? n.reasonLose : profile.goal === "GAIN" ? n.reasonGain : n.reasonMaintain;

  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      meal: item.meal,
      name: item.food.nameTr,
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    return {
      id: day.id,
      index: day.menuIndex,
      total: Math.round(sumMacros(rows.map((r) => r.macros)).kcal),
      meals: MEALS.map((meal) => {
        const items = rows.filter((r) => r.meal === meal);
        return { meal, names: items.map((i) => i.name), kcal: Math.round(sumMacros(items.map((i) => i.macros)).kcal) };
      }).filter((m) => m.names.length > 0),
    };
  });

  return (
    <HoloPage>
      {/* Holo koleksiyon kartı + başlık */}
      <section className="grid items-center gap-12 lg:grid-cols-[1fr_auto]">
        <div className="space-y-6">
          <p className="glass inline-block rounded-full px-4 py-1.5 font-holo text-xs tracking-[0.2em] uppercase">
            {dateFormat.format(program.startDate)} – {dateFormat.format(program.endDate)}
          </p>
          <h1 className="chrome text-[clamp(3rem,7vw,6rem)] leading-[0.95] font-extrabold">{t.title}</h1>
          <p className="max-w-lg text-xl text-muted-foreground">{h.lead(program.workoutDays.length, program.menuDays.length)}</p>
          <div className="flex flex-wrap gap-3">
            <GlassLink href="/program/diet" primary>
              {tr.nav.diet}
            </GlassLink>
            <GlassLink href="/program/training">{tr.nav.training}</GlassLink>
            <GlassLink href="/settings">{t.editProfile}</GlassLink>
            <GlassLink href="/program/history">{t.historyLink}</GlassLink>
          </div>
        </div>
        <FoilCard className="mx-auto w-80 p-4" tilt={14}>
          <div className="rounded-[1.1rem] border-2 border-white/90 bg-white/35 p-4 backdrop-blur-sm">
            <div className="flex items-baseline justify-between">
              <span className="font-holo text-sm font-extrabold">{h.cardName}</span>
              <span className="font-holo text-xs">★ {h.rare}</span>
            </div>
            <div className="mt-3 flex aspect-[4/3] flex-col items-center justify-center rounded-xl bg-[radial-gradient(circle_at_50%_40%,#ffffff,#e6dcff_55%,#c9f2ff)] shadow-inner">
              <span className="font-holo text-6xl font-extrabold text-[#1f1d2b]">{program.targetKcal}</span>
              <span className="font-holo text-[11px] tracking-[0.25em] uppercase">{h.cardKcal}</span>
            </div>
            <dl className="mt-3 space-y-1 text-sm text-[#1f1d2b]">
              {[
                [h.attr.split, tr.enums.splitType[program.splitType]],
                [h.attr.days, String(program.workoutDays.length)],
                [h.attr.protein, `${program.proteinG} g`],
                [h.attr.change, `${formatSignedKg(Number(program.expectedWeeklyChangeKg))} kg/hf`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-white/70 pb-1">
                  <dt className="text-[#4a4660]">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-center font-holo text-[10px] tracking-widest text-[#4a4660]">
              {h.week(week, PROGRAM_WEEKS)}
            </p>
          </div>
        </FoilCard>
      </section>

      <p className="glass rounded-2xl px-5 py-3 text-sm text-muted-foreground">{tr.common.disclaimerBand}</p>

      {cycleEnded && review && (
        <div className="glass rounded-[1.5rem] p-4">
          <CycleReview
            expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
            observedWeeklyChangeKg={review.observedWeeklyChangeKg}
            suggestion={review.suggestion}
            reviewed={review.reviewed}
          />
        </div>
      )}

      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div className="glass rounded-[1.5rem] p-7">
          <h2 className="text-2xl">{h.calc}</h2>
          <dl className="mt-4 space-y-2 text-lg">
            {[
              [h.tdee, `${program.tdee} kcal`],
              [goalReason, `${diff >= 0 ? "+" : "−"} ${Math.abs(diff)} kcal`],
              ...(program.kcalAdjustment !== 0 ? [[h.adjustment, `${formatSignedKcal(program.kcalAdjustment)} kcal`]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 border-b border-white/80 pb-2">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 pt-1">
              <dt className="font-holo text-base font-semibold">{h.result}</dt>
              <dd className="chrome font-holo text-2xl font-extrabold">{program.targetKcal} kcal</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">
            {h.macros(program.proteinG, program.carbG, program.fatG)} · {h.floor(floorKcal)}
          </p>
          {program.clampedToFloor && <p className="mt-2 text-sm font-semibold">{n.clamped(floorKcal)}</p>}
        </div>
        <div>
          <h2 className="mb-6 text-2xl">{h.cycle}</h2>
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {Array.from({ length: PROGRAM_WEEKS }, (_, i) => (
              <CdDisc key={i} label={h.track(i + 1)} sub={h.weekNames[i]} active={i + 1 === week} done={i + 1 < week} />
            ))}
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-8 text-3xl">{h.projections}</h2>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {program.workoutDays.map((day) => (
            <Projector
              key={day.id}
              href="/program/training"
              index={day.dayIndex}
              title={t.dayKeys[day.key] ?? day.key}
              meta={tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}
            >
              <ul className="glass space-y-1 rounded-2xl p-4 text-sm">
                {day.exercises.map((e) => (
                  <li key={e.id} className="flex justify-between gap-3">
                    <span>{e.exercise.nameTr ?? e.exercise.nameEn}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {e.sets}×{formatReps(e.repsMin, e.repsMax)}
                    </span>
                  </li>
                ))}
              </ul>
            </Projector>
          ))}
        </div>
      </section>

      {menus.length > 0 && (
        <section>
          <h2 className="mb-6 text-3xl">{h.menus}</h2>
          <div className="grid gap-6 lg:grid-cols-3">
            {menus.map((m) => (
              <FoilCard key={m.id} className="p-6">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-xl text-[#1f1d2b]">{t.menus.menu(m.index)}</h3>
                  <span className="font-holo text-sm font-semibold text-[#1f1d2b] tabular-nums">{m.total} kcal</span>
                </div>
                <dl className="mt-4 space-y-2 text-sm text-[#1f1d2b]">
                  {m.meals.map((meal) => (
                    <div key={meal.meal} className="rounded-xl bg-white/45 px-3 py-2">
                      <div className="flex justify-between gap-3">
                        <dt className="font-semibold">{tr.log.meals[meal.meal]}</dt>
                        <dd className="tabular-nums">{meal.kcal} kcal</dd>
                      </div>
                      <dd className="text-[#4a4660]">{meal.names.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </FoilCard>
            ))}
          </div>
          <p className="mt-6">
            <Link href="/program/diet" className="font-holo text-sm font-semibold text-primary underline">
              {h.editMenus}
            </Link>
          </p>
        </section>
      )}

      <section className="glass max-w-3xl rounded-[1.5rem] p-7">
        <h2 className="text-2xl">{t.why}</h2>
        {program.splitAdjusted && <p className="mt-3 font-semibold">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
        <p className="mt-4 text-lg leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
        <div className="mt-6">
          {!cycleEnded &&
            (availableAt ? (
              <p className="text-sm text-muted-foreground">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
            ) : (
              <GenerateProgramButton hasProgram />
            ))}
        </div>
      </section>
    </HoloPage>
  );
}
