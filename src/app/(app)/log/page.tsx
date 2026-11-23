import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, Beef, Flame, Target } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import { getDayLog } from "@/server/meal-log";
import { activityKcalOn } from "@/server/workout-log";
import { DayNav } from "@/components/day-nav";
import { KcalRing, MACRO_COLORS, MacroProgress, PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { MealSection } from "./meal-section";

const t = tr.log;

export default async function LogPage({ searchParams }: PageProps<"/log">) {
  const user = await requireOnboardedUser();
  const today = todayIn();
  const requested = (await searchParams).date;
  const date = typeof requested === "string" ? requested : today;
  if (!isLoggableDate(date, today)) redirect("/log");

  const [log, activityKcal, program] = await Promise.all([
    getDayLog(user.id, date),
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
      <div className="border-2 border-riso-ink bg-riso-sheet p-2 shadow-[4px_4px_0_rgb(255_232_0/0.9)]">
        <DayNav basePath="/log" date={date} today={today} />
      </div>

      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          icon={Flame}
          ink="blue"
          label={t.stats.eaten}
          value={`${eaten} kcal`}
          progress={budget ? eaten / budget : null}
        />
        <StatCard
          icon={Target}
          ink="yellow"
          label={over ? t.stats.over : t.stats.remaining}
          value={budget === null ? "—" : `${Math.abs(budget - eaten)} kcal`}
          hint={budget === null ? undefined : t.stats.budget(budget)}
        />
        <StatCard
          icon={Beef}
          ink="pink"
          label={m.protein}
          value={m.grams(Math.round(log.total.proteinG))}
          hint={program ? t.stats.ofTarget(program.proteinG) : undefined}
          progress={program ? log.total.proteinG / program.proteinG : null}
        />
        <StatCard
          icon={Activity}
          ink="blue"
          label={t.stats.activity}
          value={`+${activityKcal} kcal`}
          hint={t.stats.items(itemCount)}
        />
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <Panel title={t.totals.title} id="totals-title" ink="pink" className="lg:sticky lg:top-6">
          {program && budget !== null ? (
            <div className="space-y-5">
              <div className="flex flex-col items-center gap-2">
                <KcalRing value={eaten} target={budget} size={148} />
                <p className={cn("font-type text-sm", over ? "hl font-semibold" : "text-muted-foreground")}>
                  {over ? t.totals.over(eaten - budget) : t.totals.remaining(budget - eaten)}
                </p>
                {activityKcal > 0 && (
                  <p className="font-type text-center text-xs text-muted-foreground">{t.totals.activityBonus(activityKcal)}</p>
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
              <p className="text-3xl font-extrabold tracking-tight">{eaten} kcal</p>
              <Link href="/program" className="text-sm underline">
                {t.totals.noTarget}
              </Link>
            </div>
          )}
        </Panel>

        <div className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-2">
            {log.meals.map((meal) => (
              <MealSection key={meal.meal} meal={meal.meal} date={date} entries={meal.entries} kcal={meal.total.kcal} />
            ))}
          </div>
          {hasEstimated && <p className="font-type text-xs text-muted-foreground">{t.estimatedNote}</p>}
        </div>
      </div>
    </main>
  );
}
