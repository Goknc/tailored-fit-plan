import Link from "next/link";
import { requireOnboardedUser } from "@/lib/session";
import { formatSignedKcal, formatSignedKg } from "@/domain/training/program-view";
import { getProgramHistory } from "@/server/weight-cycle";
import { tr } from "@/i18n/tr";

const t = tr.program.history;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export default async function ProgramHistoryPage() {
  const user = await requireOnboardedUser();
  const programs = await getProgramHistory(user.id);

  return (
    <main className="max-w-4xl space-y-5">
      <header className="space-y-1">
        <Link href="/program" className="text-sm text-muted-foreground underline">
          {t.back}
        </Link>
        <h1 className="font-hero text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
      </header>

      {programs.length === 0 ? (
        <p>{t.empty}</p>
      ) : (
        <ol className="space-y-3">
          {programs.map((p) => (
            <li key={p.id} className="space-y-1 rounded-2xl border bg-card p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-medium">
                  {tr.program.dateRange(dateFormat.format(p.startDate), dateFormat.format(p.endDate))}
                </h2>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {p.status === "ACTIVE" ? t.active : p.replacedEarly ? t.replacedEarly : t.archived}
                </span>
              </div>
              <p className="text-sm">
                {t.target(p.targetKcal)} · {tr.enums.splitType[p.splitType]}
              </p>
              <div className="space-y-0.5 text-sm text-muted-foreground">
                <p>{t.expected(formatSignedKg(p.expectedWeeklyChangeKg))}</p>
                {p.observedWeeklyChangeKg !== null && (
                  <p>{t.observed(formatSignedKg(p.observedWeeklyChangeKg))}</p>
                )}
                {p.startWeightKg !== null &&
                  (p.endWeightKg !== null ? (
                    <p>{t.weights(p.startWeightKg.toFixed(1), p.endWeightKg.toFixed(1))}</p>
                  ) : (
                    <p>{t.startWeight(p.startWeightKg.toFixed(1))}</p>
                  ))}
                {p.kcalAdjustment !== 0 && <p>{t.adjustment(formatSignedKcal(p.kcalAdjustment))}</p>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
