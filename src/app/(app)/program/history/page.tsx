import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CalendarRange, Flame, History, Scale } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { formatSignedKcal, formatSignedKg, programTypeLabel } from "@/domain/training/program-view";
import { getProgramHistory } from "@/server/weight-cycle";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { Heading, StatusPill } from "@/components/kit/kit";
import { cn } from "@/lib/utils";
import { tr } from "@/i18n/tr";
import { formatDecimal } from "@/domain/format";

export const metadata: Metadata = { title: tr.program.historyLink };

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
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold tabular-nums">{value}</dd>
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
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={History} tone="blue" label={t.stats.programs} value={programs.length} />
            <StatCard
              icon={CalendarRange}
              tone="amber"
              label={t.stats.since}
              value={first ? dateFormat.format(first.startDate) : "—"}
            />
            <StatCard icon={Flame} tone="green" label={t.stats.currentTarget} value={latest ? `${latest.targetKcal} kcal` : "—"} />
            <StatCard
              icon={Scale}
              tone="blue"
              label={t.stats.weightChange}
              value={weightChange === null ? "—" : `${formatSignedKg(weightChange)} kg`}
            />
          </section>

          <ol className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(20rem,1fr))]">
            {programs.map((p, i) => {
              const active = p.status === "ACTIVE";
              return (
                <li
                  key={p.id}
                  className={cn("space-y-4 border bg-card p-5", active && "")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-end gap-3">
                      <Heading className="text-3xl font-semibold text-muted-foreground tabular-nums">
                        {String(programs.length - i).padStart(2, "0")}
                      </Heading>
                      <div>
                        <p className="text-xs text-muted-foreground">{t.number(programs.length - i)}</p>
                        <h2 className="text-base leading-tight font-semibold">
                          {tr.program.dateRange(dateFormat.format(p.startDate), dateFormat.format(p.endDate))}
                        </h2>
                      </div>
                    </div>
                    <StatusPill tone={active ? "green" : p.replacedEarly ? "amber" : undefined} className="shrink-0">
                      {active ? t.active : p.replacedEarly ? t.replacedEarly : t.archived}
                    </StatusPill>
                  </div>
                  <dl className="divide-y divide-border border-t pt-2">
                    <Row label={t.labels.target} value={`${p.targetKcal} kcal`} />
                    <Row label={t.labels.split} value={programTypeLabel(p, tr.enums.splitType, tr.program.softType)} />
                    <Row label={t.labels.expected} value={`${formatSignedKg(p.expectedWeeklyChangeKg)} kg/hafta`} />
                    {p.observedWeeklyChangeKg !== null && (
                      <Row label={t.labels.observed} value={`${formatSignedKg(p.observedWeeklyChangeKg)} kg/hafta`} />
                    )}
                    {p.startWeightKg !== null && (
                      <Row
                        label={t.labels.weights}
                        value={
                          p.endWeightKg !== null
                            ? `${formatDecimal(p.startWeightKg)} → ${formatDecimal(p.endWeightKg)} kg`
                            : `${formatDecimal(p.startWeightKg)} kg`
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
