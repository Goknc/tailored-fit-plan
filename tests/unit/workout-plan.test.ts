import { describe, expect, it } from "vitest";
import {
  AiResponseError,
  assignRefs,
  parseWorkoutResponse,
  type PlanDayInput,
} from "../../src/ai/workout-plan";

const cand = (id: string) => ({
  id,
  nameEn: id,
  level: "beginner",
  mechanic: "compound",
  equipment: "barbell",
  primaryMuscles: ["chest"],
});

const days: PlanDayInput[] = [
  { dayIndex: 1, key: "push", focus: ["chest"], candidates: [cand("a"), cand("b"), cand("c")] },
];
const refs = assignRefs(days); // a → e1, b → e2, c → e3
const limits = { min: 2, max: 3 };
const explanation = "Bu program hedefine uygun, dengeli bir başlangıç sunuyor.";

const item = (ref: string, overrides = {}) => ({
  ref,
  sets: 3,
  repsMin: 8,
  repsMax: 12,
  restSec: 90,
  ...overrides,
});
const response = (exercises: object[]) =>
  JSON.stringify({ explanation, days: [{ dayIndex: 1, exercises }] });

describe("parseWorkoutResponse", () => {
  it("geçerli cevabı referanslardan gerçek id'lere çevirir", () => {
    const plan = parseWorkoutResponse(response([item("e1"), item("e3")]), days, refs, limits);
    expect(plan.days[0].exercises.map((e) => e.exerciseId)).toEqual(["a", "c"]);
  });

  it("JSON olmayan cevabı reddeder", () => {
    expect(() => parseWorkoutResponse("Tabii, işte programın:", days, refs, limits)).toThrow(
      AiResponseError,
    );
  });

  it("uydurma referansı reddeder", () => {
    expect(() =>
      parseWorkoutResponse(response([item("e1"), item("e99")]), days, refs, limits),
    ).toThrow(/geçersiz hareket/);
  });

  it("aynı günde tekrar eden hareketi reddeder", () => {
    expect(() =>
      parseWorkoutResponse(response([item("e1"), item("e1")]), days, refs, limits),
    ).toThrow(/tekrar eden/);
  });

  it("aralık dışı sayıları reddetmek yerine sınıra çeker", () => {
    const plan = parseWorkoutResponse(
      response([item("e1", { sets: 10, repsMin: 2, repsMax: 25, restSec: 400 }), item("e2")]),
      days,
      refs,
      limits,
    );
    expect(plan.days[0].exercises[0]).toMatchObject({ sets: 5, repsMin: 5, repsMax: 20, restSec: 180 });
  });

  it("repsMin > repsMax ise ikisini yer değiştirir", () => {
    const plan = parseWorkoutResponse(
      response([item("e1", { repsMin: 12, repsMax: 8 }), item("e2")]),
      days,
      refs,
      limits,
    );
    expect(plan.days[0].exercises[0]).toMatchObject({ repsMin: 8, repsMax: 12 });
  });

  it("hareket sayısı sınırların dışındaysa reddeder", () => {
    expect(() => parseWorkoutResponse(response([item("e1")]), days, refs, limits)).toThrow(
      /hareket var/,
    );
  });

  it("eksik günü reddeder", () => {
    const empty = JSON.stringify({ explanation, days: [] });
    expect(() => parseWorkoutResponse(empty, days, refs, limits)).toThrow(/gün eksik/);
  });
});