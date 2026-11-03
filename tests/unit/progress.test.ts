import { describe, expect, it } from "vitest";
import {
  DEFAULT_RANGE,
  buildDays,
  datesInRange,
  parseRange,
  summarize,
  type DayPoint,
} from "../../src/domain/progress";
import { formatDayMonth } from "../../src/domain/date";

describe("parseRange", () => {
  it.each([
    ["7", 7],
    ["30", 30],
    ["90", 90],
    ["14", DEFAULT_RANGE],
    ["abc", DEFAULT_RANGE],
    [undefined, DEFAULT_RANGE],
    [["7", "30"], DEFAULT_RANGE],
  ])("%s → %s", (value, range) => {
    expect(parseRange(value)).toBe(range);
  });
});

describe("datesInRange", () => {
  it("bugünle biter, ay sınırını geçer", () => {
    expect(datesInRange("2026-11-02", 4)).toEqual([
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ]);
  });
});

describe("formatDayMonth", () => {
  it("ay adı kısaltılmadan yazılır", () => {
    expect(formatDayMonth("2026-10-31")).toBe("31 Ekim");
    expect(formatDayMonth("2026-11-02")).toBe("2 Kasım");
  });
});

describe("buildDays", () => {
  const dates = ["2026-10-30", "2026-10-31"];
  const empty = { meals: [], burns: [], weights: [], workoutDates: [] };

  it("kayıt olmayan gün null, 0 kalorilik kayıt 0 kalır", () => {
    const days = buildDays(dates, { ...empty, meals: [{ date: "2026-10-31", kcal: 0 }] });
    expect(days[0].kcal).toBeNull();
    expect(days[1].kcal).toBe(0);
  });

  it("aynı günün kayıtları toplanır", () => {
    const [day] = buildDays(dates, {
      meals: [
        { date: "2026-10-30", kcal: 300 },
        { date: "2026-10-30", kcal: 450 },
      ],
      burns: [
        { date: "2026-10-30", kcal: 200 },
        { date: "2026-10-30", kcal: 100 },
      ],
      weights: [{ date: "2026-10-30", weightKg: 80.5 }],
      workoutDates: ["2026-10-30", "2026-10-30"],
    });
    expect(day).toEqual({ date: "2026-10-30", kcal: 750, burn: 300, weightKg: 80.5, workouts: 2 });
  });

  it("aralık dışındaki kayıtlar yok sayılır", () => {
    const days = buildDays(dates, { ...empty, meals: [{ date: "2026-10-29", kcal: 500 }] });
    expect(days.every((d) => d.kcal === null)).toBe(true);
  });
});

describe("summarize", () => {
  const day = (over: Partial<DayPoint> = {}): DayPoint => ({
    date: "2026-10-30",
    kcal: null,
    burn: null,
    weightKg: null,
    workouts: 0,
    ...over,
  });

  it("ortalama sadece kayıt girilen günlerden hesaplanır", () => {
    const result = summarize([day({ kcal: 2000 }), day(), day({ kcal: 1501 })]);
    expect(result.avgKcal).toBe(1751); // 1750.5
    expect(result.loggedDays).toBe(2);
  });

  it("kayıt yoksa ortalama ve kilo değişimi null", () => {
    expect(summarize([day()])).toMatchObject({ avgKcal: null, weightChange: null, totalBurn: 0 });
  });

  it("kilo değişimi için en az iki tartı gerekir", () => {
    expect(summarize([day({ weightKg: 80 })]).weightChange).toBeNull();
    expect(summarize([day({ weightKg: 80.4 }), day(), day({ weightKg: 79.2 })]).weightChange).toBe(-1.2);
  });

  it("antrenman ve yakım toplanır", () => {
    expect(
      summarize([day({ workouts: 1, burn: 250 }), day({ workouts: 2, burn: 400 })]),
    ).toMatchObject({ workouts: 3, totalBurn: 650 });
  });
});
