import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { selectCandidates, type CatalogExercise } from "../../src/domain/training/candidates";
import { isSuitable } from "../../src/domain/training/suitability";
import { buildWeekLayout } from "../../src/domain/training/week-layout";

const ex = (nameEn: string, level = "beginner", equipment: string | null = "body only") => ({ nameEn, level, equipment });

describe("isSuitable", () => {
  it.each([
    ["Pullups", "BODYWEIGHT", false], // barfiks demiri
    ["Chin-Up", "HOME", false],
    ["Dips - Triceps Version", "HOME", false], // paralel bar
    ["Handstand Push-Ups", "BODYWEIGHT", false],
    ["Dumbbell Bench Press", "HOME", false], // sehpa
    ["Bench Dips", "HOME", true], // sandalyeyle yapılır
    ["Incline Push-Up", "BODYWEIGHT", true],
    ["Pullups", "GYM", true],
  ] as const)("%s, %s → %s", (name, env, ok) => {
    expect(isSuitable(ex(name), env, [])).toBe(ok);
  });

  it.each([
    ["GENTLE", "Jump Squat", false],
    ["GENTLE", "Bodyweight Squat", true],
    ["BACK", "Stiff-Legged Dumbbell Deadlift", false],
    ["BACK", "3/4 Sit-Up", false],
    ["BACK", "Cross-Body Crunch", false],
    ["BACK", "Dead Bug", true],
    ["BACK", "Butt Lift (Bridge)", true],
    ["KNEE", "Bodyweight Walking Lunge", false],
    ["KNEE", "Dumbbell Step Ups", false],
    ["KNEE", "Single Leg Glute Bridge", true],
    ["SHOULDER", "Seated Dumbbell Press", false],
    ["SHOULDER", "Clean and Press", false],
    ["SHOULDER", "Bench Dips", false],
    ["SHOULDER", "Dumbbell Bicep Curl", true],
  ] as const)("%s: %s → %s", (limitation, name, ok) => {
    expect(isSuitable(ex(name), "GYM", [limitation])).toBe(ok);
  });

  it("hafif tempoda orta/ileri seviye ve halter hareketi yok", () => {
    expect(isSuitable(ex("Goblet Squat", "intermediate"), "GYM", ["GENTLE"])).toBe(false);
    expect(isSuitable(ex("Barbell Curl", "beginner", "barbell"), "GYM", ["GENTLE"])).toBe(false);
  });
});

describe("gerçek katalogla adaylar", () => {
  const raw = JSON.parse(readFileSync(join(__dirname, "../../prisma/seed-data/exercises.json"), "utf-8")) as {
    id: string; name: string; level: string; mechanic: string | null; equipment: string | null; primaryMuscles: string[]; category: string;
  }[];
  const catalog: CatalogExercise[] = raw
    .filter((e) => e.category === "strength")
    .map((e) => ({ id: e.id, nameEn: e.name, level: e.level, mechanic: e.mechanic, equipment: e.equipment, primaryMuscles: e.primaryMuscles }));
  const days = buildWeekLayout("FULL_BODY", 2);

  it("evde/ekipmansız programa barfiks, dips, amuda şınav girmez", () => {
    for (const env of ["HOME", "BODYWEIGHT"] as const) {
      const names = days.flatMap((d) => selectCandidates(catalog, d, env, "BEGINNER")).map((e) => e.nameEn);
      expect(names.filter((n) => /pull-?up|pullup|chin-?up|handstand|^dips/i.test(n))).toEqual([]);
    }
  });

  it("tüm kısıtlar birlikte seçilince de her gün için yeterli aday kalır", () => {
    for (const env of ["GYM", "HOME", "BODYWEIGHT"] as const) {
      for (const d of days) {
        const c = selectCandidates(catalog, d, env, "BEGINNER", new Set(), ["GENTLE", "BACK", "KNEE", "SHOULDER"]);
        expect(c.length).toBeGreaterThanOrEqual(6);
      }
    }
  });
});
