import { isSoftSuitable, SOFT_EXERCISES, softStyle, type SoftExercise, type SoftSlot } from "../training/soft-exercises";
import type { PlannedDay, PlannedExercise, Rng } from "./workout";

/**
 * Hafif ev programı: her gün ısınmayla başlar, esneme ya da nefesle biter; arada tüm vücuda
 * küçük ve destekli hareketler gelir. A günü güç ve denge, B günü duruş ve karın ağırlıklıdır.
 */

export const SOFT_DAY_KEYS = ["soft_strength", "soft_posture"] as const;

const SLOTS: Record<(typeof SOFT_DAY_KEYS)[number], readonly SoftSlot[]> = {
  soft_strength: ["warm", "legs", "push", "hip", "posture", "balance", "stretch"],
  soft_posture: ["warm", "posture", "hip", "core", "legs", "balance", "stretch"],
};

/** Haftanın günleri, sırayla. Tek sayılı günlerde ek gün haftadan haftaya dönsün diye iki türden eşit sayıda saklanır. */
export function buildSoftDayKeys(daysPerWeek: number): string[] {
  const total = daysPerWeek % 2 === 0 ? daysPerWeek : daysPerWeek + 1;
  return Array.from({ length: total }, (_, i) => SOFT_DAY_KEYS[i % 2]);
}

/** Set ve dinlenme: ısınma ve esneme tek set; diğerleri iki set, ek durumu olmayan ev tarzında üç set */
export function softPrescription(e: SoftExercise, limitations: readonly string[]): Omit<PlannedExercise, "exerciseId"> {
  const [repsMin, repsMax] = e.reps;
  if (e.slot === "warm" || e.slot === "stretch") return { sets: 1, repsMin, repsMax, restSec: 30 };
  const strong = softStyle(limitations) === "SOFT_HOME" && limitations.length === 1;
  const strength = e.slot === "legs" || e.slot === "push" || e.slot === "hip";
  return { sets: strong && strength ? 3 : 2, repsMin, repsMax, restSec: strong ? 45 : 60 };
}

/**
 * Programı kurar. `catalog` veritabanındaki hareketleri externalId ile eşler; orada olmayan hareket
 * seçilmez. Kullanıcının "bir daha önerme" dedikleri, yerine konacak hareket varken kullanılmaz.
 */
export function planSoftDays(
  catalog: readonly { id: string; externalId: string }[],
  limitations: readonly string[],
  daysPerWeek: number,
  excludedIds: ReadonlySet<string> = new Set(),
  rng: Rng = Math.random,
): (PlannedDay & { key: string })[] {
  const dbId = new Map(catalog.map((c) => [c.externalId, c.id]));
  const pool = SOFT_EXERCISES.filter((e) => dbId.has(e.id) && !excludedIds.has(dbId.get(e.id)!) && isSoftSuitable(e, limitations));
  const uses = new Map<string, number>();

  return buildSoftDayKeys(daysPerWeek).map((key, i) => {
    const chosen: SoftExercise[] = [];
    for (const slot of SLOTS[key as (typeof SOFT_DAY_KEYS)[number]]) {
      const options = pool.filter((e) => e.slot === slot);
      if (options.length === 0) continue;
      // Hafta içinde en az kullanılan önce; eşitlikte kişinin durumuna iyi gelen, sonra rastgele
      const score = (e: SoftExercise) => (uses.get(e.id) ?? 0) * 2 - ((e.goodFor ?? []).some((c) => limitations.includes(c)) ? 1 : 0);
      const best = Math.min(...options.map(score));
      const top = options.filter((e) => score(e) === best);
      const pick = top[Math.min(Math.floor(rng() * top.length), top.length - 1)];
      uses.set(pick.id, (uses.get(pick.id) ?? 0) + 1);
      chosen.push(pick);
    }
    return {
      dayIndex: i + 1,
      key,
      exercises: chosen.map((e) => ({ exerciseId: dbId.get(e.id)!, ...softPrescription(e, limitations) })),
    };
  });
}

/** Aynı amaca hizmet eden, kişinin durumuna uygun diğer hafif hareketler */
export function softAlternativeIds(externalId: string, limitations: readonly string[]): string[] {
  const current = SOFT_EXERCISES.find((e) => e.id === externalId);
  if (!current) return [];
  return SOFT_EXERCISES.filter((e) => e.slot === current.slot && e.id !== externalId && isSoftSuitable(e, limitations)).map((e) => e.id);
}
