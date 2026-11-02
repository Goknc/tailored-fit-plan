import { addDays } from "./date";

export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];
export const DEFAULT_RANGE: Range = 30;

export function parseRange(value: unknown): Range {
  return RANGES.find((r) => String(r) === value) ?? DEFAULT_RANGE;
}

const shortDateFormat = new Intl.DateTimeFormat("tr-TR", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

/** "2026-10-31" → "31 Eki" */
export function shortDate(date: string): string {
  return shortDateFormat.format(new Date(`${date}T00:00:00Z`));
}

/** Bugünle biten, eskiden yeniye gün listesi */
export function datesInRange(today: string, days: number): string[] {
  return Array.from({ length: days }, (_, i) => addDays(today, i - days + 1));
}

export type DayPoint = {
  date: string;
  /** Kayıt olmayan günde null: "0 yedi" ile "kaydetmedi" karışmasın */
  kcal: number | null;
  burn: number | null;
  weightKg: number | null;
  workouts: number;
};

type Dated = { date: string; kcal: number };

function sumByDate(rows: readonly Dated[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const row of rows) totals.set(row.date, (totals.get(row.date) ?? 0) + row.kcal);
  return totals;
}

export function buildDays(
  dates: readonly string[],
  data: {
    meals: readonly Dated[];
    burns: readonly Dated[];
    weights: readonly { date: string; weightKg: number }[];
    workoutDates: readonly string[];
  },
): DayPoint[] {
  const meals = sumByDate(data.meals);
  const burns = sumByDate(data.burns);
  const weights = new Map(data.weights.map((w) => [w.date, w.weightKg]));

  return dates.map((date) => ({
    date,
    kcal: meals.get(date) ?? null,
    burn: burns.get(date) ?? null,
    weightKg: weights.get(date) ?? null,
    workouts: data.workoutDates.filter((d) => d === date).length,
  }));
}

export function summarize(days: readonly DayPoint[]) {
  const eaten = days.flatMap((d) => d.kcal ?? []);
  const weights = days.flatMap((d) => d.weightKg ?? []);
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    /** Sadece kayıt girilen günlerin ortalaması */
    avgKcal: eaten.length > 0 ? Math.round(eaten.reduce((a, b) => a + b, 0) / eaten.length) : null,
    loggedDays: eaten.length,
    workouts: days.reduce((sum, d) => sum + d.workouts, 0),
    totalBurn: days.reduce((sum, d) => sum + (d.burn ?? 0), 0),
    weightChange: weights.length >= 2 ? round1(weights[weights.length - 1] - weights[0]) : null,
  };
}
