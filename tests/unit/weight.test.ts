import { describe, expect, it } from "vitest";
import {
  actualCycleEnd,
  cycleWeights,
  isUnusualWeightChange,
  needsWeighIn,
  observedWeeklyChangeKg,
  suggestKcalAdjustment,
  weightInputSchema,
} from "../../src/domain/weight";

describe("weightInputSchema", () => {
  // Sınır değerler: 35–250 kg, 0.1 hassasiyet
  it.each([
    [34.9, false],
    [35, true],
    [72.3, true],
    [72.35, false],
    [250, true],
    [250.1, false],
    [Number.NaN, false],
  ])("%s kg → %s", (weightKg, valid) => {
    expect(weightInputSchema.safeParse({ weightKg }).success).toBe(valid);
  });
});

describe("needsWeighIn", () => {
  it.each([
    [null, true], // hiç tartı yok
    ["2026-10-26", true], // tam 7 gün önce
    ["2026-10-27", false], // 6 gün önce
    ["2026-11-02", false], // bugün
  ])("son tartı %s → %s", (last, expected) => {
    expect(needsWeighIn(last, "2026-11-02")).toBe(expected);
  });
});

describe("observedWeeklyChangeKg", () => {
  it("2'den az tartıyla hesaplanmaz", () => {
    expect(observedWeeklyChangeKg([])).toBeNull();
    expect(observedWeeklyChangeKg([{ date: "2026-10-01", weightKg: 80 }])).toBeNull();
  });

  it("tartılar 14 günden kısa bir süreye yayılmışsa hesaplanmaz", () => {
    const weights = [
      { date: "2026-10-01", weightKg: 80 },
      { date: "2026-10-14", weightKg: 79 },
    ];
    expect(observedWeeklyChangeKg(weights)).toBeNull();
  });

  it("tam 14 günde hesaplanır", () => {
    const weights = [
      { date: "2026-10-01", weightKg: 80 },
      { date: "2026-10-15", weightKg: 79 },
    ];
    expect(observedWeeklyChangeKg(weights)).toBe(-0.5);
  });

  it("dalgalı tartılarda doğrunun eğimini verir, sıralama önemsiz", () => {
    // Eğim: −12.6 / 245 kg/gün → −0.36 kg/hafta (ilk–son farkı −0.47 olurdu)
    const weights = [
      { date: "2026-10-22", weightKg: 78.6 },
      { date: "2026-10-01", weightKg: 80 },
      { date: "2026-10-15", weightKg: 79.6 },
      { date: "2026-10-08", weightKg: 79 },
    ];
    expect(observedWeeklyChangeKg(weights)).toBe(-0.36);
  });
});

describe("suggestKcalAdjustment", () => {
  const base = { targetKcal: 2300, currentAdjustment: 0, sex: "MALE" as const };

  it.each([
    [-0.4, -0.3], // fark 0.1
    [-0.5, -0.35], // fark tam tolerans (0.15)
    [0, 0.15], // koruma, tam tolerans
    [0.2, 0.05], // kazanç, tam tolerans
  ])("beklenen %s, gerçek %s → yolunda", (expected, observed) => {
    expect(
      suggestKcalAdjustment({ ...base, expectedWeeklyChangeKg: expected, observedWeeklyChangeKg: observed }),
    ).toEqual({ kind: "on_track" });
  });

  it.each([
    [-0.5, -0.345, -150], // fark 0.155 → 170.5 kcal → 150'ye yuvarlanır
    [-0.5, -0.34, -200], // fark 0.16 → 176 kcal → 200'e yuvarlanır
    [-0.5, -0.3, -200], // fark 0.2 → 220 kcal
    [-0.5, -0.2, -250], // beklenenden yavaş kayıp: azalt (330 → 250'ye kırpılır)
    [0.2, 0.6, -250], // beklenenden hızlı kazanç: azalt
    [-0.5, -0.9, 250], // beklenenden hızlı kayıp: artır
    [0, -0.3, 250], // korumada kilo kaybı: artır
  ])("beklenen %s, gerçek %s → %s kcal", (expected, observed, delta) => {
    expect(
      suggestKcalAdjustment({ ...base, expectedWeeklyChangeKg: expected, observedWeeklyChangeKg: observed }),
    ).toEqual({ kind: "adjust", deltaKcal: delta });
  });

  describe("alt sınır (erkek 1500)", () => {
    const slow = { expectedWeeklyChangeKg: -0.5, observedWeeklyChangeKg: -0.1 };

    it("hedef alt sınırın altına inmeyecek kadar azaltılır", () => {
      expect(suggestKcalAdjustment({ ...base, ...slow, targetKcal: 1600 })).toEqual({
        kind: "adjust",
        deltaKcal: -100,
      });
    });

    it("adıma oturmayan pay sınırı aşmamak için sıfıra doğru yuvarlanır", () => {
      // 1580 − 50 = 1530 ≥ 1500; −80 değil −50
      expect(suggestKcalAdjustment({ ...base, ...slow, targetKcal: 1580 })).toEqual({
        kind: "adjust",
        deltaKcal: -50,
      });
    });

    it.each([1500, 1520])("hedef %s ise azaltma önerilmez", (targetKcal) => {
      expect(suggestKcalAdjustment({ ...base, ...slow, targetKcal })).toEqual({ kind: "limited" });
    });

    it("kadında alt sınır 1200", () => {
      expect(
        suggestKcalAdjustment({ ...base, ...slow, sex: "FEMALE", targetKcal: 1300 }),
      ).toEqual({ kind: "adjust", deltaKcal: -100 });
    });

    it("artırma yönünde alt sınır engel olmaz", () => {
      expect(
        suggestKcalAdjustment({
          ...base,
          targetKcal: 1500,
          expectedWeeklyChangeKg: -0.3,
          observedWeeklyChangeKg: -0.8,
        }),
      ).toEqual({ kind: "adjust", deltaKcal: 250 });
    });
  });

  describe("toplam ayar sınırı (±500)", () => {
    const slow = { expectedWeeklyChangeKg: -0.5, observedWeeklyChangeKg: -0.1 };
    const fast = { expectedWeeklyChangeKg: -0.5, observedWeeklyChangeKg: -1 };

    it.each([
      [-400, slow, -100],
      [300, fast, 200],
    ])("mevcut %s → %o → %s kcal", (currentAdjustment, gap, delta) => {
      expect(suggestKcalAdjustment({ ...base, ...gap, currentAdjustment })).toEqual({
        kind: "adjust",
        deltaKcal: delta,
      });
    });

    it.each([
      [-500, slow],
      [500, fast],
    ])("mevcut %s sınırdaysa öneri yok", (currentAdjustment, gap) => {
      expect(suggestKcalAdjustment({ ...base, ...gap, currentAdjustment })).toEqual({
        kind: "limited",
      });
    });
  });
});

describe("cycleWeights", () => {
  const weights = [
    { date: "2026-09-20", weightKg: 81 },
    { date: "2026-09-28", weightKg: 80.5 },
    { date: "2026-10-01", weightKg: 80 },
    { date: "2026-10-15", weightKg: 79.4 },
    { date: "2026-10-28", weightKg: 79 },
    { date: "2026-10-29", weightKg: 78.8 },
  ];

  it("başlangıç günündeki tartı ve döngü içindekiler", () => {
    expect(cycleWeights(weights, "2026-10-01", "2026-10-28").map((w) => w.date)).toEqual([
      "2026-10-01",
      "2026-10-15",
      "2026-10-28",
    ]);
  });

  it("başlangıçta tartı yoksa önceki son tartı", () => {
    expect(cycleWeights(weights, "2026-09-30", "2026-10-14").map((w) => w.date)).toEqual([
      "2026-09-28",
      "2026-10-01",
    ]);
  });

  it("öncesinde tartı yoksa sadece döngü içindekiler", () => {
    expect(cycleWeights(weights, "2026-09-01", "2026-09-25").map((w) => w.date)).toEqual([
      "2026-09-20",
    ]);
  });
});

describe("isUnusualWeightChange", () => {
  const today = "2026-11-02";

  it("önceki tartı yoksa uyarı yok", () => {
    expect(isUnusualWeightChange(null, 50, today)).toBe(false);
  });

  it.each([
    // 3 gün: izin 2 + 1.5 · 3/7 ≈ 2.64 kg
    ["2026-10-30", 80, 50, true],
    ["2026-10-30", 80, 82.5, false],
    ["2026-10-30", 80, 82.7, true],
    ["2026-10-30", 80, 77.3, true],
    // aynı gün: sadece oynama payı (2 kg)
    ["2026-11-02", 80, 82, false],
    ["2026-11-02", 80, 82.1, true],
    // 4 hafta: izin 2 + 6 = 8 kg
    ["2026-10-05", 80, 73, false],
    ["2026-10-05", 80, 71.9, true],
  ])("%s tarihinde %s kg → bugün %s kg: %s", (date, previousKg, weightKg, expected) => {
    expect(isUnusualWeightChange({ date, weightKg: previousKg }, weightKg, today)).toBe(expected);
  });
});

describe("actualCycleEnd", () => {
  it.each([
    [null, "2026-11-25"], // yerine yenisi gelmedi
    ["2026-10-30", "2026-10-30"], // süresi dolmadan değiştirildi
    ["2026-11-25", "2026-11-25"], // tam bitiş günü
    ["2026-11-26", "2026-11-25"], // bittikten sonra yenisi
  ])("sonraki başlangıç %s → %s", (next, expected) => {
    expect(actualCycleEnd("2026-11-25", next)).toBe(expected);
  });
});
