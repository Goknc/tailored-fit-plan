import { describe, expect, it } from "vitest";
import { findAlternatives, MAX_ALTERNATIVES } from "../../src/domain/training/alternatives";
import type { CatalogExercise } from "../../src/domain/training/candidates";

const ex = (
  id: string,
  muscles: string[],
  equipment: string | null,
  level = "beginner",
  mechanic: string | null = "compound",
): CatalogExercise => ({ id, nameEn: id, level, mechanic, equipment, primaryMuscles: muscles });

const bench = ex("bench", ["chest"], "barbell");
const catalog = [
  bench,
  ex("pushup", ["chest"], "body only"),
  ex("db-press", ["chest"], "dumbbell"),
  ex("cable-fly", ["chest"], "cable", "beginner", "isolation"),
  ex("db-fly", ["chest"], "dumbbell", "beginner", "isolation"),
  ex("dips", ["chest"], "body only", "intermediate"),
  ex("squat", ["quadriceps"], "barbell"),
];
const ids = (list: CatalogExercise[]) => list.map((e) => e.id);

describe("findAlternatives", () => {
  it("aynı ana kası çalıştıran hareketleri önerir, kendisini önermez", () => {
    const result = findAlternatives(catalog, bench, { env: "GYM", experience: "INTERMEDIATE" });
    expect(ids(result)).not.toContain("bench");
    expect(ids(result)).not.toContain("squat");
    expect(result.length).toBeGreaterThan(0);
  });

  it("compound yerine önce compound hareketleri sıralar", () => {
    const result = findAlternatives(catalog, bench, { env: "GYM", experience: "INTERMEDIATE" });
    expect(ids(result)).toEqual(["db-press", "dips", "pushup", "cable-fly", "db-fly"]);
  });

  it("isolation yerine önce isolation hareketleri sıralar", () => {
    const fly = catalog.find((e) => e.id === "db-fly")!;
    const result = findAlternatives(catalog, fly, { env: "GYM", experience: "INTERMEDIATE" });
    expect(ids(result).slice(0, 1)).toEqual(["cable-fly"]);
  });

  it("evde makine ve barbell hareketlerini önermez", () => {
    const pushup = catalog.find((e) => e.id === "pushup")!;
    const result = findAlternatives(catalog, pushup, { env: "HOME", experience: "INTERMEDIATE" });
    expect(ids(result)).toEqual(["db-press", "dips", "db-fly"]);
  });

  it("'bir daha önerme' listesindeki ve o gün zaten olan hareketleri önermez", () => {
    const result = findAlternatives(catalog, bench, {
      env: "GYM",
      experience: "INTERMEDIATE",
      excludedIds: new Set(["dips"]),
      dayExerciseIds: new Set(["bench", "db-press"]),
    });
    expect(ids(result)).toEqual(["pushup", "cable-fly", "db-fly"]);
  });

  it("yeni başlayana seviyesi üstündeki hareketi önermez", () => {
    const result = findAlternatives(catalog, bench, { env: "GYM", experience: "BEGINNER" });
    expect(ids(result)).not.toContain("dips");
  });

  it("seviyeye uygun alternatif azsa seviye filtresini gevşetir", () => {
    // Ekipmansızda yeni başlayana uygun tek alternatif pushup; dips de eklenir
    const result = findAlternatives(catalog, bench, { env: "BODYWEIGHT", experience: "BEGINNER" });
    expect(ids(result)).toEqual(["dips", "pushup"]);
  });

  it(`en fazla ${MAX_ALTERNATIVES} alternatif döner`, () => {
    const many = Array.from({ length: 20 }, (_, i) => ex(`chest-${i}`, ["chest"], "body only"));
    const result = findAlternatives([bench, ...many], bench, { env: "GYM", experience: "BEGINNER" });
    expect(result).toHaveLength(MAX_ALTERNATIVES);
  });

  it("ana kası olmayan harekette boş liste döner", () => {
    const result = findAlternatives(catalog, ex("x", [], null), { env: "GYM", experience: "BEGINNER" });
    expect(result).toEqual([]);
  });
});
