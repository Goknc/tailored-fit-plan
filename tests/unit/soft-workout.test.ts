import { describe, expect, it } from "vitest";
import { buildSoftDayKeys, planSoftDays, softAlternativeIds } from "../../src/domain/planner/soft-workout";
import { softWorkoutExplanation } from "../../src/domain/planner/explain";
import { isValidVideoId } from "../../src/domain/training/exercise-media";
import { estimateDayMinutes } from "../../src/domain/training/program-view";
import { isSoftSuitable, repsNote, repsText, SOFT_CONDITIONS, SOFT_EXERCISES, SOFT_STYLES, softExercise } from "../../src/domain/training/soft-exercises";
import { weekDays } from "../../src/domain/training/week-layout";
import { calculateNutritionPlan } from "../../src/domain/nutrition/calculate";
import { profileSchema } from "../../src/domain/profile/onboarding-schema";

const catalog = SOFT_EXERCISES.map((e) => ({ id: `db-${e.id}`, externalId: e.id }));
const source = (dbId: string) => softExercise(dbId.slice(3))!;

/** Durumların tüm alt kümeleri (256) */
const subsets = Array.from({ length: 2 ** SOFT_CONDITIONS.length }, (_, n) => SOFT_CONDITIONS.filter((_, i) => n & (1 << i)));

function seeded(seed: number) {
  let s = seed + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

describe("hafif ev hareketleri", () => {
  it("kimlikler ve adlar tekil; her hareketin Türkçe adımları ve videosu var", () => {
    expect(new Set(SOFT_EXERCISES.map((e) => e.id)).size).toBe(SOFT_EXERCISES.length);
    expect(new Set(SOFT_EXERCISES.map((e) => e.nameTr)).size).toBe(SOFT_EXERCISES.length);
    expect(new Set(SOFT_EXERCISES.map((e) => e.videoId)).size).toBe(SOFT_EXERCISES.length);
    for (const e of SOFT_EXERCISES) {
      expect(isValidVideoId(e.videoId), e.id).toBe(true);
      expect(e.steps.length, e.id).toBeGreaterThanOrEqual(3);
      expect(e.reps[0]).toBeLessThanOrEqual(e.reps[1]);
    }
  });
});

describe("planSoftDays", () => {
  it("her tarz, durum ve gün sayısında 7 hareketlik, durumlara uygun günler kurar", () => {
    let n = 0;
    for (const style of SOFT_STYLES) {
      for (const conditions of subsets) {
        const limitations = [style, ...conditions];
        for (const days of [2, 3, 4, 5, 6]) {
          const plan = planSoftDays(catalog, limitations, days, new Set(), seeded(n++));
          for (const day of plan) {
            const label = `${limitations.join("+")} ${days} ${day.key}`;
            expect(day.exercises.length, label).toBe(7);
            expect(new Set(day.exercises.map((e) => e.exerciseId)).size, label).toBe(7);
            for (const e of day.exercises) expect(isSoftSuitable(source(e.exerciseId), limitations), label).toBe(true);
            const minutes = estimateDayMinutes(day.exercises, day.key);
            expect(minutes, label).toBeGreaterThanOrEqual(15);
            expect(minutes, label).toBeLessThanOrEqual(30);
          }
        }
      }
    }
  });

  it("bel fıtığında öne eğilme ve bükülme isteyen hareket gelmez", () => {
    const ids = new Set(Array.from({ length: 40 }, (_, i) => planSoftDays(catalog, ["SOFT_CARE", "LUMBAR_DISC"], 6, new Set(), seeded(i))).flat().flatMap((d) => d.exercises.map((e) => source(e.exerciseId).id)));
    for (const id of ["Soft_Cat_Cow", "Soft_Childs_Pose", "Soft_Knee_To_Chest", "Soft_Seated_Hamstring_Stretch", "Soft_Straight_Leg_Raise", "Soft_Pelvic_Tilt"]) expect(ids.has(id), id).toBe(false);
  });

  it("ileri yaşta yere yatılan hareket gelmez", () => {
    const all = Array.from({ length: 40 }, (_, i) => planSoftDays(catalog, ["SOFT_SENIOR"], 6, new Set(), seeded(i))).flat();
    expect(all.flatMap((d) => d.exercises).some((e) => source(e.exerciseId).floor)).toBe(false);
  });

  it("'bir daha önerme' denen hareket seçilmez", () => {
    const excluded = new Set(["db-Soft_Sit_To_Stand"]);
    const all = Array.from({ length: 40 }, (_, i) => planSoftDays(catalog, ["SOFT_HOME"], 3, excluded, seeded(i))).flat();
    expect(all.flatMap((d) => d.exercises).some((e) => excluded.has(e.exerciseId))).toBe(false);
  });

  it("tek sayılı haftada ek gün haftadan haftaya döner", () => {
    const stored = buildSoftDayKeys(3).map((key, i) => ({ key, dayIndex: i + 1 }));
    expect(stored).toHaveLength(4);
    expect(weekDays(stored, 3, 1).map((d) => d.key)).toEqual(["soft_strength", "soft_posture", "soft_strength"]);
    expect(weekDays(stored, 3, 2).map((d) => d.key)).toEqual(["soft_posture", "soft_strength", "soft_posture"]);
  });
});

describe("hafif programın çevresi", () => {
  it("alternatifler aynı amaca hizmet eder ve kısıtlara uyar", () => {
    const ids = softAlternativeIds("Soft_Sit_To_Stand", ["SOFT_CARE", "KNEE", "LUMBAR_DISC"]);
    expect(ids).toEqual(["Soft_Seated_Quad_Set", "Soft_Short_Arc_Quad", "Soft_Heel_Dig"]);
    expect(softAlternativeIds("Barbell_Squat", [])).toEqual([]);
  });

  it("listede sayının ne olduğu ve süre yazar", () => {
    expect(repsText(1, "2–3", "Soft_Wall_Calf_Stretch")).toBe("2–3 kez");
    expect(repsText(1, "20–30", "Soft_Supported_March")).toBe("20–30 adım");
    expect(repsText(3, "8–12", "Barbell_Squat")).toBe("3 × 8–12");
    expect(repsNote("Soft_Seated_Quad_Set")).toBe("5 sn tut · her bacak");
    expect(repsNote("Barbell_Squat")).toBeNull();
    // "Tut" ya da "bekle" denen her harekette süre, "diğer bacağa geç" denende taraf bilgisi var
    for (const e of SOFT_EXERCISES) {
      if (/(\d+) saniye/.test(e.steps.join(" ")) && !/nefes al/.test(e.steps[0])) expect(e.hold, e.id).toBeTruthy();
      if (/Tekrarları tamamla, sonra diğer/.test(e.steps.join(" "))) expect(e.each, e.id).toBeTruthy();
    }
  });

  it("açıklama seçilen durumları ve doktor uyarısını içerir", () => {
    const text = softWorkoutExplanation({ limitations: ["SOFT_CARE", "LUMBAR_DISC"], daysPerWeek: 3 });
    expect(text.split("\n\n")).toHaveLength(3);
    expect(text).toContain("Belin için");
    expect(text).toContain("doktoruna");
  });

  it("hafif antrenman kalori hesabına klasikten az eklenir", () => {
    const input = { sex: "FEMALE", age: 60, heightCm: 160, weightKg: 70, activityLevel: "LIGHT", daysPerWeek: 3, goal: "MAINTAIN", pace: "SLOW" } as const;
    const bare = calculateNutritionPlan({ ...input, daysPerWeek: 0 }).tdee;
    const soft = calculateNutritionPlan({ ...input, softTraining: true }).tdee;
    expect(soft).toBeGreaterThan(bare);
    expect(soft).toBeLessThan(calculateNutritionPlan(input).tdee);
  });

  it("rahatsızlık tarzında en az bir durum, toplamda tek tarz istenir", () => {
    const base = {
      sex: "FEMALE", age: 50, heightCm: 165, weightKg: 70, trackMeasurements: false, goal: "MAINTAIN", pace: "SLOW", activityLevel: "LIGHT",
      trainingEnv: "BODYWEIGHT", daysPerWeek: 3, experience: "BEGINNER", splitType: "AUTO", dietPrefs: [], excludedFoods: "", mealsPerDay: 4, portionStyle: "VARIED",
    };
    const ok = (limitations: string[]) => profileSchema.safeParse({ ...base, limitations }).success;
    expect(ok([])).toBe(true);
    expect(ok(["SOFT_HOME"])).toBe(true);
    expect(ok(["SOFT_CARE"])).toBe(false);
    expect(ok(["SOFT_CARE", "NECK_DISC"])).toBe(true);
    expect(ok(["SOFT_HOME", "SOFT_SENIOR"])).toBe(false);
  });
});
