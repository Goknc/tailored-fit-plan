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
import { Caption, Door, EmpireOfLight, FloatingPlate, GiltLink, MeltingClock, SurrealPage } from "@/components/surreal/surreal";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const s = t.surreal;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

/** Programım (sürrealist): Işık İmparatorluğu, eriyen saat, mektup gibi hesap, kapılar, uçan tabaklar */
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
      <SurrealPage>
        <h1 className="text-6xl">{t.title}</h1>
        <div className="max-w-xl space-y-4 text-xl">
          <p>{t.empty}</p>
          <p className="text-base text-muted-foreground">{n.floor(floorKcal)}</p>
          <GiltLink href="/settings">{t.editProfile}</GiltLink>
          <GenerateProgramButton hasProgram={false} />
        </div>
      </SurrealPage>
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
      lines: MEALS.map((meal) => {
        const items = rows.filter((r) => r.meal === meal);
        return {
          label: tr.log.meals[meal],
          kcal: `${Math.round(sumMacros(items.map((i) => i.macros)).kcal)} kcal`,
          items: items.map((i) => i.name).join(", "),
          count: items.length,
        };
      }).filter((l) => l.count > 0),
    };
  });

  return (
    <SurrealPage>
      <section className="space-y-6">
        <EmpireOfLight>
          <div className="max-w-md rounded-sm bg-cream/85 p-5 backdrop-blur-sm">
            <p className="text-sm tracking-[0.3em] uppercase">{s.dates(dateFormat.format(program.startDate), dateFormat.format(program.endDate))}</p>
            <h1 className="mt-2 text-5xl leading-none sm:text-6xl">{t.title}</h1>
            <p className="mt-3 text-lg">{s.lead(program.workoutDays.length, program.menuDays.length)}</p>
          </div>
          <div className="hidden flex-col items-center sm:flex">
            <div className="flex size-40 flex-col items-center justify-center rounded-full bg-[radial-gradient(circle_at_40%_35%,#fff8d8,#f1d27a)] text-dusk shadow-[0_0_60px_rgb(255_240_180/0.8)]">
              <span className="text-5xl leading-none font-bold">{program.targetKcal}</span>
              <span className="text-sm italic">{s.sun}</span>
            </div>
          </div>
        </EmpireOfLight>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <Caption>{s.caption}</Caption>
          <div className="flex flex-wrap gap-6">
            <GiltLink href="/program/diet">{tr.nav.diet}</GiltLink>
            <GiltLink href="/program/training">{tr.nav.training}</GiltLink>
            <GiltLink href="/settings">{t.editProfile}</GiltLink>
            <GiltLink href="/program/history">{t.historyLink}</GiltLink>
          </div>
        </div>
      </section>

      <p className="border-l-4 border-gilt bg-cream/80 px-5 py-3 italic">{tr.common.disclaimerBand}</p>

      {cycleEnded && review && (
        <CycleReview
          expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
          observedWeeklyChangeKg={review.observedWeeklyChangeKg}
          suggestion={review.suggestion}
          reviewed={review.reviewed}
        />
      )}

      {/* Hesap mektubu ve eriyen saat */}
      <section className="grid items-center gap-12 lg:grid-cols-2">
        <div className="relative -rotate-1 bg-cream p-8 shadow-[0_24px_40px_-20px_rgb(35_38_58/0.6)]">
          <span aria-hidden className="absolute -top-4 right-8 size-14 rotate-12 border-4 border-dashed border-[#b03a2e] bg-[#e58c7a]/30" />
          <h2 className="text-3xl">{s.letter}</h2>
          <div className="mt-4 space-y-2 text-xl">
            <p>{s.formula.tdee(program.tdee)}</p>
            <p>
              {goalReason}: <strong>{diff >= 0 ? "+" : "−"} {Math.abs(diff)} kcal</strong>
            </p>
            {program.kcalAdjustment !== 0 && <p>{s.formula.adjustment(formatSignedKcal(program.kcalAdjustment))}</p>}
            <p className="border-t border-gilt pt-2 text-2xl font-bold">{s.formula.result(program.targetKcal)}</p>
            <p className="text-base text-muted-foreground">
              {s.formula.macros(program.proteinG, program.carbG, program.fatG)} · {s.formula.change(formatSignedKg(Number(program.expectedWeeklyChangeKg)))}
            </p>
            {program.clampedToFloor && <p className="text-base">{n.clamped(floorKcal)}</p>}
          </div>
          <Caption className="mt-6 text-right text-2xl">{s.letterCaption}</Caption>
        </div>
        <div className="flex flex-col items-center">
          <MeltingClock week={week} total={PROGRAM_WEEKS} />
          <p className="mt-2 text-2xl italic">{s.clock(week, PROGRAM_WEEKS)}</p>
          <p className="max-w-sm text-center text-muted-foreground">{s.clockHint}</p>
        </div>
      </section>

      {/* Kapılar: antrenman günleri ve hareketleri */}
      <section>
        <h2 className="mb-8 text-4xl">{s.doors}</h2>
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {program.workoutDays.map((day) => (
            <Door
              key={day.id}
              href="/program/training"
              number={day.dayIndex}
              title={t.dayKeys[day.key] ?? day.key}
              meta={tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}
            >
              <ul className="space-y-1 bg-cream/80 p-4 text-base">
                {day.exercises.map((e) => (
                  <li key={e.id} className="flex justify-between gap-3">
                    <span>{e.exercise.nameTr ?? e.exercise.nameEn}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {e.sets}×{formatReps(e.repsMin, e.repsMax)}
                    </span>
                  </li>
                ))}
              </ul>
            </Door>
          ))}
        </div>
      </section>

      {/* Uçan tabaklar: menüler */}
      {menus.length > 0 && (
        <section>
          <h2 className="text-4xl">{s.plates}</h2>
          <Caption className="mt-2 mb-10 text-2xl">{s.platesCaption}</Caption>
          <div className="grid gap-12 lg:grid-cols-3">
            {menus.map((m, i) => (
              <FloatingPlate key={m.id} title={t.menus.menu(m.index)} total={`${m.total} kcal`} lines={m.lines} delay={i * 0.8} />
            ))}
          </div>
          <p className="mt-8 text-center">
            <GiltLink href="/program/diet">{s.editMenus}</GiltLink>
          </p>
        </section>
      )}

      <section className="max-w-3xl">
        <h2 className="text-4xl">{t.why}</h2>
        {program.splitAdjusted && <p className="mt-3 font-semibold">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
        <p className="mt-4 text-2xl leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
        <div className="mt-8">
          {!cycleEnded &&
            (availableAt ? (
              <p className="text-muted-foreground">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
            ) : (
              <GenerateProgramButton hasProgram />
            ))}
        </div>
      </section>
    </SurrealPage>
  );
}
