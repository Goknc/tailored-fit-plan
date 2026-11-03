import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { SignOutButton } from "@/components/sign-out-button";
import { buttonVariants } from "@/components/ui/button";
import { formatDayMonth, fromDbDate, todayIn } from "@/domain/date";
import { PROGRAM_WEEKS, programWeek } from "@/domain/training/program-view";
import { needsWeighIn } from "@/domain/weight";
import { getLastWeight } from "@/server/weight-cycle";
import { tr } from "@/i18n/tr";
import { WeighInCard } from "./weigh-in-card";

const t = tr.today;

export default async function TodayPage() {
  const user = await requireOnboardedUser();
  const today = todayIn();

  const [last, program] = await Promise.all([
    getLastWeight(user.id),
    prisma.program.findFirst({
      where: { userId: user.id, status: "ACTIVE" },
      orderBy: { createdAt: "desc" },
      select: { startDate: true, endDate: true },
    }),
  ]);
  const cycleEnded = program !== null && today > fromDbDate(program.endDate);

  return (
    <main className="mx-auto max-w-md space-y-4 p-6">
      <h1 className="text-2xl font-bold">{t.title}</h1>
      <p>{t.greeting(user.name)}</p>

      {program &&
        (cycleEnded ? (
          <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            {t.cycle.ended}{" "}
            <Link href="/program" className="font-medium underline">
              {t.cycle.endedLink}
            </Link>
          </p>
        ) : (
          <p className="text-sm text-neutral-600">
            {t.cycle.week(programWeek(program.startDate, new Date(`${today}T00:00:00Z`)), PROGRAM_WEEKS)}
          </p>
        ))}

      <WeighInCard
        due={needsWeighIn(last?.date ?? null, today)}
        last={last && { weightKg: last.weightKg.toFixed(1), date: formatDayMonth(last.date) }}
      />

      <Link href="/log" className={buttonVariants()}>
        {t.logLink}
      </Link>
      <Link href="/workout" className={buttonVariants()}>
        {t.workoutLink}
      </Link>
      <Link href="/progress" className={buttonVariants({ variant: "outline" })}>
        {t.progressLink}
      </Link>
      <Link href="/program" className={buttonVariants({ variant: "outline" })}>
        {t.programLink}
      </Link>
      <Link href="/settings" className={buttonVariants({ variant: "outline" })}>
        {t.settingsLink}
      </Link>
      <SignOutButton />
    </main>
  );
}
