import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { exerciseInstructions } from "../../src/domain/training/instructions";
import turkish from "../../src/domain/training/instructions-tr.json";
import { SOFT_CATEGORY, SOFT_EXERCISES } from "../../src/domain/training/soft-exercises";

type RawExercise = { id: string; category: string };
const seed = (name: string) =>
  JSON.parse(readFileSync(join(process.cwd(), "prisma", "seed-data", name), "utf-8")) as RawExercise[];
const exercises = [...seed("exercises.json"), ...seed("exercises-extra.json")];
const texts: Record<string, string[]> = turkish;

describe("Türkçe hareket anlatımları", () => {
  it("katalogdaki her genel hareketin Türkçe anlatımı var, fazladan kayıt yok", () => {
    const ids = exercises.map((e) => e.id);
    expect(ids.filter((id) => !texts[id])).toEqual([]);
    const known = new Set(ids);
    expect(Object.keys(texts).filter((id) => !known.has(id))).toEqual([]);
  });

  it("her anlatım noktayla biten, boş olmayan adımlardan oluşur", () => {
    for (const [id, steps] of Object.entries(texts)) {
      expect(steps.length, id).toBeGreaterThanOrEqual(3);
      for (const step of steps) expect(step, id).toMatch(/^[A-ZÇĞİÖŞÜ0-9].*\.$/);
    }
  });

  it("hareket anlatımlarında ve arayüz metinlerinde noktalı virgül yok", () => {
    expect(Object.values(texts).flat().filter((s) => s.includes(";"))).toEqual([]);
    expect(SOFT_EXERCISES.flatMap((e) => e.steps).filter((s) => s.includes(";"))).toEqual([]);
    // Açıklama satırları ekranda görünmez, sayılmaz
    const lines = ["src/i18n/tr.ts", "src/domain/planner/explain.ts"].flatMap((f) => readFileSync(join(process.cwd(), f), "utf-8").split("\n"));
    expect(lines.filter((l) => !/^\s*(\/\/|\/?\*)/.test(l) && /[\p{L}\d)]; ["“(]?[\p{L}\d]/u.test(l))).toEqual([]);
  });

  it("İngilizce metinden kalma kelime içermez", () => {
    for (const [id, steps] of Object.entries(texts))
      expect(steps.join(" "), id).not.toMatch(/\b(the|your|with|and|this|position|slowly|repeat)\b/i);
  });

  it("Türkçesi olanı Türkçe gösterir, olmayanı İngilizce diye işaretler", () => {
    const shown = exerciseInstructions({ externalId: "Pushups", category: "strength", instructionsEn: ["Lie down."] });
    expect(shown).toEqual({ instructions: texts.Pushups, instructionsInEnglish: false });
    expect(exerciseInstructions({ externalId: "constructor", category: "strength", instructionsEn: ["Lie down."] })).toEqual({
      instructions: ["Lie down."],
      instructionsInEnglish: true,
    });
    expect(exerciseInstructions({ externalId: "x", category: SOFT_CATEGORY, instructionsEn: ["Otur."] }).instructionsInEnglish).toBe(false);
  });
});
