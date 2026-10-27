import { describe, expect, it } from "vitest";
import { isEquipmentAvailable } from "../../src/domain/training/equipment";

describe("isEquipmentAvailable", () => {
  // Karar tablosu: ekipman × ortam
  it.each([
    ["barbell", "GYM", true],
    ["barbell", "HOME", false],
    ["barbell", "BODYWEIGHT", false],
    ["dumbbell", "GYM", true],
    ["dumbbell", "HOME", true],
    ["dumbbell", "BODYWEIGHT", false],
    ["body only", "GYM", true],
    ["body only", "HOME", true],
    ["body only", "BODYWEIGHT", true],
    ["machine", "HOME", false],
    ["cable", "HOME", false],
  ] as const)("%s, %s ortamında → %s", (equipment, env, expected) => {
    expect(isEquipmentAvailable(equipment, env)).toBe(expected);
  });

  it("ekipmanı belirtilmemiş hareket her ortamda yapılabilir", () => {
    expect(isEquipmentAvailable(null, "BODYWEIGHT")).toBe(true);
    expect(isEquipmentAvailable(null, "HOME")).toBe(true);
  });

  it("listede olmayan bir ekipman evde yok sayılır", () => {
    expect(isEquipmentAvailable("bilinmeyen alet", "HOME")).toBe(false);
  });
});