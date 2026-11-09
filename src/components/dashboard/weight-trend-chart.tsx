"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDayMonth } from "@/domain/date";

const tick = { fill: "var(--muted-foreground)", fontSize: 12 };
const PADDING_KG = 1;

type Point = { date: string; weightKg: number };

function TrendTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: readonly { payload?: Point }[];
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-lg border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-lg">
      <p className="text-muted-foreground">{formatDayMonth(point.date)}</p>
      <p className="font-semibold">{point.weightKg.toFixed(1)} kg</p>
    </div>
  );
}

/** Tartılardan alan grafiği; yeşil çizgi, aşağı doğru solan dolgu */
export function WeightTrendChart({ points, height = 240 }: { points: Point[]; height?: number }) {
  const values = points.map((p) => p.weightKg);
  const min = Math.floor(Math.min(...values) - PADDING_KG);
  const max = Math.ceil(Math.max(...values) + PADDING_KG);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="weightFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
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
          <Tooltip content={<TrendTooltip />} cursor={{ stroke: "var(--border)" }} />
          <Area
            type="monotone"
            dataKey="weightKg"
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            fill="url(#weightFill)"
            dot={{ r: 3.5, fill: "var(--card)", stroke: "var(--chart-1)", strokeWidth: 2 }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
