"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDayMonth } from "@/domain/date";
import { formatDecimal } from "@/domain/format";

const tick = { fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "inherit" };
const PADDING = 1;

type Point = { date: string; value: number };

function TrendTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: readonly { payload?: Point }[];
  unit: string;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-lg border bg-card px-2.5 py-1.5 text-xs text-popover-foreground">
      <p className="text-muted-foreground">{formatDayMonth(point.date)}</p>
      <p className="font-semibold">
        {formatDecimal(point.value)} {unit}
      </p>
    </div>
  );
}

/** Tartılardan alan grafiği */
export function WeightTrendChart({
  points,
  height = 240,
}: {
  points: { date: string; weightKg: number }[];
  height?: number;
}) {
  return <TrendChart points={points.map((p) => ({ date: p.date, value: p.weightKg }))} unit="kg" height={height} />;
}

/** Zaman içindeki tek değerin alan grafiği; yeşil çizgi ve hafif dolgu */
export function TrendChart({ points, unit, height = 240 }: { points: Point[]; unit: string; height?: number }) {
  const values = points.map((p) => p.value);
  const min = Math.floor(Math.min(...values) - PADDING);
  const max = Math.ceil(Math.max(...values) + PADDING);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.28} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.04} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 4" stroke="var(--border)" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatDayMonth}
            tick={tick}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
          />
          <YAxis domain={[min, max]} tick={tick} tickLine={false} axisLine={false} width={36} allowDecimals={false} />
          <Tooltip content={<TrendTooltip unit={unit} />} cursor={{ stroke: "var(--border)" }} />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--chart-1)"
            strokeWidth={2}
            fill="url(#weightFill)"
            dot={{ r: 3.5, fill: "var(--card)", stroke: "var(--chart-1)", strokeWidth: 2 }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
