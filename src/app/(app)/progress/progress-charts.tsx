"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDayMonth } from "@/domain/date";
import type { DayPoint } from "@/domain/progress";
import { Panel } from "@/components/dashboard/ui";
import { tr } from "@/i18n/tr";

const t = tr.progress.charts;
const n = tr.program.nutrition;

const CHART_HEIGHT = 200;

const margin = { top: 8, right: 8, left: 0, bottom: 0 };
const tick = { fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "inherit" };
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
      <div className="rounded-lg border bg-card px-2 py-1 text-xs text-popover-foreground">
        <p className="text-muted-foreground">{formatDayMonth(point.payload.date)}</p>
        <p className="font-semibold">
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
    <Panel title={title} id={id} >
      {note && !empty && <p className="-mt-3 mb-3 text-xs text-muted-foreground">{note}</p>}
      {empty ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div style={{ height: CHART_HEIGHT }}>{children}</div>
      )}
    </Panel>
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
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 4" />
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
                stroke="var(--muted-foreground)"
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard id="burn-chart" title={t.burn} empty={hasBurn ? null : t.noBurn}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={margin}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 4" />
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

    </>
  );
}
