import type { EXPERIENCES, SPLIT_TYPES, TRAINING_ENVS } from "../profile/enums";

type SplitType = (typeof SPLIT_TYPES)[number];
export type ConcreteSplit = Exclude<SplitType, "AUTO">;
type Experience = (typeof EXPERIENCES)[number];
type TrainingEnv = (typeof TRAINING_ENVS)[number];

/**
 * Her split'in mantıklı çalıştığı haftalık gün sayıları. PPL 4–5 günde dönüşümlü gider
 * (5 gün: push, pull, legs, push, pull; sonraki hafta kaldığı yerden devam eder).
 */
export const SPLIT_DAYS: Record<ConcreteSplit, readonly number[]> = {
  FULL_BODY: [2, 3, 4],
  UPPER_LOWER: [2, 3, 4, 5, 6],
  PPL: [3, 4, 5, 6],
  BRO_SPLIT: [5, 6],
};

/** Ekipmansız çekiş ve pazu hareketi çok az: çekiş, sırt ya da kol günü tek başına dolmaz */
const NEEDS_EQUIPMENT: readonly ConcreteSplit[] = ["PPL", "BRO_SPLIT"];

/** Seçilen split ortamla uyumlu mu? (ekipmansızda PPL ve Bro Split olmaz) */
export function splitFitsEnv(chosen: SplitType, env: TrainingEnv): boolean {
  return chosen === "AUTO" || env !== "BODYWEIGHT" || !NEEDS_EQUIPMENT.includes(chosen);
}

/** Seçilen split bu gün sayısıyla uyumlu mu? (AUTO her zaman uyumlu) */
export function splitFitsDays(chosen: SplitType, days: number): boolean {
  return chosen === "AUTO" || SPLIT_DAYS[chosen].includes(days);
}

/**
 * Kullanıcı "sistem önersin" dediğinde gün sayısı ve deneyime göre split önerir. Her kasın haftada
 * yaklaşık iki kez çalıştığı düzenler seçilir; bölgesel düzen (haftada bir) yalnızca istenirse gelir.
 */
export function recommendSplit(days: number, experience: Experience, env: TrainingEnv = "GYM"): ConcreteSplit {
  if (days <= 3) return "FULL_BODY";
  if (days === 4) return "UPPER_LOWER";
  if (env === "BODYWEIGHT") return "UPPER_LOWER";
  if (days === 5) return experience === "ADVANCED" ? "PPL" : "UPPER_LOWER";
  return experience === "BEGINNER" ? "UPPER_LOWER" : "PPL";
}

/**
 * Kullanıcının seçimine uyar; seçilen split gün sayısıyla uyumsuzsa
 * (ör. 2 günlük PPL) ya da ortama uymuyorsa önerilen split'e geçer ve bunu bildirir.
 */
export function resolveSplit(
  chosen: SplitType,
  days: number,
  experience: Experience,
  env: TrainingEnv = "GYM",
): { split: ConcreteSplit; adjusted: boolean } {
  if (chosen !== "AUTO" && splitFitsDays(chosen, days) && splitFitsEnv(chosen, env)) {
    return { split: chosen, adjusted: false };
  }
  return { split: recommendSplit(days, experience, env), adjusted: chosen !== "AUTO" };
}