import Link from "next/link";
import { redirect } from "next/navigation";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import { getDayLog } from "@/server/meal-log";
import { activityKcalOn } from "@/server/workout-log";
import { DayNav } from "@/components/day-nav";
import { tr } from "@/i18n/tr";
import { MealSection } from "./meal-section";

const t = tr.log;

function ProgressBar({ value, target }: { value: number; target: number }) {
  const share = target > 0 ? Math.min(value / target, 1) : 0;
  return (
    <div className="h-2 rounded-full bg-muted" aria-hidden>
      <div
        className={`h-2 rounded-full ${value > target ? "bg-amber-500" : "bg-primary"}`}
        style={{ width: `${share * 100}%` }}
      />
    </div>
  );
}

function MacroRow({ label, eaten, target }: { label: string; eaten: number; target: number }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span>{label}</span>
        <span className="text-neutral-600">{t.totals.macro(Math.round(eaten), target)}</span>
      </div>
      <ProgressBar value={eaten} target={target} />
    </div>
  );
}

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
  const budget = (program?.targetKcal ?? 0) + activityKcal;
  const n = tr.program.nutrition;

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <header className="space-y-2">
        <Link href="/today" className="text-sm text-neutral-600 underline">
          {tr.settings.back}
        </Link>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <DayNav basePath="/log" date={date} today={today} />
      </header>

      <section aria-labelledby="totals-title" className="space-y-3 rounded-xl border p-4">
        <h2 id="totals-title" className="font-semibold">{t.totals.title}</h2>
        {program ? (
          <>
            <div className="space-y-1">
              <p className="text-lg font-bold">{t.totals.ofTarget(log.total.kcal, budget)}</p>
              <ProgressBar value={log.total.kcal} target={budget} />
              <p className="text-sm text-neutral-600">
                {log.total.kcal <= budget
                  ? t.totals.remaining(budget - log.total.kcal)
                  : t.totals.over(log.total.kcal - budget)}
              </p>
              {activityKcal > 0 && (
                <p className="text-xs text-neutral-600">{t.totals.activityBonus(activityKcal)}</p>
              )}
            </div>
            <MacroRow label={n.protein} eaten={log.total.proteinG} target={program.proteinG} />
            <MacroRow label={n.carb} eaten={log.total.carbG} target={program.carbG} />
            <MacroRow label={n.fat} eaten={log.total.fatG} target={program.fatG} />
          </>
        ) : (
          <>
            <p className="text-lg font-bold">
              {log.total.kcal} {n.kcal}
            </p>
            <Link href="/program" className="text-sm underline">
              {t.totals.noTarget}
            </Link>
          </>
        )}
      </section>

      {log.meals.map((m) => (
        <MealSection key={m.meal} meal={m.meal} date={date} entries={m.entries} kcal={m.total.kcal} />
      ))}

      {hasEstimated && <p className="text-xs text-neutral-600">{t.estimatedNote}</p>}
    </main>
  );
}
