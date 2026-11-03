import { describe, expect, it } from "vitest";
import { missingConsents } from "../../src/domain/consent";

describe("missingConsents", () => {
  const v = "2026-11-v2";

  it("ikisi de güncel sürümdeyse eksik yok", () => {
    expect(
      missingConsents(
        [
          { type: "KVKK", textVersion: v },
          { type: "DISCLAIMER", textVersion: v },
          { type: "CROSS_BORDER", textVersion: v },
        ],
        v,
      ),
    ).toEqual([]);
  });

  it("eski sürüm onayı sayılmaz (metin güncellenince yeniden onay)", () => {
    expect(
      missingConsents(
        [
          { type: "KVKK", textVersion: "2026-10-v1" },
          { type: "DISCLAIMER", textVersion: v },
          { type: "CROSS_BORDER", textVersion: v },
        ],
        v,
      ),
    ).toEqual(["KVKK"]);
  });

  it("hiç onay yoksa ikisi de eksik", () => {
    expect(missingConsents([], v)).toEqual(["KVKK", "DISCLAIMER", "CROSS_BORDER"]);
  });
});
