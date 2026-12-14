import Link from "next/link";
import { CalendarRange, Dumbbell, Flame, Scale } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import { estimateDayMinutes, formatReps, formatSignedKcal, formatSignedKg, PROGRAM_WEEKS, programWeek } from "@/domain/training/program-view";
import { dayVariant, rotatesWeekly, weekDays } from "@/domain/training/week-layout";
import { getCycleReview } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { nutritionFor } from "@/domain/nutrition/foods";
import { MEALS, sumMacros } from "@/domain/nutrition/meal-log";
import { nextGenerationAt } from "@/domain/program-limit";
import { CycleCalendar, Page, Photo, StatTile, Tag, TextLink } from "@/components/kit/kit";
import { menuPhoto } from "@/components/menu-photos";
import { foodImageCredit, foodImageUrl } from "@/components/food-thumb";
import { normalizeExplanation } from "@/domain/explanation";
import { MuscleFigures, dayMuscles } from "@/components/muscle-map";
import { ExerciseDialog } from "./exercise-dialog";
import { ExerciseThumb } from "@/components/dashboard/exercise-thumb";
import { DisclaimerNote, PageHeader, Panel, SectionHeading } from "@/components/dashboard/ui";
import { buttonVariants } from "@/components/ui/button";
import { tr } from "@/i18n/tr";
import { cn } from "@/lib/utils";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const pg = t.page;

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

/** Programım: hedef özeti, hesap dökümü, 28 günlük döngü, antrenman günleri ve örnek menüler */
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
      <Page>
        <PageHeader title={t.title} subtitle={t.empty} />
        <Panel className="max-w-xl space-y-4">
          <p className="text-sm text-muted-foreground">{n.floor(floorKcal)}</p>
          <div className="flex flex-wrap items-center gap-4">
            <GenerateProgramButton hasProgram={false} />
            <TextLink href="/settings">{t.editProfile}</TextLink>
          </div>
        </Panel>
      </Page>
    );
  }

  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  // Bu haftanın antrenman günleri (ek gün haftadan haftaya dönebilir)
  const thisWeekDays = weekDays(program.workoutDays, program.daysPerWeek, week);
  const perWeek = thisWeekDays.length;
  const rotation = rotatesWeekly(program.workoutDays, program.daysPerWeek)
    ? t.rotation(
        t.dayKeys[thisWeekDays[perWeek - 1].key] ?? thisWeekDays[perWeek - 1].key,
        (() => {
          const next = weekDays(program.workoutDays, program.daysPerWeek, week + 1);
          return t.dayKeys[next[next.length - 1].key] ?? next[next.length - 1].key;
        })(),
      )
    : null;
  const cycleEnded = review?.programId === program.id && review.ended;
  const availableAt = nextGenerationAt(program.createdAt, new Date());
  const diff = program.targetKcal - program.tdee;
  const goalReason = profile.goal === "LOSE" ? n.reasonLose : profile.goal === "GAIN" ? n.reasonGain : profile.goal === "MUSCLE" ? n.reasonMuscle : n.reasonMaintain;
  const totalDays = PROGRAM_WEEKS * 7;
  const dayNumber = Math.min(totalDays, Math.max(1, Math.round((Date.parse(`${today}T00:00:00Z`) - program.startDate.getTime()) / 86_400_000) + 1));

  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      meal: item.meal,
      key: item.food.key,
      category: item.food.category,
      name: item.food.nameTr,
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    return {
      id: day.id,
      index: day.menuIndex,
      total: Math.round(sumMacros(rows.map((x) => x.macros)).kcal),
      photo: dinnerPhoto(rows) ?? menuPhoto(day.menuIndex),
      meals: MEALS.map((meal) => {
        const items = rows.filter((x) => x.meal === meal);
        return { meal, names: items.map((i) => i.name), kcal: Math.round(sumMacros(items.map((i) => i.macros)).kcal) };
      }),
    };
  });

  const calcRows: [string, string, boolean?][] = [
    [pg.formula.tdee, `${program.tdee} kcal`],
    [`${pg.formula.goal} (${goalReason})`, `${diff >= 0 ? "+" : "−"}${Math.abs(diff)} kcal`],
    ...(program.kcalAdjustment !== 0 ? ([[pg.formula.adjustment, `${formatSignedKcal(program.kcalAdjustment)} kcal`]] as [string, string][]) : []),
    [pg.formula.result, `${program.targetKcal} kcal`, true],
    [pg.formula.macros, pg.formula.macrosValue(program.proteinG, program.carbG, program.fatG)],
    [pg.formula.change, pg.formula.changeValue(formatSignedKg(Number(program.expectedWeeklyChangeKg)))],
    [pg.formula.floor, `${floorKcal} kcal`],
  ];

  return (
    <Page>
      <PageHeader
        eyebrow={`${pg.week(week, PROGRAM_WEEKS)} · ${dateFormat.format(program.startDate)} – ${dateFormat.format(program.endDate)}`}
        title={t.title}
        subtitle={pg.lead(perWeek, program.menuDays.length, tr.enums.splitType[program.splitType])}
        actions={
          <>
            <Link href="/program/diet" className={buttonVariants({ variant: "outline" })}>
              {tr.nav.diet}
            </Link>
            <Link href="/program/training" className={buttonVariants({ variant: "outline" })}>
              {tr.nav.training}
            </Link>
            <Link href="/program/history" className={buttonVariants({ variant: "ghost" })}>
              {t.historyLink}
            </Link>
            {!cycleEnded && !availableAt && <GenerateProgramButton hasProgram inline />}
          </>
        }
      />

      {cycleEnded && review && (
        <CycleReview
          expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
          observedWeeklyChangeKg={review.observedWeeklyChangeKg}
          suggestion={review.suggestion}
          reviewed={review.reviewed}
        />
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile tone="green" icon={Flame} label={pg.target} value={`${program.targetKcal} kcal`} note={pg.formula.macrosValue(program.proteinG, program.carbG, program.fatG)} />
        <StatTile
          tone="blue"
          icon={Scale}
          label={t.overview.weeklyChange}
          value={`${formatSignedKg(Number(program.expectedWeeklyChangeKg))} kg`}
          note={goalReason}
        />
        <StatTile tone="amber" icon={Dumbbell} label={t.overview.training} value={t.overview.daysPerWeek(perWeek)} note={tr.enums.splitType[program.splitType]} />
        <StatTile
          tone="green"
          icon={CalendarRange}
          label={t.overview.cycle}
          value={`${dayNumber} / ${totalDays}`}
          note={t.overview.daysLeft(totalDays - dayNumber)}
          progress={dayNumber / totalDays}
        />
      </section>

      <section className="grid items-stretch gap-6 lg:grid-cols-2">
        <Panel title={pg.calc} id="calc-title">
          <dl className="divide-y text-sm">
            {calcRows.map(([label, value, strong]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className={strong ? "font-medium" : "text-muted-foreground"}>{label}</dt>
                <dd className={strong ? "font-semibold text-primary tabular-nums" : "text-right tabular-nums"}>{value}</dd>
              </div>
            ))}
          </dl>
          {program.clampedToFloor && <p className="mt-3 text-sm text-tone-amber-text">{n.clamped(floorKcal)}</p>}
        </Panel>
        <Panel title={pg.cycle} id="cycle-title" className="flex flex-col">
          <CycleCalendar day={dayNumber} total={totalDays} weekLabel={pg.weekLabel} className="flex-1" />
          <p className="mt-3 text-sm text-muted-foreground">{pg.cycleNote(dayNumber, totalDays)}</p>
        </Panel>
      </section>

      {/* Antrenman günleri */}
      <section className="space-y-4">
        <SectionHeading action={<TextLink href="/program/training">{pg.seeTraining}</TextLink>}>{pg.training}</SectionHeading>
        {rotation && <p className="text-sm text-muted-foreground">{rotation}</p>}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {thisWeekDays.map((day) => (
            <article key={day.id} className="overflow-hidden rounded-xl border bg-card">
              <Link href="/program/training" className="relative block bg-muted/40 px-4 pt-10 pb-3">
                <Tag tone="dark" className="absolute top-3 left-3">
                  {t.day(day.slot)}
                </Tag>
                <MuscleFigures {...dayMuscles(day.exercises.map((e) => e.exercise))} height={150} />
              </Link>
              <div className="p-4">
                <h3 className="font-medium">
                  {t.dayKeys[day.key] ?? day.key}
                  {t.variant(dayVariant(program.workoutDays, day))}
                </h3>
                <p className="text-sm text-muted-foreground">{tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}</p>
                <ol className="mt-3 divide-y border-t text-sm sm:text-[0.9375rem]">
                  {day.exercises.map((e) => (
                    <li key={e.id} className="flex items-center gap-3 py-2.5">
                      {/* Görsele veya ada tıklayınca hareket penceresi (video, anlatım) açılır */}
                      <ExerciseDialog
                        exerciseId={e.exerciseId}
                        name={e.exercise.nameTr ?? e.exercise.nameEn}
                        triggerClassName="group flex min-w-0 flex-1 cursor-pointer items-center gap-3 text-left"
                        trigger={
                          <>
                            <ExerciseThumb image={e.exercise.images[0] ?? null} width={120} />
                            <span className="min-w-0 flex-1 font-medium leading-snug group-hover:underline">
                              {e.exercise.nameTr ?? e.exercise.nameEn}
                            </span>
                          </>
                        }
                      />
                      <span className="shrink-0 text-muted-foreground tabular-nums">
                        {e.sets}×{formatReps(e.repsMin, e.repsMax)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Örnek menüler */}
      {menus.length > 0 && (
        <section className="space-y-4">
          <SectionHeading action={<TextLink href="/program/diet">{pg.editMenus}</TextLink>}>{pg.menus}</SectionHeading>
          {/* Kartlar alt ızgara (subgrid) kullanır: aynı öğün satırları yan yana kartlarda aynı hizada başlar */}
          <div className="grid gap-x-4 gap-y-4 md:grid-cols-2 xl:grid-cols-4">
            {menus.map((m) => (
              <Link
                key={m.id}
                href="/program/diet"
                className="group row-span-6 grid grid-rows-subgrid gap-0 overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-md"
              >
                <span title={m.photo.credit} className="block">
                  <Photo src={m.photo.src} className="aspect-[16/9] w-full rounded-none" />
                </span>
                <div className="flex items-baseline justify-between px-4 pt-4 pb-2">
                  <h3 className="font-medium group-hover:text-primary">{t.menus.menu(m.index)}</h3>
                  <span className="text-sm font-medium tabular-nums">{m.total} kcal</span>
                </div>
                {m.meals.map((meal, i) => (
                  <div key={meal.meal} className={cn("mx-4 border-t py-2 text-sm", i === m.meals.length - 1 && "mb-2")}>
                    <div className="flex justify-between gap-3">
                      <span className="font-medium">{tr.log.meals[meal.meal]}</span>
                      <span className="text-muted-foreground tabular-nums">{meal.names.length ? `${meal.kcal} kcal` : ""}</span>
                    </div>
                    <p className="text-muted-foreground">{meal.names.length ? meal.names.join(", ") : "—"}</p>
                  </div>
                ))}
              </Link>
            ))}
          </div>
        </section>
      )}

      <Panel title={t.why} id="why-title">
        {program.splitAdjusted && <p className="mb-3 text-sm font-medium">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>}
        <p className="leading-relaxed whitespace-pre-line text-muted-foreground">{normalizeExplanation(program.aiExplanation)}</p>
        {!cycleEnded && (
          // Yeniden oluşturma: profil değiştiyse yeni program; vurgulu kutu içinde
          <div className="mt-6 flex flex-col gap-4 rounded-lg border bg-muted/50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <p className="font-medium">{t.regenerateTitle}</p>
              <p className="text-sm text-muted-foreground">
                {availableAt ? t.regenerateAvailableAt(availableAtFormat.format(availableAt)) : t.regenerateHint}
              </p>
            </div>
            {!availableAt && (
              <div className="sm:w-72 sm:shrink-0">
                <GenerateProgramButton hasProgram />
              </div>
            )}
          </div>
        )}
      </Panel>

      <DisclaimerNote />
    </Page>
  );
}

/** Ana yemek kategorileri: menü kartının görseli akşam yemeğindeki ana yemekten seçilir */
const MAIN_DISH_CATEGORIES = new Set(["MEAT", "FISH", "LEGUME"]);

/**
 * Menü kartı görseli: akşam yemeğinin ana yemeğinin (et, balık, baklagil) fotoğrafı; yoksa akşamın
 * en kalorili fotoğraflı besini. Fotoğraf bulunamazsa null döner (sabit menü görseli kullanılır).
 */
function dinnerPhoto(rows: { meal: string; key: string; category: string; macros: { kcal: number } }[]) {
  const dinner = rows.filter((r) => r.meal === "DINNER" && foodImageUrl(r.key));
  const pick =
    dinner.find((r) => MAIN_DISH_CATEGORIES.has(r.category)) ?? dinner.toSorted((a, b) => b.macros.kcal - a.macros.kcal)[0];
  if (!pick) return null;
  return { src: foodImageUrl(pick.key, 800)!, credit: foodImageCredit(pick.key) ?? "" };
}
