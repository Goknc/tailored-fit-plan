import type { EXPERIENCES, TRAINING_ENVS } from "../profile/enums";
import { isEquipmentAvailable } from "./equipment";
import { isSuitable, type Limitation } from "./suitability";
import type { DayTemplate } from "./week-layout";

type Experience = (typeof EXPERIENCES)[number];
type TrainingEnv = (typeof TRAINING_ENVS)[number];

export type CatalogExercise = {
  id: string;
  nameEn: string;
  level: string;
  mechanic: string | null;
  equipment: string | null;
  primaryMuscles: string[];
};

export const LEVELS_BY_EXPERIENCE: Record<Experience, readonly string[]> = {
  BEGINNER: ["beginner"],
  INTERMEDIATE: ["beginner", "intermediate"],
  ADVANCED: ["beginner", "intermediate", "expert"],
};

/** Kas başına AI'a gönderilecek en fazla aday sayısı (token bütçesi için) */
export const MAX_PER_MUSCLE = 8;
/** Bir kas için bu sayıdan az aday kalırsa seviye filtresi o kas için gevşetilir */
const MIN_PER_MUSCLE = 2;

function compoundFirst(a: CatalogExercise, b: CatalogExercise): number {
  const score = (e: CatalogExercise) => (e.mechanic === "compound" ? 0 : 1);
  return score(a) - score(b) || a.nameEn.localeCompare(b.nameEn);
}

/**
 * Bir antrenman günü için katalogdan aday hareketleri seçer:
 * ortamda bulunan ekipman, deneyime uygun seviye, günün hedef kasları.
 */
export function selectCandidates(
  catalog: CatalogExercise[],
  day: DayTemplate,
  env: TrainingEnv,
  experience: Experience,
  excludedIds: ReadonlySet<string> = new Set(),
  limitations: readonly Limitation[] = [],
): CatalogExercise[] {
  const levels = LEVELS_BY_EXPERIENCE[experience];
  const available = catalog.filter(
    (e) => !excludedIds.has(e.id) && isEquipmentAvailable(e.equipment, env) && isSuitable(e, env, limitations),
  );

  const picked = new Map<string, CatalogExercise>();
  for (const muscle of day.focus) {
    const forMuscle = available.filter((e) => e.primaryMuscles.includes(muscle));
    let matching = forMuscle.filter((e) => levels.includes(e.level));
    if (matching.length < MIN_PER_MUSCLE) matching = forMuscle;

    for (const e of [...matching].sort(compoundFirst).slice(0, MAX_PER_MUSCLE)) {
      picked.set(e.id, e);
    }
  }
  return [...picked.values()];
}