import { describe, expect, it } from "vitest";
import { todayIn } from "../../src/domain/date";
import { formatDecimal } from "../../src/domain/format";

describe("formatDecimal", () => {
  it.each([
    [70, "70,0"],
    [18.46, "18,5"],
    [-0.4, "-0,4"],
    [1234.5, "1234,5"],
  ])("%d → %s", (value, expected) => {
    expect(formatDecimal(value)).toBe(expected);
  });
});

describe("gece yarısından sonraki kayıtlar", () => {
  it("Türkiye'de 00:00–03:00 arasında UTC hâlâ dünken bugünü verir", () => {
    expect(todayIn(undefined, new Date("2026-12-24T21:30:00Z"))).toBe("2026-12-25");
  });
});
