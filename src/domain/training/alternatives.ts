import type { EXPERIENCES, TRAINING_ENVS } from "../profile/enums";
import type { CatalogExercise } from "./candidates";
import { bestFirst, isProgramWorthy, LEVELS_BY_EXPERIENCE } from "./candidates";
import { isEquipmentAvailable } from "./equipment";
import { isSuitable, type Limitation } from "./suitability";

type Experience = (typeof EXPERIENCES)[number];
type TrainingEnv = (typeof TRAINING_ENVS)[number];

/** Kullanıcıya gösterilecek en fazla alternatif sayısı */
export const MAX_ALTERNATIVES = 12;
/** Seviyeye uygun alternatif bu sayıdan azsa seviye filtresi gevşetilir */
const MIN_ALTERNATIVES = 3;

type AlternativeOptions = {
  env: TrainingEnv;
  experience: Experience;
  /** Kullanıcının "bir daha önerme" listesi */
  excludedIds?: ReadonlySet<string>;
  /** O gün programda zaten olan hareketler (değiştirilen dahil) */
  dayExerciseIds?: ReadonlySet<string>;
  /** Kullanıcının hareket kısıtları */
  limitations?: readonly Limitation[];
};

/**
 * Bir hareketin yerine geçebilecek hareketleri bulur (AI kullanmaz):
 * aynı ana kas, kullanıcının ortamındaki ekipman, deneyime uygun seviye.
 * Program motorunun hiç vermediği hareketler (olimpik kaldırışlar, süreli duruşlar vb.) burada da önerilmez.
 * Değiştirilen hareketle aynı mekanikteki (compound → compound) hareketler önce, aralarında en yaygın olanlar başta gelir.
 */
export function findAlternatives<T extends CatalogExercise>(
  catalog: T[],
  current: CatalogExercise,
  { env, experience, excludedIds = new Set(), dayExerciseIds = new Set(), limitations = [] }: AlternativeOptions,
): T[] {
  const mainMuscle = current.primaryMuscles[0];
  if (!mainMuscle) return [];

  const sameMuscle = catalog.filter(
    (e) =>
      e.id !== current.id &&
      !excludedIds.has(e.id) &&
      !dayExerciseIds.has(e.id) &&
      e.primaryMuscles[0] === mainMuscle &&
      isProgramWorthy(e) &&
      isEquipmentAvailable(e.equipment, env) &&
      isSuitable(e, env, limitations),
  );

  const levels = LEVELS_BY_EXPERIENCE[experience];
  let matching = sameMuscle.filter((e) => levels.includes(e.level));
  if (matching.length < MIN_ALTERNATIVES) matching = sameMuscle;

  const mechanicScore = (e: CatalogExercise) => (e.mechanic === current.mechanic ? 0 : 1);
  return [...matching]
    .sort((a, b) => mechanicScore(a) - mechanicScore(b) || bestFirst(a, b))
    .slice(0, MAX_ALTERNATIVES);
}
