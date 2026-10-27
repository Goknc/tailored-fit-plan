import type { EXPERIENCES, SPLIT_TYPES } from "../profile/enums";

type SplitType = (typeof SPLIT_TYPES)[number];
export type ConcreteSplit = Exclude<SplitType, "AUTO">;
type Experience = (typeof EXPERIENCES)[number];

/** Her split'in mantıklı çalıştığı haftalık gün sayıları */
export const SPLIT_DAYS: Record<ConcreteSplit, readonly number[]> = {
  FULL_BODY: [2, 3, 4],
  UPPER_LOWER: [2, 3, 4, 5, 6],
  PPL: [3, 6],
  BRO_SPLIT: [5, 6],
};

/** Kullanıcı "sistem önersin" dediğinde gün sayısı ve deneyime göre split önerir. */
export function recommendSplit(days: number, experience: Experience): ConcreteSplit {
  if (days <= 3) return "FULL_BODY";
  if (days === 4) return "UPPER_LOWER";
  if (days === 5) return experience === "ADVANCED" ? "BRO_SPLIT" : "UPPER_LOWER";
  return experience === "BEGINNER" ? "UPPER_LOWER" : "PPL";
}

/**
 * Kullanıcının seçimine uyar; seçilen split gün sayısıyla uyumsuzsa
 * (ör. 2 günlük PPL) önerilen split'e geçer ve bunu bildirir.
 */
export function resolveSplit(
  chosen: SplitType,
  days: number,
  experience: Experience,
): { split: ConcreteSplit; adjusted: boolean } {
  if (chosen !== "AUTO" && SPLIT_DAYS[chosen].includes(days)) {
    return { split: chosen, adjusted: false };
  }
  return { split: recommendSplit(days, experience), adjusted: chosen !== "AUTO" };
}