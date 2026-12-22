import type { ConcreteSplit } from "./split";

export type DayTemplate = {
  /** Arayüzde çeviri anahtarı olarak kullanılır: "push", "upper" ... */
  key: string;
  /** O gün çalışılacak kaslar (free-exercise-db kas adları) */
  focus: readonly string[];
};

const FULL_A: DayTemplate = {
  key: "full_body_a",
  focus: ["quadriceps", "chest", "lats", "middle back", "hamstrings", "shoulders", "abdominals", "biceps", "calves"],
};
const FULL_B: DayTemplate = {
  key: "full_body_b",
  focus: ["hamstrings", "glutes", "middle back", "chest", "quadriceps", "triceps", "biceps", "shoulders", "calves"],
};
const UPPER: DayTemplate = {
  key: "upper",
  focus: ["chest", "lats", "middle back", "shoulders", "biceps", "triceps"],
};
const LOWER: DayTemplate = {
  key: "lower",
  focus: ["quadriceps", "hamstrings", "glutes", "calves", "abdominals"],
};
const PUSH: DayTemplate = { key: "push", focus: ["chest", "shoulders", "triceps"] };
const PULL: DayTemplate = { key: "pull", focus: ["lats", "middle back", "biceps", "shoulders", "traps"] };
const LEGS: DayTemplate = {
  key: "legs",
  focus: ["quadriceps", "hamstrings", "glutes", "calves", "abdominals"],
};
const BRO_DAYS: DayTemplate[] = [
  { key: "chest", focus: ["chest", "triceps"] },
  { key: "back", focus: ["lats", "middle back", "lower back"] },
  LEGS,
  { key: "shoulders", focus: ["shoulders", "traps"] },
  { key: "arms", focus: ["biceps", "triceps", "forearms"] },
  { key: "core", focus: ["abdominals", "lower back"] },
];

function cycle(templates: DayTemplate[], days: number): DayTemplate[] {
  return Array.from({ length: days }, (_, i) => templates[i % templates.length]);
}

/** Split ve gün sayısından haftanın antrenman günlerini sırayla üretir. */
export function buildWeekLayout(split: ConcreteSplit, days: number): DayTemplate[] {
  switch (split) {
    case "FULL_BODY":
      return cycle([FULL_A, FULL_B], days);
    case "UPPER_LOWER":
      return cycle([UPPER, LOWER], days);
    case "PPL":
      return cycle([PUSH, PULL, LEGS], days);
    case "BRO_SPLIT":
      return BRO_DAYS.slice(0, days);
  }
}
/** Haftalara dönen temel gün sırası; dönüşümsüz bölümlerde (bro split) null */
function rotationCycle(split: ConcreteSplit): DayTemplate[] | null {
  switch (split) {
    case "FULL_BODY":
      return [FULL_A, FULL_B];
    case "UPPER_LOWER":
      return [UPPER, LOWER];
    case "PPL":
      return [PUSH, PULL, LEGS];
    case "BRO_SPLIT":
      return null;
  }
}

/**
 * Programda saklanacak antrenman günleri. Bölüm haftaya tam oturuyorsa yalnızca haftanın
 * günleri; oturmuyorsa (ör. 4 günlük PPL: push, pull, legs, push) ek gün haftadan haftaya
 * döner (1. hafta ek push, 2. hafta ek pull, 3. hafta ek legs) ve bir haftada iki kez gelen her
 * gün türü için ikinci bir varyant saklanır. İlk `days` gün 1. haftanın sırasıdır.
 */
export function buildProgramDays(split: ConcreteSplit, days: number): DayTemplate[] {
  const week1 = buildWeekLayout(split, days);
  const cycle = rotationCycle(split);
  if (!cycle || days % cycle.length === 0) return week1;
  const needed = new Map<string, number>();
  for (let week = 1; week <= cycle.length; week++) {
    const counts = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const key = cycle[((week - 1) * days + i) % cycle.length].key;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    for (const [key, n] of counts) needed.set(key, Math.max(needed.get(key) ?? 0, n));
  }
  const extra = cycle.flatMap((t) => {
    const have = week1.filter((d) => d.key === t.key).length;
    return Array.from({ length: Math.max(0, (needed.get(t.key) ?? 0) - have) }, () => t);
  });
  return [...week1, ...extra];
}

type StoredDay = { dayIndex: number; key: string };

/**
 * Programın verilen haftasındaki antrenman günleri, haftadaki sırasıyla (`slot` 1'den başlar).
 * Saklanan günlerin türleri ilk göründükleri sırayla dönüşüm sırasını verir; bir haftada aynı
 * türün k. tekrarı o türün k. varyantıdır. `daysPerWeek` boşsa (eski program) tüm günler döner.
 */
export function weekDays<T extends StoredDay>(stored: readonly T[], daysPerWeek: number | null, week: number): (T & { slot: number })[] {
  const sorted = stored.toSorted((a, b) => a.dayIndex - b.dayIndex);
  if (!daysPerWeek || sorted.length <= daysPerWeek) return sorted.map((d, i) => ({ ...d, slot: i + 1 }));
  const cycle = [...new Set(sorted.map((d) => d.key))];
  const seen = new Map<string, number>();
  return Array.from({ length: daysPerWeek }, (_, i) => {
    const key = cycle[((week - 1) * daysPerWeek + i) % cycle.length];
    const k = seen.get(key) ?? 0;
    seen.set(key, k + 1);
    const variants = sorted.filter((d) => d.key === key);
    return { ...(variants[k] ?? variants[0]), slot: i + 1 };
  });
}

/** Aynı türden birden çok gün saklıysa günün varyant harfi ("A", "B"); tek varyantta null */
export function dayVariant(stored: readonly StoredDay[], day: StoredDay): string | null {
  const same = stored.filter((d) => d.key === day.key).toSorted((a, b) => a.dayIndex - b.dayIndex);
  if (same.length < 2) return null;
  return String.fromCharCode(65 + same.findIndex((d) => d.dayIndex === day.dayIndex));
}

/** Ek günü haftadan haftaya dönen program mı? (eski programlarda daysPerWeek boş) */
export function rotatesWeekly(stored: readonly StoredDay[], daysPerWeek: number | null): boolean {
  return daysPerWeek !== null && stored.length > daysPerWeek;
}
