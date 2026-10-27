import { describe, expect, it } from "vitest";
import { selectCandidates, type CatalogExercise } from "../../src/domain/training/candidates";

const ex = (
  id: string,
  muscles: string[],
  equipment: string | null,
  level = "beginner",
  mechanic: string | null = "compound",
): CatalogExercise => ({ id, nameEn: id, level, mechanic, equipment, primaryMuscles: muscles });

const catalog = [
  ex("bench", ["chest"], "barbell"),
  ex("pushup", ["chest"], "body only"),
  ex("db-press", ["chest"], "dumbbell"),
  ex("fly", ["chest"], "dumbbell", "beginner", "isolation"),
  ex("expert-chest", ["chest"], "body only", "expert"),
  ex("squat", ["quadriceps"], "barbell"),
];

const chestDay = { key: "push", focus: ["chest"] };

describe("selectCandidates", () => {
  it("evde barbell hareketlerini çıkarır", () => {
    const ids = selectCandidates(catalog, chestDay, "HOME", "BEGINNER").map((e) => e.id);
    expect(ids).not.toContain("bench");
    expect(ids).toContain("db-press");
  });

  it("ekipmansızda sadece vücut ağırlığı hareketleri kalır", () => {
    const ids = selectCandidates(catalog, chestDay, "BODYWEIGHT", "ADVANCED").map((e) => e.id);
    expect(ids.sort()).toEqual(["expert-chest", "pushup"]);
  });

  it("yeni başlayana expert hareket önermez", () => {
    const ids = selectCandidates(catalog, chestDay, "GYM", "BEGINNER").map((e) => e.id);
    expect(ids).not.toContain("expert-chest");
  });

  it("compound hareketleri isolation'dan önce sıralar", () => {
    const result = selectCandidates(catalog, chestDay, "HOME", "BEGINNER");
    expect(result.at(-1)?.id).toBe("fly");
  });

  it("günün hedefinde olmayan kası seçmez", () => {
    const ids = selectCandidates(catalog, chestDay, "GYM", "ADVANCED").map((e) => e.id);
    expect(ids).not.toContain("squat");
  });

  it("kullanıcının hariç tuttuğu hareketi seçmez", () => {
    const ids = selectCandidates(catalog, chestDay, "GYM", "BEGINNER", new Set(["bench"])).map(
      (e) => e.id,
    );
    expect(ids).not.toContain("bench");
  });

  it("seviyeye uygun aday azsa o kas için seviye filtresini gevşetir", () => {
    const onlyExpert = [ex("hard-1", ["lats"], "body only", "expert")];
    const result = selectCandidates(onlyExpert, { key: "pull", focus: ["lats"] }, "GYM", "BEGINNER");
    expect(result).toHaveLength(1);
  });
});