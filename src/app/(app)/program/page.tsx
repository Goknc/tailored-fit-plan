import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import {
  estimateDayMinutes,
  formatSignedKcal,
  formatSignedKg,
  PROGRAM_WEEKS,
  programWeek,
} from "@/domain/training/program-view";
import { getCycleReview } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { ArrowRight, CalendarRange, Dumbbell, Flame, History, TrendingUp, UserPen } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DisclaimerNote, KcalRing, MacroBar, PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { EgyptPage, GLYPH, SunDisk, TempleHeader, egyptianNumeral } from "@/components/egypt/egypt";
import { ExerciseThumb } from "@/components/dashboard/exercise-thumb";
import { dayGradient } from "@/components/dashboard/day-style";
import { nutritionFor } from "@/domain/nutrition/foods";
import { sumMacros } from "@/domain/nutrition/meal-log";
import { cn } from "@/lib/utils";
import { nextGenerationAt } from "@/domain/program-limit";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;
const o = t.overview;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

// Sunucunun değil, uygulamanın saat dilimi (Türkiye)
const availableAtFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: APP_TIME_ZONE,
});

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
      <main className="space-y-6">
        <PageHeader title={t.title} />
        <DisclaimerNote />
        <Panel>
          <div className="space-y-3">
            <p>{t.empty}</p>
            <p className="text-sm text-muted-foreground">{n.floor(floorKcal)}</p>
            <Link href="/settings" className="block text-sm underline">
              {t.editProfile}
            </Link>
            <GenerateProgramButton hasProgram={false} />
          </div>
        </Panel>
      </main>
    );
  }

  const week = programWeek(program.startDate, new Date(`${today}T00:00:00Z`));
  const cycleEnded = review?.programId === program.id && review.ended;
  // Arşivdekiler dahil en son oluşturulan program; aktif program her zaman en yenisi
  const availableAt = nextGenerationAt(program.createdAt, new Date());
  const totalDays = PROGRAM_WEEKS * 7;
  const dayNumber = Math.round((Date.parse(`${today}T00:00:00Z`) - program.startDate.getTime()) / 86_400_000) + 1;
  const daysLeft = Math.max(0, totalDays - dayNumber);
  const cycleProgress = Math.min(1, Math.max(0, dayNumber / totalDays));

  // Menü önizlemesi: toplamlar ve ana öğünlerin ilk iki besini
  const menus = program.menuDays.map((day) => {
    const rows = day.items.map((item) => ({
      meal: item.meal,
      name: item.food.nameTr,
      macros: nutritionFor(item.food, { servings: Number(item.servings) }),
    }));
    return {
      id: day.id,
      index: day.menuIndex,
      total: sumMacros(rows.map((r) => r.macros)),
      mains: (["BREAKFAST", "LUNCH", "DINNER"] as const)
        .map((meal) => ({
          meal,
          names: rows
            .filter((r) => r.meal === meal)
            .toSorted((x, y) => y.macros.kcal - x.macros.kcal)
            .slice(0, 2)
            .map((r) => r.name)
            .join(", "),
        }))
        .filter((m) => m.names),
    };
  });

  return (
    <EgyptPage>
      <TempleHeader
        kicker={`${o.egyptKicker(week, PROGRAM_WEEKS)} · ${t.dateRange(dateFormat.format(program.startDate), dateFormat.format(program.endDate))}`}
        title={t.title}
        subtitle={o.egyptSubtitle(program.workoutDays.length, program.menuDays.length)}
        aside={<SunDisk className="mx-auto md:mx-0" value={program.targetKcal} label={o.egyptSun} />}
        actions={
          <>
            <Link href="/settings" className={buttonVariants({ variant: "outline" })}>
              <UserPen /> {t.editProfile}
            </Link>
            <Link href="/program/history" className={buttonVariants({ variant: "outline" })}>
              <History /> {t.historyLink}
            </Link>
          </>
        }
      />

      <DisclaimerNote />

      {cycleEnded && review && (
        <CycleReview
          expectedWeeklyChangeKg={review.expectedWeeklyChangeKg}
          observedWeeklyChangeKg={review.observedWeeklyChangeKg}
          suggestion={review.suggestion}
          reviewed={review.reviewed}
        />
      )}

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard icon={Flame} label={o.target} value={`${program.targetKcal} kcal`} hint={n.tdeeShort(program.tdee)} />
        <StatCard
          icon={TrendingUp}
          label={o.weeklyChange}
          value={`${formatSignedKg(Number(program.expectedWeeklyChangeKg))} kg`}
          hint={tr.enums.goal[profile.goal]}
        />
        <StatCard
          icon={Dumbbell}
          label={o.training}
          value={o.daysPerWeek(program.workoutDays.length)}
          hint={tr.enums.splitType[program.splitType]}
        />
        <StatCard icon={CalendarRange} label={o.cycle} value={t.week(week, PROGRAM_WEEKS)} hint={o.daysLeft(daysLeft)} progress={cycleProgress} />
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title={n.title} id="nutrition-title" className="lg:col-span-2">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <KcalRing value={program.targetKcal} size={132} label={tr.dietPlan.kcalPerDay} />
            <div className="min-w-0 flex-1 space-y-4">
              <MacroBar proteinG={program.proteinG} carbG={program.carbG} fatG={program.fatG} />
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>{n.weeklyChange(formatSignedKg(Number(program.expectedWeeklyChangeKg)))}</p>
                <p>{n.tdee(program.bmr, program.tdee)}</p>
                <p className="text-foreground">
                  {n.targetFormula(
                    program.tdee,
                    `${program.targetKcal >= program.tdee ? "+" : "−"} ${Math.abs(program.targetKcal - program.tdee)}`,
                    profile.goal === "LOSE" ? n.reasonLose : profile.goal === "GAIN" ? n.reasonGain : n.reasonMaintain,
                  )}
                </p>
                <p>{n.macroNote}</p>
                {program.kcalAdjustment !== 0 && <p>{n.adjustment(formatSignedKcal(program.kcalAdjustment))}</p>}
                <p>
                  {n.floor(floorKcal)}. {n.floorHint}
                </p>
              </div>
            </div>
          </div>
          {program.clampedToFloor && (
            <p role="alert" className="mt-4 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-900 dark:text-amber-200">
              {n.clamped(floorKcal)}
            </p>
          )}
        </Panel>

        <Panel title={o.cycleTitle} id="cycle-title">
          <ol className="grid grid-cols-4 gap-2">
            {Array.from({ length: PROGRAM_WEEKS }, (_, i) => {
              const state = i + 1 < week ? "done" : i + 1 === week ? "current" : "next";
              return (
                <li
                  key={i}
                  aria-current={state === "current" ? "step" : undefined}
                  className={cn(
                    "rounded-t-[40%] rounded-b-sm border p-3 text-center",
                    state === "done" && "border-gold-deep/50 bg-gold/25 text-ink",
                    state === "current" && "border-gold-deep bg-[linear-gradient(180deg,#fbe7a1,#d4a73a)] text-ink shadow-[0_0_18px_rgb(212_167_58/0.6)]",
                    state === "next" && "bg-background/10 text-muted-foreground",
                  )}
                >
                  <p aria-hidden className="font-glyph text-2xl leading-none">{egyptianNumeral(i + 1)}</p>
                  <p className="mt-1 font-egypt text-[10px] font-bold tracking-wider uppercase">
                    {o.weekShort} {i + 1}
                  </p>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-sm text-muted-foreground">
            {t.dateRange(dateFormat.format(program.startDate), dateFormat.format(program.endDate))}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{o.cycleHint}</p>
        </Panel>
      </div>

      <Panel
        title={o.trainingTitle}
        id="training-days"
        action={
          <Link href="/program/training" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
            {o.seeAll} <ArrowRight className="size-4" aria-hidden />
          </Link>
        }
      >
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {program.workoutDays.map((day) => (
            <li key={day.id}>
              <Link
                href="/program/training"
                className="group block overflow-hidden rounded-xl border bg-background/40 transition-colors hover:border-primary/40"
              >
                <div className="relative">
                  <ExerciseThumb image={day.exercises[0]?.exercise.images[0] ?? null} />
                  {/* Fotoğraf eski papirüs rengine çekilir; üstte lacivert gölge, köşede hiyeroglif */}
                  <span aria-hidden className="absolute inset-0 bg-[#c89b4a] mix-blend-color" />
                  <span aria-hidden className={cn("absolute inset-0 bg-gradient-to-t", dayGradient(day.key))} />
                  <span className="absolute top-2 left-2 rounded-sm border border-gold/70 bg-lapis/85 px-2 py-0.5 font-egypt text-xs font-bold text-gold">
                    {t.day(day.dayIndex)}
                  </span>
                  <span aria-hidden className="absolute top-1 right-2 font-glyph text-3xl text-gold/80">
                    {[GLYPH.ankh, GLYPH.eye, GLYPH.scarab, GLYPH.djed, GLYPH.sun, GLYPH.feather][day.dayIndex % 6]}
                  </span>
                  <span className="gold-text absolute bottom-2 left-3 font-egypt text-2xl font-black tracking-wide uppercase">
                    {t.dayKeys[day.key] ?? day.key}
                  </span>
                </div>
                <div className="space-y-1 p-3">
                  <p className="text-xs text-muted-foreground">
                    {tr.workout.dayMeta(day.exercises.length, estimateDayMinutes(day.exercises))}
                  </p>
                  <ul className="space-y-1 text-sm">
                    {day.exercises.map((e) => (
                      <li key={e.id} className="flex gap-2">
                        <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                        {e.exercise.nameTr ?? e.exercise.nameEn}
                      </li>
                    ))}
                  </ul>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Panel>

      {menus.length > 0 && (
        <Panel
          title={tr.dietPlan.menusTitle}
          id="menus-preview"
          action={
            <Link href="/program/diet" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
              {o.seeAll} <ArrowRight className="size-4" aria-hidden />
            </Link>
          }
        >
          <ul className="grid gap-4 lg:grid-cols-3">
            {menus.map((menu) => (
              <li key={menu.id}>
                <Link
                  href="/program/diet"
                  className="flex h-full gap-4 rounded-xl border bg-background/40 p-4 transition-colors hover:border-primary/40"
                >
                  <KcalRing value={menu.total.kcal} size={84} />
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="font-hero font-semibold">{t.menus.menu(menu.index)}</p>
                    <MacroBar proteinG={menu.total.proteinG} carbG={menu.total.carbG} fatG={menu.total.fatG} showLabels={false} />
                    <ul className="space-y-0.5 text-sm text-muted-foreground">
                      {menu.mains.map((m) => (
                        <li key={m.meal} className="truncate">
                          <span className="text-foreground">{tr.log.meals[m.meal]}</span> · {m.names}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title={t.why} id="why-title">
        {program.splitAdjusted && (
          <p className="mb-2 text-sm text-muted-foreground">{t.splitAdjusted(tr.enums.splitType[program.splitType])}</p>
        )}
        <p className="text-sm leading-relaxed whitespace-pre-line">{program.aiExplanation}</p>
      </Panel>

      {!cycleEnded &&
        (availableAt ? (
          <p className="text-sm text-muted-foreground">{t.regenerateAvailableAt(availableAtFormat.format(availableAt))}</p>
        ) : (
          <GenerateProgramButton hasProgram />
        ))}
    </EgyptPage>
  );
}
