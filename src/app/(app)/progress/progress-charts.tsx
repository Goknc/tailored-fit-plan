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
const tick = { fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-plex-mono)" };
const xAxis = {
  dataKey: "date",
  tickFormatter: formatDayMonth,
  tick,
  tickLine: false,
  axisLine: { stroke: "var(--riso-ink)", strokeWidth: 1.5 },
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
      <div className="font-type border-2 border-riso-ink bg-riso-sheet px-2 py-1 text-xs text-popover-foreground shadow-[3px_3px_0_rgb(255_72_176/0.6)]">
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
  ink,
  children,
}: {
  id: string;
  title: string;
  ink?: "pink" | "blue" | "yellow";
  note?: string;
  /** Doluysa grafik yerine bu mesaj gösterilir */
  empty: string | null;
  children: ReactNode;
}) {
  return (
    <Panel title={title} id={id} ink={ink}>
      {note && !empty && <p className="font-type -mt-3 mb-3 text-xs text-muted-foreground">{note}</p>}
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
        ink="blue"
        empty={hasKcal ? null : t.noKcal}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={margin}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 4" />
            <XAxis {...xAxis} />
            <YAxis {...yAxis} allowDecimals={false} />
            <Tooltip content={dayTooltip(n.kcal)} cursor={{ fill: "rgb(255 232 0 / 0.35)" }} />
            <Bar
              dataKey="kcal"
              fill="var(--chart-1)"
              stroke="var(--riso-ink)"
              strokeWidth={1.5}
              maxBarSize={16}
              isAnimationActive={false}
            />
            {targetKcal !== null && (
              <ReferenceLine
                y={targetKcal}
                ifOverflow="extendDomain"
                stroke="var(--riso-pink)"
                strokeWidth={2}
                strokeDasharray="6 4"
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard id="burn-chart" title={t.burn} ink="pink" empty={hasBurn ? null : t.noBurn}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={days} margin={margin}>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="2 4" />
            <XAxis {...xAxis} />
            <YAxis {...yAxis} allowDecimals={false} />
            <Tooltip content={dayTooltip(n.kcal)} cursor={{ fill: "rgb(255 232 0 / 0.35)" }} />
            <Bar
              dataKey="burn"
              fill="var(--chart-2)"
              stroke="var(--riso-ink)"
              strokeWidth={1.5}
              maxBarSize={16}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

    </>
  );
}
