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
import { CollagePage, CutHeading, Cutout, Dymo, Note, Paper, Ransom, Scribble, Staple, Tape, exercisePhoto, foodPhoto, rand, type Scrap } from "@/components/collage/collage";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const c = t.collage;
const DAY_TONES: Scrap[] = ["pink", "mustard", "mint", "cobalt", "red"];
const MENU_TONES: Scrap[] = ["red", "cobalt", "mustard"];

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

/** Programım (kolaj): fidye notu kapak ve fotoğraf kolajı, defter sayfasında hesap, çarpılı takvim, antrenman sayfaları, tarif kartları */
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
      <CollagePage>
        <Ransom text={t.title} seed={6} className="text-7xl" />
        <div className="relative max-w-xl">
          <Tape className="-top-3 left-10" rotate={-5} />
          <Paper tone="cream" torn="both" seed={8}>
            <div className="space-y-4 px-7 py-8">
              <p className="text-lg">{t.empty}</p>
              <p className="font-hand text-xl">{n.floor(floorKcal)}</p>
              <Dymo href="/settings">{t.editProfile}</Dymo>
              <GenerateProgramButton hasProgram={false} />
            </div>
          </Paper>
        </div>
      </CollagePage>
    );
  }

  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  const cycleEnded = review?.programId === program.id && review.ended;
  const availableAt = nextGenerationAt(program.createdAt, new Date());
  const diff = program.targetKcal - program.tdee;
  const goalReason = profile.goal === "LOSE" ? n.reasonLose : profile.goal === "GAIN" ? n.reasonGain : n.reasonMaintain;
  const totalDays = PROGRAM_WEEKS * 7;
  const dayNumber = Math.min(totalDays, Math.max(1, Math.round((Date.parse(`${today}T00:00:00Z`) - program.startDate.getTime()) / 86_400_000) + 1));
  const collage = program.workoutDays.slice(0, 3).map((day) => exercisePhoto(day.exercises[0]?.exercise.images[0]));

  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      meal: item.meal,
      key: item.food.key,
      name: item.food.nameTr,
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    return {
      id: day.id,
      index: day.menuIndex,
      total: Math.round(sumMacros(rows.map((x) => x.macros)).kcal),
      photo: foodPhoto(rows.toSorted((a, b) => b.macros.kcal - a.macros.kcal).find((x) => foodPhoto(x.key))?.key),
      meals: MEALS.map((meal) => {
        const items = rows.filter((x) => x.meal === meal);
        return { meal, names: items.map((i) => i.name), kcal: Math.round(sumMacros(items.map((i) => i.macros)).kcal) };
      }).filter((m) => m.names.length > 0),
    };
  });

  return (
    <CollagePage>
      {/* Kapak + fotoğraf kolajı */}
      <section className="grid items-center gap-16 lg:grid-cols-[1fr_1fr]">
        <div className="space-y-8">
          <Paper tone="news" torn="all" seed={3} rotate={-1} className="inline-block">
            <p className="px-4 py-1.5 text-xs uppercase">
              {c.issue(week, PROGRAM_WEEKS)} · {t.dateRange(dateFormat.format(program.startDate), dateFormat.format(program.endDate))}
            </p>
          </Paper>
          <Ransom text={t.title} seed={6} className="text-[clamp(3.5rem,8.5vw,7.5rem)]" />
          <div className="relative max-w-lg">
            <Tape className="-top-3 right-10" rotate={5} />
            <Paper tone="cream" torn="both" seed={12} rotate={-0.6}>
              <p className="px-6 pt-6 pb-5 text-lg leading-relaxed">{c.lead(program.workoutDays.length, program.menuDays.length, tr.enums.splitType[program.splitType])}</p>
            </Paper>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Dymo href="/program/diet" tone="red" rotate={-2}>
              {tr.nav.diet}
            </Dymo>
            <Dymo href="/program/training" tone="ink" rotate={1}>
              {tr.nav.training}
            </Dymo>
            <Dymo href="/settings" tone="cobalt" rotate={-1}>
              {t.editProfile}
            </Dymo>
            <Dymo href="/program/history" tone="ink" rotate={2}>
              {t.historyLink}
            </Dymo>
          </div>
        </div>

        <div className="relative h-[28rem] sm:h-[32rem]">
          <span aria-hidden className="scrap absolute top-6 left-[8%] size-56 rounded-full bg-scrap-cobalt sm:size-72" />
          <Paper tone="mustard" torn="all" seed={25} rotate={10} className="absolute right-0 bottom-10 h-32 w-48" />
          {collage.map((src, i) => (
            <div key={i} className="absolute w-[56%]" style={{ left: `${[0, 42, 18][i]}%`, top: `${[2, 18, 48][i]}%` }}>
              <Cutout src={src} seed={30 + i} rotate={[-6, 5, -2][i]} fallback={DAY_TONES[i]} className="aspect-[4/3] w-full" />
              <Tape className="-top-2 left-1/3" rotate={[-8, 12, 3][i]} />
            </div>
          ))}
          {/* Çıkartma: günlük hedef */}
          <div className="absolute -right-2 -bottom-2 flex size-44 rotate-[12deg] flex-col items-center justify-center rounded-full bg-scrap-red text-center text-scrap-cream shadow-[3px_6px_10px_rgb(60_40_10/0.35)] ring-4 ring-scrap-cream ring-inset sm:size-52">
            <span className="text-[10px] tracking-[0.25em] uppercase">{c.sticker}</span>
            <span className="font-cut text-5xl leading-none sm:text-6xl">{program.targetKcal}</span>
            <span className="mt-1 text-xs uppercase">{c.kcalDay}</span>
          </div>
        </div>
      </section>

      <div className="relative">
        <Tape className="-top-3 left-6 w-20" rotate={-8} />
        <Paper tone="news" torn="both" seed={36} rotate={0.3}>
          <p className="px-6 pt-4 pb-3 text-xs">{tr.common.disclaimerBand}</p>
        </Paper>
      </div>

      {cycleEnded && review && (
        <div className="relative max-w-3xl">
          <Tape className="-top-3 -left-3" rotate={-25} />
          <div className="scrap -rotate-[0.5deg]">
            <CycleReview
              expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
              observedWeeklyChangeKg={review.observedWeeklyChangeKg}
              suggestion={review.suggestion}
              reviewed={review.reviewed}
            />
          </div>
        </div>
      )}

      {/* Defter sayfasında hesap + çarpılı takvim */}
      <section className="grid items-start gap-14 lg:grid-cols-2">
        <div>
          <CutHeading tone="mustard" note={c.calcNote} seed={41}>
            {c.calc}
          </CutHeading>
          <div className="relative">
            <Paper surface="lined" torn="top" seed={44} rotate={-1}>
              {/* Spiral delikleri */}
              <div aria-hidden className="absolute inset-y-6 left-3 flex flex-col justify-between">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className="size-3.5 rounded-full bg-kraft shadow-[inset_1px_1px_2px_rgb(0_0_0/0.35)]" />
                ))}
              </div>
              <div className="font-hand space-y-0 py-10 pr-6 pl-16 text-[1.65rem] leading-[2rem] sm:pr-10">
                <p className="flex justify-between gap-4">
                  <span>{c.tdee}</span>
                  <span className="tabular-nums">{program.tdee}</span>
                </p>
                <p className="flex justify-between gap-4">
                  <span>{goalReason.toLocaleLowerCase("tr-TR")}</span>
                  <span className="tabular-nums">
                    {diff >= 0 ? "+" : "−"} {Math.abs(diff)}
                  </span>
                </p>
                {program.kcalAdjustment !== 0 && (
                  <p className="flex justify-between gap-4">
                    <span>{c.adjustment}</span>
                    <span className="tabular-nums">{formatSignedKcal(program.kcalAdjustment)}</span>
                  </p>
                )}
                <div className="relative h-8">
                  <Scribble kind="underline" color="#171512" width={2.5} className="top-2 right-0 h-3 w-40" />
                </div>
                <p className="flex items-center justify-between gap-4 text-scrap-red">
                  <span>{c.result} =</span>
                  <span className="relative px-3 text-5xl leading-none tabular-nums">
                    {program.targetKcal}
                    <Scribble kind="circle" className="-top-4 -left-3 h-[calc(100%+2rem)] w-[calc(100%+1.5rem)]" />
                  </span>
                </p>
                <p className="pt-8">{c.macros(program.proteinG, program.carbG, program.fatG)}</p>
                <p className="text-xl text-scrap-ink/70">{c.change(formatSignedKg(Number(program.expectedWeeklyChangeKg)), floorKcal)}</p>
                {program.clampedToFloor && <p className="text-xl text-scrap-red">{n.clamped(floorKcal)}</p>}
              </div>
            </Paper>
          </div>
        </div>

        <div>
          <CutHeading tone="ink" note={c.cycleNote(dayNumber, Math.max(0, totalDays - dayNumber))} seed={47} rotate={1.5}>
            {c.cycle}
          </CutHeading>
          <div className="relative">
            <Staple className="-top-1 left-1/4 rotate-3" />
            <Staple className="-top-1 right-1/4 -rotate-2" />
            <Paper surface="grid" torn="bottom" seed={49} rotate={1.2}>
              <div className="space-y-2 p-5 sm:p-7">
                {Array.from({ length: PROGRAM_WEEKS }, (_, w) => (
                  <div key={w} className="grid grid-cols-[3rem_repeat(7,1fr)] items-center gap-1.5">
                    <span className="font-hand text-xl">{c.weekLabel(w + 1)}</span>
                    {Array.from({ length: 7 }, (_, dd) => {
                      const num = w * 7 + dd + 1;
                      return (
                        <span key={dd} aria-current={num === dayNumber ? "date" : undefined} className="relative flex aspect-square items-center justify-center border border-scrap-ink/25 bg-white/60 text-sm">
                          {num}
                          {num < dayNumber && <Scribble kind="cross" width={2.5} className="inset-1.5 h-[calc(100%-0.75rem)] w-[calc(100%-0.75rem)]" />}
                          {num === dayNumber && <Scribble kind="circle" width={3} className="-inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)]" color="#2c49c9" />}
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            </Paper>
          </div>
          <Note className="mt-6 text-xl text-scrap-ink/80" rotate={-1}>
            {t.overview.cycleHint}
          </Note>
        </div>
      </section>

      {/* Antrenman sayfaları */}
      <section>
        <CutHeading tone="red" note={c.trainingNote} seed={52}>
          {c.training}
        </CutHeading>
        <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 xl:grid-cols-4">
          {program.workoutDays.map((day, i) => {
            const tone = DAY_TONES[i % DAY_TONES.length];
            return (
              <div key={day.id} className="relative" style={{ transform: `rotate(${((rand(60, i) - 0.5) * 4).toFixed(1)}deg)` }}>
                <Paper tone="cream" torn="bottom" seed={70 + i} className="h-full">
                  <div className="p-4 pb-8">
                    <Link href="/program/training" className="relative block">
                      <Cutout src={exercisePhoto(day.exercises[0]?.exercise.images[0])} seed={80 + i} fallback={tone} rotate={(rand(61, i) - 0.5) * 6} className="aspect-[4/3] w-full" />
                    </Link>
                    <h3 className="font-cut mt-5 text-2xl leading-tight uppercase">{t.dayKeys[day.key] ?? day.key}</h3>
                    <p className="font-hand text-xl text-scrap-red">{tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}</p>
                    <ol className="mt-3 divide-y divide-dashed divide-scrap-ink/25 text-xs">
                      {day.exercises.map((e, j) => (
                        <li key={e.id} className="flex justify-between gap-3 py-1.5">
                          <span>
                            {j + 1}. {e.exercise.nameTr ?? e.exercise.nameEn}
                          </span>
                          <span className="shrink-0">
                            {e.sets}×{formatReps(e.repsMin, e.repsMax)}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </Paper>
                <Paper tone={tone} torn="all" seed={90 + i} rotate={-8} className="absolute -top-5 -left-4 z-10">
                  <span className="font-cut block px-3 pt-1.5 pb-1 text-3xl leading-none">{String(day.dayIndex).padStart(2, "0")}</span>
                </Paper>
                <Tape className="-top-3 right-6 w-20" rotate={12} />
              </div>
            );
          })}
        </div>
      </section>

      {/* Menüler: tarif kartları */}
      {menus.length > 0 && (
        <section>
          <CutHeading tone="cobalt" note={c.menusNote} seed={57} rotate={-1}>
            {c.menus}
          </CutHeading>
          <div className="grid gap-x-8 gap-y-14 lg:grid-cols-3">
            {menus.map((m, i) => (
              <div key={m.id} className="relative" style={{ transform: `rotate(${((rand(65, i) - 0.5) * 3).toFixed(1)}deg)` }}>
                <div className="scrap border-t-[6px] bg-scrap-cream" style={{ borderTopColor: `var(--color-scrap-${MENU_TONES[i % MENU_TONES.length]})` }}>
                  <div className="lined px-5 pt-5 pb-6">
                    <div className="flex items-start gap-4">
                      <div className="relative w-28 shrink-0">
                        <Cutout src={m.photo} color seed={110 + i} rotate={-6} fallback="mint" className="aspect-square w-full" sizes="112px" />
                        <Tape className="-top-2 -left-3 w-14" rotate={-35} />
                      </div>
                      <div className="min-w-0 flex-1 pl-8">
                        <h3 className="font-mag text-3xl leading-tight">{t.menus.menu(m.index)}</h3>
                        <p className="font-hand text-2xl text-scrap-red">{m.total} kcal</p>
                      </div>
                    </div>
                    <dl className="mt-4 space-y-0 pl-8 text-xs leading-[2rem]">
                      {m.meals.map((meal) => (
                        <div key={meal.meal}>
                          <div className="flex justify-between gap-3">
                            <dt className="font-cut uppercase">{tr.log.meals[meal.meal]}</dt>
                            <dd>{meal.kcal} kcal</dd>
                          </div>
                          <dd className="font-hand truncate text-lg leading-[2rem] text-scrap-cobalt">{meal.names.join(", ")}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-10">
            <Dymo href="/program/diet" tone="cobalt">
              {c.editMenus} →
            </Dymo>
          </div>
        </section>
      )}

      {/* Neden: daktilo kâğıdı ve ataç */}
      <section className="relative max-w-3xl">
        <span aria-hidden className="absolute -top-5 left-12 z-20 h-16 w-6 rounded-full border-[3px] border-zinc-500 border-b-transparent" />
        <Paper tone="cream" torn="bottom" seed={120} rotate={-0.8}>
          <div className="px-8 pt-10 pb-12 sm:px-12">
            <Ransom as="h2" text={c.why} seed={9} className="text-4xl sm:text-5xl" />
            {program.splitAdjusted && <p className="font-hand mt-4 text-xl text-scrap-red">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
            <p className="mt-6 text-base leading-loose whitespace-pre-line">{program.aiExplanation}</p>
            <div className="mt-8 max-w-sm">
              {!cycleEnded &&
                (availableAt ? (
                  <p className="font-hand text-xl">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
                ) : (
                  <GenerateProgramButton hasProgram />
                ))}
            </div>
          </div>
        </Paper>
      </section>
    </CollagePage>
  );
}
