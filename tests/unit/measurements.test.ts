import { describe, expect, it } from "vitest";
import { measurementInputSchema, measurementSummary } from "../../src/domain/measurements";

describe("measurementInputSchema", () => {
  it.each([
    [{ waistCm: 85 }, true],
    [{ waistCm: 85.5, armCm: 34 }, true],
    [{ waistCm: null, hipCm: 100 }, true],
    [{}, false], // en az bir ölçü
    [{ waistCm: null }, false],
    [{ waistCm: 39.9 }, false], // alt sınır
    [{ waistCm: 250 }, true], // üst sınır
    [{ armCm: 81 }, false],
    [{ neckCm: 38.25 }, false], // tek ondalık
  ])("%j → %s", (input, valid) => {
    expect(measurementInputSchema.safeParse(input).success).toBe(valid);
  });
});

describe("measurementSummary", () => {
  it("son değer ve ilk kayda göre değişim", () => {
    const summary = measurementSummary([{ waistCm: 90, armCm: 32 }, { waistCm: 88.5 }, { waistCm: 87, armCm: 33.5 }]);
    expect(summary.waistCm).toEqual({ latest: 87, change: -3 });
    expect(summary.armCm).toEqual({ latest: 33.5, change: 1.5 });
  });

  it("tek kayıtta değişim yok, girilmeyen ölçü sonuçta yer almaz", () => {
    const summary = measurementSummary([{ hipCm: 100 }]);
    expect(summary.hipCm).toEqual({ latest: 100, change: null });
    expect(summary.waistCm).toBeUndefined();
  });
});
