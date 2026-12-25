import { z } from "zod";
import { addDays } from "./date";
import {
  ADJUSTMENT_STEP_KCAL,
  ADJUSTMENT_TOLERANCE_KG,
  KCAL_PER_KG,
  MAX_CYCLE_ADJUSTMENT_KCAL,
  MAX_TOTAL_ADJUSTMENT_KCAL,
  MIN_KCAL,
  MIN_TREND_SPAN_DAYS,
} from "./nutrition/constants";
import type { SEXES } from "./profile/enums";

type Sex = (typeof SEXES)[number];

/** Haftalık tartı: son tartının üzerinden bu kadar gün geçince yeniden istenir */
export const WEIGH_IN_INTERVAL_DAYS = 7;

/** Kilo 0.1 kg hassasiyetle tutulur; küçük pay kayan nokta hatası için */
export const hasOneDecimal = (v: number) => Math.abs(v * 10 - Math.round(v * 10)) < 1e-9;

/** Onboarding'deki aralıkla aynı */
export const weightInputSchema = z.object({
  weightKg: z
    .number()
    .min(35)
    .max(250)
    .refine(hasOneDecimal),
  /** Olağandışı fark uyarısına rağmen kullanıcı "doğru" dediyse */
  confirmed: z.boolean().default(false),
});

/** Su ve sindirim yüzünden günden güne görülebilen oynama payı (kg) */
export const WEIGHT_NOISE_KG = 2;

/** Gerçekte görülebilecek en hızlı haftalık kilo değişimi; üstü büyük olasılıkla yazım hatası */
export const MAX_PLAUSIBLE_WEEKLY_CHANGE_KG = 1.5;

export function needsWeighIn(lastDate: string | null, today: string): boolean {
  return lastDate === null || lastDate <= addDays(today, -WEIGH_IN_INTERVAL_DAYS);
}

type WeightPoint = { date: string; weightKg: number };

function daysBetween(from: string, to: string): number {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
}

/** Önceki tartıdan bu yana geçen süreye göre fark inandırıcı değilse true (ör. 3 günde 50 kg) */
export function isUnusualWeightChange(
  previous: WeightPoint | null,
  weightKg: number,
  today: string,
): boolean {
  if (!previous) return false;
  const weeks = Math.max(0, daysBetween(previous.date, today)) / 7;
  const allowed = WEIGHT_NOISE_KG + MAX_PLAUSIBLE_WEEKLY_CHANGE_KG * weeks;
  return Math.abs(weightKg - previous.weightKg) > allowed;
}

/**
 * Tartılara uydurulan doğrunun eğimi (kg/hafta). Tek tek tartılardaki su/sindirim
 * oynamalarından ilk–son farkı kadar etkilenmez. Yeterli veri yoksa null.
 */
export function observedWeeklyChangeKg(weights: readonly WeightPoint[]): number | null {
  if (weights.length < 2) return null;
  const sorted = weights.toSorted((a, b) => a.date.localeCompare(b.date));
  const first = sorted[0].date;
  if (daysBetween(first, sorted[sorted.length - 1].date) < MIN_TREND_SPAN_DAYS) return null;

  const xs = sorted.map((w) => daysBetween(first, w.date));
  const ys = sorted.map((w) => w.weightKg);
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < xs.length; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) ** 2;
  }
  return Math.round((num / den) * 7 * 100) / 100;
}

export type AdjustmentSuggestion =
  /** Gerçek değişim beklenene yakın */
  | { kind: "on_track" }
  /** Ayar gerekiyor ama hedef alt sınırda ya da toplam ayar sınırında */
  | { kind: "limited" }
  | { kind: "adjust"; deltaKcal: number };

/**
 * Döngü sonu kalori ayarı önerisi. Fark toleransı aşarsa farkı kapatacak günlük kalori,
 * adımına yuvarlanıp döngü sınırıyla kırpılır; hedef alt sınırın, toplam ayar kendi
 * sınırının dışına çıkmaz.
 */
export function suggestKcalAdjustment(input: {
  expectedWeeklyChangeKg: number;
  observedWeeklyChangeKg: number;
  targetKcal: number;
  currentAdjustment: number;
  sex: Sex;
}): AdjustmentSuggestion {
  const gapKg = input.expectedWeeklyChangeKg - input.observedWeeklyChangeKg;
  // Küçük pay: 0.1 gibi ondalıkların kayan nokta hatası sınırdaki farkı toleransın dışına itmesin
  if (Math.abs(gapKg) <= ADJUSTMENT_TOLERANCE_KG + 1e-9) return { kind: "on_track" };

  const raw = (gapKg * KCAL_PER_KG) / 7;
  const capped = Math.max(-MAX_CYCLE_ADJUSTMENT_KCAL, Math.min(MAX_CYCLE_ADJUSTMENT_KCAL, raw));
  let delta = Math.round(capped / ADJUSTMENT_STEP_KCAL) * ADJUSTMENT_STEP_KCAL;

  const total = input.currentAdjustment + delta;
  if (total > MAX_TOTAL_ADJUSTMENT_KCAL) delta = MAX_TOTAL_ADJUSTMENT_KCAL - input.currentAdjustment;
  if (total < -MAX_TOTAL_ADJUSTMENT_KCAL) delta = -MAX_TOTAL_ADJUSTMENT_KCAL - input.currentAdjustment;

  const floor = MIN_KCAL[input.sex];
  if (input.targetKcal + delta < floor) delta = Math.min(0, floor - input.targetKcal);
  // Adıma oturmayan kırpılmış değerler aşağı (sıfıra doğru) yuvarlanır ki sınır aşılmasın
  delta = Math.trunc(delta / ADJUSTMENT_STEP_KCAL) * ADJUSTMENT_STEP_KCAL;

  return delta === 0 ? { kind: "limited" } : { kind: "adjust", deltaKcal: delta };
}

/**
 * Bir program döngüsünün tartıları: başlangıç günü veya öncesindeki son tartı (programın
 * hesaplandığı kilo) ve döngü içindekiler. Tartılar eskiden yeniye sıralı olmalı.
 */
export function cycleWeights(
  sortedWeights: readonly WeightPoint[],
  startDate: string,
  endDate: string,
): WeightPoint[] {
  const baseline = sortedWeights.findLast((w) => w.date <= startDate);
  const inCycle = sortedWeights.filter((w) => w.date > startDate && w.date <= endDate);
  return baseline ? [baseline, ...inCycle] : inCycle;
}

/**
 * Döngünün gerçek bitişi: süresi dolmadan yerine yeni program oluşturulduysa yenisinin
 * başladığı gün. O günün tartısı hem eskinin bitişi hem yeninin başlangıcı sayılır.
 */
export function actualCycleEnd(endDate: string, nextStartDate: string | null): string {
  return nextStartDate !== null && nextStartDate < endDate ? nextStartDate : endDate;
}
