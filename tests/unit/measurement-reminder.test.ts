import { describe, expect, it } from "vitest";
import { measurementDue, weekStartMonday } from "../../src/domain/measurements";

describe("weekStartMonday", () => {
  it.each([
    ["2026-11-23", "2026-11-23"], // pazartesi
    ["2026-11-25", "2026-11-23"], // çarşamba
    ["2026-11-29", "2026-11-23"], // pazar
    ["2026-11-30", "2026-11-30"], // sonraki pazartesi
  ])("%s → %s", (date, monday) => {
    expect(weekStartMonday(date)).toBe(monday);
  });
});

describe("measurementDue", () => {
  const base = { today: "2026-11-25", track: true, lastMeasurement: null, skippedOn: null };
  it("takip kapalıysa gösterilmez", () => expect(measurementDue({ ...base, track: false })).toBe(false));
  it("hiç ölçü yoksa gösterilir", () => expect(measurementDue(base)).toBe(true));
  it("geçen hafta ölçüldüyse gösterilir", () => expect(measurementDue({ ...base, lastMeasurement: "2026-11-22" })).toBe(true));
  it("bu pazartesi ölçüldüyse gösterilmez", () => expect(measurementDue({ ...base, lastMeasurement: "2026-11-23" })).toBe(false));
  it("bu hafta atlandıysa gösterilmez", () => expect(measurementDue({ ...base, skippedOn: "2026-11-24" })).toBe(false));
  it("geçen hafta atlandıysa yine gösterilir", () => expect(measurementDue({ ...base, skippedOn: "2026-11-20" })).toBe(true));
});
