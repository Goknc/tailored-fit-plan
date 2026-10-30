import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { addDays, todayIn } from "@/domain/date";
import { isLoggableDate } from "@/domain/nutrition/meal-log";
import { getDayLog } from "@/server/meal-log";
import { tr } from "@/i18n/tr";
import { MealSection } from "./meal-section";

const t = tr.log;

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function dayLabel(date: string, today: string): string {
  if (date === today) return t.today;
  if (date === addDays(today, -1)) return t.yesterday;
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}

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

  const [log, program] = await Promise.all([
    getDayLog(user.id, date),
    prisma.program.findFirst({
      where: { userId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: { targetKcal: true, proteinG: true, carbG: true, fatG: true },
    }),
  ]);
  const hasEstimated = log.meals.some((m) => m.entries.some((e) => e.food.estimated));
  const prev = addDays(date, -1);
  const next = addDays(date, 1);
  const n = tr.program.nutrition;

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <header className="space-y-2">
        <Link href="/today" className="text-sm text-neutral-600 underline">
          {tr.settings.back}
        </Link>
        <h1 className="text-2xl font-bold">{t.title}</h1>
        <nav className="flex items-center justify-between">
          {isLoggableDate(prev, today) ? (
            <Link href={`/log?date=${prev}`} aria-label={t.prevDay} className="p-2">
              <ChevronLeft className="size-5" />
            </Link>
          ) : (
            <span className="p-2" />
          )}
          <span className="font-medium">{dayLabel(date, today)}</span>
          {date < today ? (
            <Link
              href={next === today ? "/log" : `/log?date=${next}`}
              aria-label={t.nextDay}
              className="p-2"
            >
              <ChevronRight className="size-5" />
            </Link>
          ) : (
            <span className="p-2" />
          )}
        </nav>
      </header>

      <section aria-labelledby="totals-title" className="space-y-3 rounded-xl border p-4">
        <h2 id="totals-title" className="font-semibold">{t.totals.title}</h2>
        {program ? (
          <>
            <div className="space-y-1">
              <p className="text-lg font-bold">{t.totals.ofTarget(log.total.kcal, program.targetKcal)}</p>
              <ProgressBar value={log.total.kcal} target={program.targetKcal} />
              <p className="text-sm text-neutral-600">
                {log.total.kcal <= program.targetKcal
                  ? t.totals.remaining(program.targetKcal - log.total.kcal)
                  : t.totals.over(log.total.kcal - program.targetKcal)}
              </p>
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
