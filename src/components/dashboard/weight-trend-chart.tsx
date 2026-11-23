"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDayMonth } from "@/domain/date";

const tick = { fill: "var(--muted-foreground)", fontSize: 11, fontFamily: "var(--font-plex-mono)" };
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
    <div className="font-type border-2 border-riso-ink bg-riso-sheet px-2.5 py-1.5 text-xs text-popover-foreground shadow-[3px_3px_0_rgb(255_72_176/0.6)]">
      <p className="text-muted-foreground">{formatDayMonth(point.date)}</p>
      <p className="font-semibold">
        {point.value.toFixed(1)} {unit}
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

/** Zaman içindeki tek değerin alan grafiği; mavi mürekkep çizgi ve pembe kayık kopyası, raster dolgu */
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
          <Tooltip content={<TrendTooltip unit={unit} />} cursor={{ stroke: "var(--riso-ink)", strokeDasharray: "3 3" }} />
          {/* Kayık baskı: pembe kopya birkaç piksel aşağıda */}
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--chart-2)"
            strokeWidth={2.5}
            fill="none"
            dot={false}
            activeDot={false}
            style={{ transform: "translate(2px, 2px)", mixBlendMode: "multiply" }}
            isAnimationActive={false}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="var(--chart-1)"
            strokeWidth={2.5}
            fill="url(#weightFill)"
            dot={{ r: 3.5, fill: "var(--card)", stroke: "var(--riso-ink)", strokeWidth: 1.5 }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
