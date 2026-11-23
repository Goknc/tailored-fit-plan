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
import { CycleCalendar, Duotone, INK, Misprint, PrintArea, RisoPage, TypeLink, exercisePhoto, foodPhoto } from "@/components/riso/riso";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const r = t.riso;
const PHOTO_INKS = ["pink", "blue", "yellow"] as const;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" });

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

/** Programım (risograph): fanzin kapağı ve fotoğraf kolajı, daktilo hesap eki, 28 gün takvim, duoton sayfalar */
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
      <RisoPage>
        <Misprint as="h1" className="text-7xl">
          {t.title}
        </Misprint>
        <div className="max-w-xl space-y-4">
          <p className="text-xl">{t.empty}</p>
          <p className="font-type text-sm">{n.floor(floorKcal)}</p>
          <TypeLink href="/settings">{t.editProfile}</TypeLink>
          <GenerateProgramButton hasProgram={false} />
        </div>
      </RisoPage>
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
    <RisoPage>
      {/* Kapak + kolaj */}
      <PrintArea>
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-6">
            <p className="font-type text-xs uppercase">
              {r.issue(week, PROGRAM_WEEKS)} · {dateFormat.format(program.startDate)} – {dateFormat.format(program.endDate)}
            </p>
            <Misprint as="h1" className="text-[clamp(3.5rem,9vw,7.5rem)] leading-[0.85]">
              {t.title}
            </Misprint>
            <p className="max-w-md text-xl">{r.lead(program.workoutDays.length, program.menuDays.length, tr.enums.splitType[program.splitType])}</p>
            <div className="flex flex-wrap gap-5">
              <TypeLink href="/program/diet" ink="pink">
                {tr.nav.diet}
              </TypeLink>
              <TypeLink href="/program/training" ink="yellow">
                {tr.nav.training}
              </TypeLink>
              <TypeLink href="/settings" ink="blue">
                {t.editProfile}
              </TypeLink>
              <TypeLink href="/program/history" ink="yellow">
                {t.historyLink}
              </TypeLink>
            </div>
          </div>
          <div className="relative h-80 sm:h-96">
            {collage.map((src, i) => (
              <div key={i} className="absolute top-0 left-0 w-3/5" style={{ transform: `translate(${i * 32}%, ${i * 22}%) rotate(${(i - 1) * 4}deg)` }}>
                <Duotone src={src} ink={PHOTO_INKS[i % 3]} className="aspect-[4/3] w-full" />
              </div>
            ))}
            <div className="absolute right-0 bottom-0 bg-riso-paper px-3 py-2">
              <Misprint as="p" base="pink" over="blue" offset={[5, 3]} className="text-7xl leading-none font-extrabold tracking-tighter">
                {program.targetKcal}
              </Misprint>
              <p className="font-type text-xs uppercase">{r.kcalDay}</p>
            </div>
          </div>
        </div>
      </PrintArea>

      <p className="border-y-2 border-dashed border-riso-ink/40 py-3 font-type text-xs">{tr.common.disclaimerBand}</p>

      {cycleEnded && review && (
        <CycleReview
          expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
          observedWeeklyChangeKg={review.observedWeeklyChangeKg}
          suggestion={review.suggestion}
          reviewed={review.reviewed}
        />
      )}

      {/* Daktilo hesap eki + takvim */}
      <section className="grid items-start gap-12 lg:grid-cols-2">
        <div className="relative rotate-[-0.6deg] bg-[#fffaf0] p-7 shadow-[3px_3px_0_rgb(29_29_44/0.15)]">
          <span aria-hidden className="absolute -top-3 left-10 h-6 w-24 rotate-[-3deg] mix-blend-multiply" style={{ background: INK.yellow, opacity: 0.8 }} />
          <h2 className="text-3xl">{r.calc}</h2>
          <div className="mt-4 space-y-1.5 font-type text-sm">
            <p>{r.formula.tdee(program.tdee)}</p>
            <p>
              {goalReason}: {diff >= 0 ? "+" : "−"} {Math.abs(diff)} kcal
            </p>
            {program.kcalAdjustment !== 0 && <p>{r.formula.adjustment(formatSignedKcal(program.kcalAdjustment))}</p>}
            <p className="pt-2 text-lg font-semibold">
              <span className="relative">
                <span aria-hidden className="absolute -inset-x-1 inset-y-0.5 mix-blend-multiply" style={{ background: INK.pink, opacity: 0.55 }} />
                <span className="relative">{r.formula.result(program.targetKcal)}</span>
              </span>
            </p>
            <p className="pt-2">{r.formula.macros(program.proteinG, program.carbG, program.fatG)}</p>
            <p>{r.formula.change(formatSignedKg(Number(program.expectedWeeklyChangeKg)), floorKcal)}</p>
            {program.clampedToFloor && <p className="font-semibold">{n.clamped(floorKcal)}</p>}
          </div>
        </div>
        <div>
          <Misprint as="h2" base="blue" over="pink" offset={[3, 2]} className="mb-5 text-3xl">
            {r.cycle}
          </Misprint>
          <CycleCalendar day={dayNumber} total={totalDays} weekLabel={r.weekLabel} />
          <p className="mt-3 font-type text-xs">{r.cycleNote(dayNumber, totalDays)}</p>
        </div>
      </section>

      {/* Antrenman sayfaları */}
      <section>
        <Misprint as="h2" base="pink" over="blue" offset={[3, 2]} className="mb-6 text-4xl">
          {r.training}
        </Misprint>
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-4">
          {program.workoutDays.map((day, i) => (
            <div key={day.id}>
              <Link href="/program/training" className="relative block">
                <Duotone src={exercisePhoto(day.exercises[0]?.exercise.images[0])} ink={PHOTO_INKS[i % 3]} className="aspect-[4/3] w-full" />
                <span className="absolute top-3 left-3 bg-riso-paper px-2 pt-1">
                  <Misprint base="blue" over="pink" className="text-4xl leading-none font-extrabold">
                    {String(day.dayIndex).padStart(2, "0")}
                  </Misprint>
                </span>
              </Link>
              <h3 className="mt-3 text-2xl leading-tight">{t.dayKeys[day.key] ?? day.key}</h3>
              <p className="font-type text-xs uppercase">{tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}</p>
              <ol className="mt-3 divide-y divide-dashed divide-riso-ink/30 font-type text-xs">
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
          ))}
        </div>
      </section>

      {/* Menüler: duoton yemek fotoğrafı */}
      {menus.length > 0 && (
        <section>
          <Misprint as="h2" base="blue" over="yellow" offset={[3, 2]} className="mb-6 text-4xl">
            {r.menus}
          </Misprint>
          <div className="grid gap-8 lg:grid-cols-3">
            {menus.map((m, i) => (
              <Link key={m.id} href="/program/diet" className="block border-2 border-riso-ink bg-riso-sheet p-4 shadow-[4px_4px_0_rgb(255_72_176/0.35)] transition-transform hover:-translate-y-1">
                <Duotone src={m.photo} ink={PHOTO_INKS[(i + 1) % 3]} className="aspect-[16/9] w-full" />
                <div className="mt-3 flex items-baseline justify-between">
                  <h3 className="text-2xl">{t.menus.menu(m.index)}</h3>
                  <span className="font-type text-sm font-semibold">{m.total} kcal</span>
                </div>
                <dl className="mt-2 divide-y divide-dashed divide-riso-ink/30 font-type text-xs">
                  {m.meals.map((meal) => (
                    <div key={meal.meal} className="py-2">
                      <div className="flex justify-between gap-3 font-semibold">
                        <dt>{tr.log.meals[meal.meal]}</dt>
                        <dd>{meal.kcal} kcal</dd>
                      </div>
                      <dd className="opacity-80">{meal.names.join(", ")}</dd>
                    </div>
                  ))}
                </dl>
              </Link>
            ))}
          </div>
          <p className="mt-6">
            <TypeLink href="/program/diet">{r.editMenus}</TypeLink>
          </p>
        </section>
      )}

      <section className="max-w-3xl">
        <Misprint as="h2" base="pink" over="blue" offset={[3, 2]} className="text-4xl">
          {t.why}
        </Misprint>
        {program.splitAdjusted && <p className="mt-3 font-type text-sm font-semibold">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
        <p className="mt-4 text-xl leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
        <div className="mt-6">
          {!cycleEnded &&
            (availableAt ? (
              <p className="font-type text-sm">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
            ) : (
              <GenerateProgramButton hasProgram />
            ))}
        </div>
      </section>
    </RisoPage>
  );
}
