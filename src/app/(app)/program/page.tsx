import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { MIN_KCAL } from "@/domain/nutrition/constants";
import { APP_TIME_ZONE, todayIn } from "@/domain/date";
import {
  formatSignedKcal,
  formatSignedKg,
  PROGRAM_WEEKS,
  programWeek,
} from "@/domain/training/program-view";
import { getCycleReview } from "@/server/weight-cycle";
import { getActiveProgram } from "@/server/active-program";
import { ArrowRight, Dumbbell, History, Salad, UserPen } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { DisclaimerNote, KcalRing, MacroBar, PageHeader, Panel } from "@/components/dashboard/ui";
import { nextGenerationAt } from "@/domain/program-limit";
import { tr } from "@/i18n/tr";
import { CycleReview } from "./cycle-review";
import { GenerateProgramButton } from "./generate-program-button";

const t = tr.program;
const n = t.nutrition;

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
    prisma.profile.findUniqueOrThrow({ where: { userId: user.id }, select: { sex: true } }),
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
  const exerciseCount = program.workoutDays.reduce((sum, d) => sum + d.exercises.length, 0);

  const shortcuts = [
    {
      href: "/program/diet",
      Icon: Salad,
      title: tr.nav.diet,
      meta: tr.dietPlan.menusCount(program.menuDays.length),
    },
    {
      href: "/program/training",
      Icon: Dumbbell,
      title: tr.nav.training,
      meta: tr.trainingPlan.summary(tr.enums.splitType[program.splitType], exerciseCount),
    },
  ];

  return (
    <main className="space-y-6">
      <PageHeader
        title={t.title}
        subtitle={`${t.week(week, PROGRAM_WEEKS)} · ${t.dateRange(dateFormat.format(program.startDate), dateFormat.format(program.endDate))}`}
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

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel title={n.title} id="nutrition-title" className="lg:col-span-2">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <KcalRing value={program.targetKcal} size={132} label={tr.dietPlan.kcalPerDay} />
            <div className="min-w-0 flex-1 space-y-4">
              <MacroBar proteinG={program.proteinG} carbG={program.carbG} fatG={program.fatG} />
              <div className="space-y-1 text-sm text-muted-foreground">
                <p>{n.weeklyChange(formatSignedKg(Number(program.expectedWeeklyChangeKg)))}</p>
                <p>{n.tdee(program.bmr, program.tdee)}</p>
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

        <div className="grid gap-5">
          {shortcuts.map(({ href, Icon, title, meta }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center gap-4 rounded-2xl border bg-card p-5 transition-colors hover:border-primary/40"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/25">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="block text-sm text-muted-foreground">{meta}</span>
              </span>
              <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden />
            </Link>
          ))}
        </div>
      </div>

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
    </main>
  );
}
