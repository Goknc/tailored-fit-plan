"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDayMonth } from "@/domain/date";
import type { DayPoint } from "@/domain/progress";
import { tr } from "@/i18n/tr";

const t = tr.progress.charts;
const n = tr.program.nutrition;

const CHART_HEIGHT = 200;
const WEIGHT_PADDING_KG = 1;

const margin = { top: 8, right: 8, left: 0, bottom: 0 };
const tick = { fill: "var(--muted-foreground)", fontSize: 12 };
const xAxis = {
  dataKey: "date",
  tickFormatter: formatDayMonth,
  tick,
  tickLine: false,
  axisLine: { stroke: "var(--border)" },
  minTickGap: 24,
} as const;
const yAxis = { tick, tickLine: false, axisLine: false, width: 40 } as const;

type TipProps = {
  active?: boolean;
  payload?: readonly { value?: unknown; payload?: DayPoint }[];
};

function dayTooltip(unit: string) {
  return function DayTooltip({ active, payload }: TipProps) {
    const point = payload?.[0];
    if (!active || !point?.payload) return null;
    return (
      <div className="rounded-lg border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm">
        <p className="text-muted-foreground">{formatDayMonth(point.payload.date)}</p>
        <p className="font-medium">
          {typeof point.value === "number" ? t.value(point.value, unit) : t.noEntry}
        </p>
      </div>
    );
  };
}

function ChartCard({
  id,
  title,
  note,
  empty,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  /** Doluysa grafik yerine bu mesaj gösterilir */
  empty: string | null;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="space-y-2 rounded-xl border p-4">
      <h2 id={id} className="font-semibold">
        {title}
      </h2>
      {note && !empty && <p className="text-xs text-neutral-600">{note}</p>}
      {empty ? (
        <p className="text-sm text-neutral-600">{empty}</p>
      ) : (
        <div style={{ height: CHART_HEIGHT }}>{children}</div>
      )}
    </section>
  );
}

export function ProgressCharts({
  days,
  targetKcal,
}: {
  days: DayPoint[];
  targetKcal: number | null;
}) {
  const hasKcal = days.some((d) => d.kcal !== null);
  const hasBurn = days.some((d) => d.burn !== null);
  const hasWeight = days.some((d) => d.weightKg !== null);

  return (
    <>
      <ChartCard
        id="kcal-chart"
        title={t.kcal}
        note={targetKcal === null ? undefined : t.target(targetKcal)}
        empty={hasKcal ? null : t.noKcal}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={margin}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis {...xAxis} />
            <YAxis {...yAxis} allowDecimals={false} />
            <Tooltip content={dayTooltip(n.kcal)} cursor={{ fill: "var(--muted)" }} />
            <Bar
              dataKey="kcal"
              fill="var(--chart-1)"
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
              isAnimationActive={false}
            />
            {targetKcal !== null && (
              <ReferenceLine
                y={targetKcal}
                ifOverflow="extendDomain"
                stroke="var(--foreground)"
                strokeDasharray="4 4"
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard id="burn-chart" title={t.burn} empty={hasBurn ? null : t.noBurn}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={margin}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis {...xAxis} />
            <YAxis {...yAxis} allowDecimals={false} />
            <Tooltip content={dayTooltip(n.kcal)} cursor={{ fill: "var(--muted)" }} />
            <Bar
              dataKey="burn"
              fill="var(--chart-2)"
              radius={[4, 4, 0, 0]}
              maxBarSize={16}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard id="weight-chart" title={t.weight} empty={hasWeight ? null : t.noWeight}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={days} margin={margin}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis {...xAxis} />
            <YAxis
              {...yAxis}
              domain={[
                (min: number) => Math.floor(min - WEIGHT_PADDING_KG),
                (max: number) => Math.ceil(max + WEIGHT_PADDING_KG),
              ]}
              allowDecimals={false}
            />
            <Tooltip content={dayTooltip("kg")} cursor={{ stroke: "var(--muted-foreground)" }} />
            {/* Tartı seyrek girilir: aradaki günler atlanıp noktalar birleştirilir */}
            <Line
              dataKey="weightKg"
              connectNulls
              stroke="var(--chart-3)"
              strokeWidth={2}
              dot={{ r: 4, fill: "var(--chart-3)", stroke: "var(--background)", strokeWidth: 2 }}
              activeDot={{ r: 5 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </>
  );
}
