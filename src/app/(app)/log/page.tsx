import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, Flame, Target } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { addDays, todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import { getDayLog } from "@/server/meal-log";
import { getFavoriteFoods } from "@/server/favorite-foods";
import { activityKcalOn } from "@/server/workout-log";
import { DayNav } from "@/components/day-nav";
import { KcalRing, MACRO_COLORS, MacroProgress, PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { FavoritesProvider } from "./favorites";
import { MealSection } from "./meal-section";

export const metadata: Metadata = { title: tr.nav.foodLog };

const t = tr.log;

export default async function LogPage({ searchParams }: PageProps<"/log">) {
  const user = await requireOnboardedUser();
  const today = todayIn();
  const requested = (await searchParams).date;
  const date = typeof requested === "string" ? requested : today;
  if (!isLoggableDate(date, today)) redirect("/log");

  const [log, previousLog, favorites, activityKcal, program] = await Promise.all([
    getDayLog(user.id, date),
    getDayLog(user.id, addDays(date, -1)),
    getFavoriteFoods(user.id),
    activityKcalOn(user.id, date),
    prisma.program.findFirst({
      where: { userId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: { targetKcal: true, proteinG: true, carbG: true, fatG: true },
    }),
  ]);
  const hasEstimated = log.meals.some((m) => m.entries.some((e) => e.food.estimated));
  const budget = program ? program.targetKcal + activityKcal : null;
  const eaten = log.total.kcal;
  const over = budget !== null && eaten > budget;
  const itemCount = log.meals.reduce((sum, m) => sum + m.entries.length, 0);
  const m = tr.macros;

  return (
    <main className="space-y-6">
      <PageHeader title={t.title} subtitle={t.subtitle} />
      <div className="rounded-lg border bg-card p-2">
        <DayNav basePath="/log" date={date} today={today} />
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          icon={Flame}
          tone="blue"
          label={t.stats.eaten}
          value={`${eaten} kcal`}
          progress={budget ? eaten / budget : null}
        />
        <StatCard
          icon={Target}
          tone="amber"
          label={over ? t.stats.over : t.stats.remaining}
          value={budget === null ? "—" : `${Math.abs(budget - eaten)} kcal`}
          hint={budget === null ? undefined : t.stats.budget(budget)}
        />
        <StatCard
          tone="blue"
          label={m.protein}
          value={m.grams(Math.round(log.total.proteinG))}
          hint={program ? t.stats.ofTarget(program.proteinG) : undefined}
          progress={program ? log.total.proteinG / program.proteinG : null}
        />
        <StatCard
          icon={Activity}
          tone="blue"
          label={t.stats.activity}
          value={`+${activityKcal} kcal`}
          hint={t.stats.items(itemCount)}
        />
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel title={t.totals.title} id="totals-title" className="lg:sticky lg:top-6">
          {program && budget !== null ? (
            <div className="space-y-5">
              <div className="flex flex-col items-center gap-2">
                <KcalRing value={eaten} target={budget} size={148} />
                <p className={cn("text-sm", over ? "hl font-semibold" : "text-muted-foreground")}>
                  {over ? t.totals.over(eaten - budget) : t.totals.remaining(budget - eaten)}
                </p>
                {activityKcal > 0 && (
                  <p className="text-center text-xs text-muted-foreground">{t.totals.activityBonus(activityKcal)}</p>
                )}
              </div>
              <div className="space-y-3">
                <MacroProgress label={m.protein} value={log.total.proteinG} target={program.proteinG} color={MACRO_COLORS.protein} />
                <MacroProgress label={m.carb} value={log.total.carbG} target={program.carbG} color={MACRO_COLORS.carb} />
                <MacroProgress label={m.fat} value={log.total.fatG} target={program.fatG} color={MACRO_COLORS.fat} />
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-3xl font-semibold tracking-tight">{eaten} kcal</p>
              <Link href="/program" className="text-sm underline">
                {t.totals.noTarget}
              </Link>
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <FavoritesProvider initial={favorites}>
            <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
              {log.meals.map((meal, i) => {
                const previous = previousLog.meals[i];
                return (
                  <MealSection
                    key={meal.meal}
                    meal={meal.meal}
                    date={date}
                    isToday={date === today}
                    entries={meal.entries}
                    kcal={meal.total.kcal}
                    previous={
                      previous.entries.length > 0
                        ? { names: previous.entries.map((e) => e.food.name), kcal: previous.total.kcal }
                        : null
                    }
                  />
                );
              })}
            </div>
          </FavoritesProvider>
          {hasEstimated && <p className="text-xs text-muted-foreground">{t.estimatedNote}</p>}
        </div>
      </div>
    </main>
  );
}
