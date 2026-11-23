"use client";

import { useState } from "react";
import { TrendChart } from "@/components/dashboard/weight-trend-chart";
import { estimateOneRepMax } from "@/domain/training/workout-log";
import { formatDayMonth } from "@/domain/date";
import { tr } from "@/i18n/tr";

const t = tr.tracking.strength;
const kg = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 2 });

type LoadRow = { exerciseId: string; name: string; date: string; weightKg: number; reps: number | null };

/**
 * Hareket seçilir; her antrenmandaki ağırlık grafikte, en iyi ağırlık, tahmini 1 tekrar
 * maksimumu ve ilk kayda göre değişim kartlarda gösterilir.
 */
export function StrengthProgress({ rows }: { rows: LoadRow[] }) {
  // En çok kaydı olan hareketler önce
  const exercises = [...Map.groupBy(rows, (r) => r.exerciseId)]
    .map(([id, list]) => ({ id, name: list[0].name, list }))
    .toSorted((a, b) => b.list.length - a.list.length);
  const [selected, setSelected] = useState<string | null>(null);
  const current = exercises.find((e) => e.id === selected) ?? exercises[0];

  if (!current) return <p className="text-sm text-muted-foreground">{t.empty}</p>;

  const first = current.list[0];
  const last = current.list[current.list.length - 1];
  const best = current.list.reduce((a, b) => (b.weightKg > a.weightKg ? b : a));
  const bestOneRm = Math.max(...current.list.map((r) => estimateOneRepMax(r.weightKg, r.reps ?? 1)));
  const change = last.weightKg - first.weightKg;

  return (
    <div className="space-y-5">
      <label className="flex flex-wrap items-center gap-3 text-sm">
        <span className="font-type text-xs uppercase">{t.pick}</span>
        <select
          className="h-9 min-w-56 border-2 px-3 text-sm font-semibold"
          value={current.id}
          onChange={(e) => setSelected(e.target.value)}
        >
          {exercises.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name} ({t.sessions(e.list.length)})
            </option>
          ))}
        </select>
      </label>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t.last, value: `${kg.format(last.weightKg)} kg`, hint: last.reps ? t.reps(last.reps) : undefined },
          { label: t.best, value: `${kg.format(best.weightKg)} kg`, hint: formatDayMonth(best.date) },
          { label: t.oneRm, value: `~${kg.format(bestOneRm)} kg`, hint: t.oneRmHint },
          {
            label: t.change,
            value: current.list.length >= 2 ? `${change > 0 ? "+" : ""}${kg.format(change)} kg` : "—",
            hint: current.list.length >= 2 ? t.since(formatDayMonth(first.date)) : undefined,
          },
        ].map((card) => (
          <div key={card.label} className="border-2 border-riso-ink bg-riso-sheet p-3">
            <dt className="font-type text-[11px] font-semibold text-muted-foreground uppercase">{card.label}</dt>
            <dd className="mt-1 text-2xl font-extrabold tracking-tight tabular-nums">{card.value}</dd>
            {card.hint && <dd className="text-xs text-muted-foreground">{card.hint}</dd>}
          </div>
        ))}
      </dl>

      {current.list.length >= 2 ? (
        <TrendChart points={current.list.map((r) => ({ date: r.date, value: r.weightKg }))} unit="kg" height={240} />
      ) : (
        <p className="text-sm text-muted-foreground">{t.oneSession}</p>
      )}
    </div>
  );
}
