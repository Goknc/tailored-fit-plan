import Link from "next/link";
import { ArrowLeft, CalendarRange, Flame, History, Scale } from "lucide-react";
import { requireOnboardedUser } from "@/lib/session";
import { formatSignedKcal, formatSignedKg } from "@/domain/training/program-view";
import { getProgramHistory } from "@/server/weight-cycle";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader, Panel, StatCard } from "@/components/dashboard/ui";
import { Misprint, Stamp } from "@/components/riso/riso";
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
    <div className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
      <dt className="font-type text-xs text-muted-foreground uppercase">{label}</dt>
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
          <section className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard icon={History} ink="blue" label={t.stats.programs} value={programs.length} />
            <StatCard
              icon={CalendarRange}
              ink="yellow"
              label={t.stats.since}
              value={first ? dateFormat.format(first.startDate) : "—"}
            />
            <StatCard icon={Flame} ink="pink" label={t.stats.currentTarget} value={latest ? `${latest.targetKcal} kcal` : "—"} />
            <StatCard
              icon={Scale}
              ink="blue"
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
                  className={cn("space-y-4 border bg-card p-5", active && "shadow-[5px_5px_0_rgb(255_72_176/0.55)]")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-end gap-3">
                      <Misprint base={active ? "pink" : "blue"} over={active ? "blue" : "pink"} className="text-5xl leading-none font-extrabold tracking-tighter">
                        {String(programs.length - i).padStart(2, "0")}
                      </Misprint>
                      <div>
                        <p className="font-type text-xs text-muted-foreground uppercase">{t.number(programs.length - i)}</p>
                        <h2 className="text-base leading-tight font-extrabold">
                          {tr.program.dateRange(dateFormat.format(p.startDate), dateFormat.format(p.endDate))}
                        </h2>
                      </div>
                    </div>
                    <Stamp ink={active ? "blue" : p.replacedEarly ? "pink" : "blue"} className={cn("shrink-0", !active && !p.replacedEarly && "opacity-60")}>
                      {active ? t.active : p.replacedEarly ? t.replacedEarly : t.archived}
                    </Stamp>
                  </div>
                  <dl className="divide-y divide-dashed divide-riso-ink/30 border-t-2 border-riso-ink pt-2">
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
