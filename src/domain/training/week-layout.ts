import type { ConcreteSplit } from "./split";

export type DayTemplate = {
  /** Arayüzde çeviri anahtarı olarak kullanılır: "push", "upper" ... */
  key: string;
  /** O gün çalışılacak kaslar (free-exercise-db kas adları) */
  focus: readonly string[];
};

const FULL_A: DayTemplate = {
  key: "full_body_a",
  focus: ["quadriceps", "chest", "lats", "shoulders", "abdominals"],
};
const FULL_B: DayTemplate = {
  key: "full_body_b",
  focus: ["hamstrings", "glutes", "middle back", "chest", "triceps", "biceps"],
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
const PULL: DayTemplate = { key: "pull", focus: ["lats", "middle back", "biceps", "traps"] };
const LEGS: DayTemplate = {
  key: "legs",
  focus: ["quadriceps", "hamstrings", "glutes", "calves"],
};
const BRO_DAYS: DayTemplate[] = [
  { key: "chest", focus: ["chest", "triceps"] },
  { key: "back", focus: ["lats", "middle back", "lower back"] },
  { key: "legs", focus: ["quadriceps", "hamstrings", "glutes", "calves"] },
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