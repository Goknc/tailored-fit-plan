import Link from "next/link";
import { ArrowLeft, CalendarRange, Flame, History, Scale } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { formatSignedKcal, formatSignedKg } from "@/domain/training/program-view";
import { getProgramHistory } from "@/server/weight-cycle";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";

const t = tr.program.history;

// Tarihler DB'de saat dilimsiz (@db.Date) tutulduğu için UTC ile gösterilir
const dateFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Kartta etiket–değer satırı */
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{value}</dd>
    </div>
  );
}

export default async function ProgramHistoryPage() {
  const user = await requireOnboardedUser();
  const programs = await getProgramHistory(user.id);

  const first = programs.at(-1);
  const latest = programs[0];
  const firstWeight = programs.findLast((p) => p.startWeightKg !== null)?.startWeightKg ?? null;
  const lastWeight = programs.find((p) => p.endWeightKg !== null)?.endWeightKg ?? null;
  const weightChange = firstWeight !== null && lastWeight !== null ? lastWeight - firstWeight : null;

  return (
    <main className="space-y-6">
      <PageHeader
        title={t.title}
        subtitle={t.subtitle}
        actions={
          <Link href="/program" className={buttonVariants({ variant: "outline" })}>
            <ArrowLeft aria-hidden /> {t.back}
          </Link>
        }
      />

      {programs.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">{t.empty}</p>
        </Panel>
      ) : (
        <>
          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard icon={History} label={t.stats.programs} value={programs.length} />
            <StatCard
              icon={CalendarRange}
              label={t.stats.since}
              value={first ? dateFormat.format(first.startDate) : "—"}
            />
            <StatCard icon={Flame} label={t.stats.currentTarget} value={latest ? `${latest.targetKcal} kcal` : "—"} />
            <StatCard
              icon={Scale}
              label={t.stats.weightChange}
              value={weightChange === null ? "—" : `${formatSignedKg(weightChange)} kg`}
            />
          </section>

          <ol className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
            {programs.map((p, i) => {
              const active = p.status === "ACTIVE";
              return (
                <li
                  key={p.id}
                  className={cn("space-y-4 rounded-2xl border bg-card p-5", active && "border-primary/40 ring-1 ring-primary/20")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                        {t.number(programs.length - i)}
                      </p>
                      <h2 className="mt-1 font-hero font-semibold">
                        {tr.program.dateRange(dateFormat.format(p.startDate), dateFormat.format(p.endDate))}
                      </h2>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium",
                        active
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : p.replacedEarly
                            ? "border-amber-400/30 bg-amber-400/10 text-amber-300"
                            : "text-muted-foreground",
                      )}
                    >
                      {active ? t.active : p.replacedEarly ? t.replacedEarly : t.archived}
                    </span>
                  </div>
                  <dl className="space-y-2 border-t pt-4">
                    <Row label={t.labels.target} value={`${p.targetKcal} kcal`} />
                    <Row label={t.labels.split} value={tr.enums.splitType[p.splitType]} />
                    <Row label={t.labels.expected} value={`${formatSignedKg(p.expectedWeeklyChangeKg)} kg/hafta`} />
                    {p.observedWeeklyChangeKg !== null && (
                      <Row label={t.labels.observed} value={`${formatSignedKg(p.observedWeeklyChangeKg)} kg/hafta`} />
                    )}
                    {p.startWeightKg !== null && (
                      <Row
                        label={t.labels.weights}
                        value={
                          p.endWeightKg !== null
                            ? `${p.startWeightKg.toFixed(1)} → ${p.endWeightKg.toFixed(1)} kg`
                            : `${p.startWeightKg.toFixed(1)} kg`
                        }
                      />
                    )}
                    {p.kcalAdjustment !== 0 && (
                      <Row label={t.labels.adjustment} value={`${formatSignedKcal(p.kcalAdjustment)} kcal`} />
                    )}
                  </dl>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </main>
  );
}
