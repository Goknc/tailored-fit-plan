import { z } from "zod";
import { isValidDate } from "../date";
import { durationSchema } from "./workout-log";

/** MET değerleri Compendium of Physical Activities'e göre yaklaşıktır */
export const ACTIVITIES = {
  WALKING: 3.5,
  BRISK_WALKING: 4.3,
  RUNNING: 8.3,
  CYCLING: 7.5,
  SWIMMING: 6,
  JUMP_ROPE: 11.8,
  STRETCHING: 2.3,
  YOGA: 2.5,
  HIKING: 6,
  FOOTBALL: 7,
  DANCE: 5,
  OTHER_LIGHT: 3,
  OTHER_MODERATE: 5,
  OTHER_VIGOROUS: 8,
} as const;

export type ActivityKey = keyof typeof ACTIVITIES;
export const ACTIVITY_KEYS = Object.keys(ACTIVITIES) as [ActivityKey, ...ActivityKey[]];

/**
 * Net yakım: (MET − 1) × kilo × saat. Dinlenme harcaması TDEE'de zaten var,
 * düşülmezse hedefe eklenince çift sayılır.
 */
export function estimateActivityKcal(met: number, weightKg: number, durationMin: number): number {
  return Math.round((met - 1) * weightKg * (durationMin / 60));
}

export const activityInputSchema = z.object({
  date: z.string().refine(isValidDate),
  /** Altına eklendiği antrenman; dinlenme gününde boş */
  workoutDayId: z.string().min(1).nullable().default(null),
  activity: z.enum(ACTIVITY_KEYS),
  durationMin: durationSchema,
});
export type ActivityInput = z.infer<typeof activityInputSchema>;
