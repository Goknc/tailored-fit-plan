import { describe, expect, it } from "vitest";
import { nextGenerationAt } from "../../src/domain/program-limit";

describe("nextGenerationAt", () => {
  const last = new Date("2026-11-03T10:00:00Z");

  it("hiç program yoksa hemen oluşturulabilir", () => {
    expect(nextGenerationAt(null, last)).toBeNull();
  });

  // Sınır değerler: tam 24 saat sonra serbest, bir an öncesinde değil
  it.each([
    ["2026-11-03T10:00:01Z", "2026-11-04T10:00:00.000Z"],
    ["2026-11-04T09:59:59Z", "2026-11-04T10:00:00.000Z"],
    ["2026-11-04T10:00:00Z", null],
    ["2026-11-05T00:00:00Z", null],
  ])("şimdi %s → %s", (now, expected) => {
    expect(nextGenerationAt(last, new Date(now))?.toISOString() ?? null).toBe(expected);
  });
});
