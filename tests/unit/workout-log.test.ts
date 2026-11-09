import { describe, expect, it } from "vitest";
import { activityInputSchema, estimateActivityKcal } from "../../src/domain/training/activity";
import { exerciseSearchVariants } from "../../src/domain/training/exercise-search";
import {
  appendExtras,
  durationSchema,
  estimateKcalBurned,
  splitKcalBySets,
  matchCompletedSets,
  repsSchema,
  workoutLogInputSchema,
} from "../../src/domain/training/workout-log";

describe("estimateKcalBurned", () => {
  it("MET × kilo × saat", () => {
    expect(estimateKcalBurned(80, 60)).toBe(280);
    expect(estimateKcalBurned(70, 45)).toBe(184); // 183.75
  });
});

describe("durationSchema", () => {
  // Sınır değerler: 1–300 dakika, tam sayı
  it.each([
    [0, false],
    [1, true],
    [300, true],
    [301, false],
    [45.5, false],
    [Number.NaN, false],
  ])("%s dk → %s", (minutes, valid) => {
    expect(durationSchema.safeParse(minutes).success).toBe(valid);
  });
});

describe("workoutLogInputSchema", () => {
  const input = (completedSets: number[]) => ({
    date: "2026-10-30",
    workoutDayId: "day",
    durationMin: 45,
    exercises: completedSets.map((n, i) => ({ workoutExerciseId: `we${i}`, completedSets: n, reps: 10 })),
  });

  it.each([
    [[3, 0], true],
    [[0, 0], false], // hiç set yoksa antrenman sayılmaz
    [[20], true],
    [[21], false],
    [[-1, 3], false],
    [[1.5], false],
    [[], false],
  ])("setler %j → %s", (sets, valid) => {
    expect(workoutLogInputSchema.safeParse(input(sets)).success).toBe(valid);
  });

  it("geçersiz takvim gününü reddeder", () => {
    expect(workoutLogInputSchema.safeParse({ ...input([3]), date: "2026-02-30" }).success).toBe(false);
  });
});

describe("matchCompletedSets", () => {
  const planned = [
    { id: "we1", exerciseId: "bench", order: 1, sets: 4 },
    { id: "we2", exerciseId: "row", order: 2, sets: 3 },
  ];

  it("hareket ve plan kopyasını çıkarır, sıra programdan gelir", () => {
    expect(
      matchCompletedSets(planned, [
        { workoutExerciseId: "we2", completedSets: 3, reps: 10 },
        { workoutExerciseId: "we1", completedSets: 2, reps: 10 },
      ]),
    ).toEqual([
      { exerciseId: "bench", order: 1, plannedSets: 4, completedSets: 2, reps: 10 },
      { exerciseId: "row", order: 2, plannedSets: 3, completedSets: 3, reps: 10 },
    ]);
  });

  it.each([
    ["eksik hareket", [{ workoutExerciseId: "we1", completedSets: 2, reps: 10 }]],
    [
      "başka güne ait hareket",
      [
        { workoutExerciseId: "we1", completedSets: 2, reps: 10 },
        { workoutExerciseId: "baska", completedSets: 3, reps: 10 },
      ],
    ],
    [
      "tekrarlanan hareket",
      [
        { workoutExerciseId: "we1", completedSets: 2, reps: 10 },
        { workoutExerciseId: "we1", completedSets: 3, reps: 10 },
      ],
    ],
  ])("%s reddedilir", (_label, input) => {
    expect(matchCompletedSets(planned, input)).toBeNull();
  });
});

describe("appendExtras", () => {
  const rows = [{ exerciseId: "bench", order: 1, plannedSets: 4, completedSets: 0, reps: 10 }];

  it("plan dışı hareketi plannedSets 0 ile sona ekler", () => {
    expect(appendExtras(rows, [{ exerciseId: "dips", completedSets: 3, reps: 10 }])).toEqual([
      ...rows,
      { exerciseId: "dips", order: 2, plannedSets: 0, completedSets: 3, reps: 10 },
    ]);
  });

  it.each([
    ["plandaki hareket", [{ exerciseId: "bench", completedSets: 3, reps: 10 }]],
    [
      "iki kez eklenen hareket",
      [
        { exerciseId: "dips", completedSets: 3, reps: 10 },
        { exerciseId: "dips", completedSets: 2, reps: 10 },
      ],
    ],
  ])("%s reddedilir", (_label, extras) => {
    expect(appendExtras(rows, extras)).toBeNull();
  });

  it("sadece plan dışı hareket yapıldıysa kayıt geçerlidir", () => {
    const input = {
      date: "2026-10-30",
      workoutDayId: "day",
      durationMin: 45,
      exercises: [{ workoutExerciseId: "we1", completedSets: 0, reps: 10 }],
    };
    expect(workoutLogInputSchema.safeParse(input).success).toBe(false);
    expect(
      workoutLogInputSchema.safeParse({
        ...input,
        extras: [{ exerciseId: "dips", completedSets: 1, reps: 10 }],
      }).success,
    ).toBe(true);
  });
});

describe("ek aktivite", () => {
  it("dinlenme harcamasını düşerek net yakım hesaplar", () => {
    expect(estimateActivityKcal(3.5, 80, 30)).toBe(100); // 2.5 × 80 × 0.5
    expect(estimateActivityKcal(1, 80, 30)).toBe(0);
  });

  it.each([
    [{ activity: "WALKING", durationMin: 30 }, true],
    [{ activity: "WALKING", durationMin: 0 }, false],
    [{ activity: "WALKING", durationMin: 301 }, false],
    [{ activity: "PARKOUR", durationMin: 30 }, false],
  ])("%j → %s", (body, valid) => {
    expect(activityInputSchema.safeParse({ date: "2026-10-30", ...body }).success).toBe(valid);
  });

  it("antrenman gününe bağlanabilir, verilmezse dinlenme günü sayılır", () => {
    const body = { date: "2026-10-30", activity: "RUNNING", durationMin: 60 };
    expect(activityInputSchema.parse(body).workoutDayId).toBeNull();
    expect(activityInputSchema.parse({ ...body, workoutDayId: "day" }).workoutDayId).toBe("day");
  });
});

describe("repsSchema", () => {
  // Sınır değerler: 1–100 tekrar, tam sayı
  it.each([
    [0, false],
    [1, true],
    [100, true],
    [101, false],
    [8.5, false],
  ])("%s tekrar → %s", (reps, valid) => {
    expect(repsSchema.safeParse(reps).success).toBe(valid);
  });
});

describe("exerciseSearchVariants", () => {
  it.each([
    ["şınav", "pushup"],
    ["ŞINAV", "push-up"],
    ["mekik", "sit-up"],
    ["barfiks", "pullup"],
    ["Barfiks", "chin-up"],
  ])("%s araması %s adını da arar", (query, english) => {
    expect(exerciseSearchVariants(query)[0]).toContain(english);
  });

  it("karşılığı olmayan kelime olduğu gibi aranır, her kelime ayrı eşleşir", () => {
    expect(exerciseSearchVariants("Barbell Squat")).toEqual([["barbell"], ["squat"]]);
    expect(exerciseSearchVariants("   ")).toEqual([]);
  });
});

describe("splitKcalBySets", () => {
  it("yakımı set sayısıyla orantılı dağıtır", () => {
    expect(splitKcalBySets(300, [4, 4, 2])).toEqual([120, 120, 60]);
  });

  it("yuvarlama artığını dağıtır; toplam korunur", () => {
    const parts = splitKcalBySets(100, [1, 1, 1]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(100);
    expect(parts.toSorted()).toEqual([33, 33, 34]);
  });

  it("set yapılmayan harekete pay vermez", () => {
    expect(splitKcalBySets(90, [3, 0])).toEqual([90, 0]);
  });

  it("hiç set yoksa hepsi 0", () => {
    expect(splitKcalBySets(200, [0, 0])).toEqual([0, 0]);
  });
});
