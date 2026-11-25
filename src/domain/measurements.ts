import { z } from "zod";

/** Kaydedilebilen vücut ölçüleri ve kabul edilen aralıklar (cm) */
export const MEASUREMENTS = {
  waistCm: { min: 40, max: 250 },
  hipCm: { min: 50, max: 250 },
  chestCm: { min: 50, max: 250 },
  armCm: { min: 15, max: 80 },
  thighCm: { min: 25, max: 120 },
  neckCm: { min: 20, max: 70 },
} as const;

export type MeasurementKey = keyof typeof MEASUREMENTS;
export const MEASUREMENT_KEYS = Object.keys(MEASUREMENTS) as MeasurementKey[];

export type MeasurementValues = Partial<Record<MeasurementKey, number>>;

function field(key: MeasurementKey) {
  const { min, max } = MEASUREMENTS[key];
  return z
    .number()
    .min(min, `${min}–${max} cm arasında olmalı`)
    .max(max, `${min}–${max} cm arasında olmalı`)
    .refine((v) => Math.round(v * 10) === v * 10, "En fazla bir ondalık basamak")
    .nullable()
    .optional();
}

/** Bugünün ölçüleri; boş bırakılanlar kaydedilmez, en az bir ölçü dolu olmalı */
export const measurementInputSchema = z
  .object(Object.fromEntries(MEASUREMENT_KEYS.map((k) => [k, field(k)])) as Record<MeasurementKey, ReturnType<typeof field>>)
  .refine((v) => MEASUREMENT_KEYS.some((k) => v[k] != null), "En az bir ölçü gir");

export type MeasurementInput = z.infer<typeof measurementInputSchema>;

/**
 * Her ölçünün en son değeri ve ilk kayda göre değişimi. Kayıtlar tarihe göre artan sırada
 * olmalı; bir ölçü hiç girilmediyse sonuçta yer almaz.
 */
export function measurementSummary(
  entries: readonly MeasurementValues[],
): Partial<Record<MeasurementKey, { latest: number; change: number | null }>> {
  const result: Partial<Record<MeasurementKey, { latest: number; change: number | null }>> = {};
  for (const key of MEASUREMENT_KEYS) {
    const values = entries.map((e) => e[key]).filter((v): v is number => v != null);
    if (values.length === 0) continue;
    const latest = values[values.length - 1];
    result[key] = {
      latest,
      change: values.length >= 2 ? Math.round((latest - values[0]) * 10) / 10 : null,
    };
  }
  return result;
}

/** Tarihin bulunduğu haftanın pazartesisi ("YYYY-MM-DD") */
export function weekStartMonday(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const offset = (d.getUTCDay() + 6) % 7; // pazartesi 0 ... pazar 6
  d.setUTCDate(d.getUTCDate() - offset);
  return d.toISOString().slice(0, 10);
}

/**
 * Haftalık ölçü hatırlatması gösterilmeli mi: takip açık, bu hafta (pazartesiden beri)
 * ölçü girilmemiş ve "bu hafta ölçmedim" denmemişse hafta boyunca görünür.
 */
export function measurementDue(input: {
  today: string;
  track: boolean;
  lastMeasurement: string | null;
  skippedOn: string | null;
}): boolean {
  if (!input.track) return false;
  const monday = weekStartMonday(input.today);
  if (input.lastMeasurement && input.lastMeasurement >= monday) return false;
  if (input.skippedOn && input.skippedOn >= monday) return false;
  return true;
}

export const weeklyActionSchema = z.object({ action: z.enum(["skip", "same"]) });
