import { describe, expect, it } from "vitest";
import { addDays, isValidDate, todayIn } from "../../src/domain/date";
import {
  amountSchema,
  entriesToCopy,
  foldForSearch,
  isLoggableDate,
  rankSearchResults,
  searchTokens,
  sumMacros,
  toStoredAmount,
} from "../../src/domain/nutrition/meal-log";

describe("foldForSearch", () => {
  it.each([
    ["Çiğ köfte", "cig kofte"],
    ["İSKENDER", "iskender"],
    ["IŞIK", "isik"], // Türkçe büyük I → ı → i
    ["  Kuru   fasulye ", "kuru fasulye"],
    ["Şakşuka", "saksuka"],
  ])("%s → %s", (input, expected) => {
    expect(foldForSearch(input)).toBe(expected);
  });
});

describe("searchTokens / rankSearchResults", () => {
  it("aramayı sadeleştirilmiş kelimelere böler", () => {
    expect(searchTokens("Etli  Nohut")).toEqual(["etli", "nohut"]);
  });

  it("adı aramayla başlayanları öne alır", () => {
    const foods = [
      { searchName: "etli kuru fasulye" },
      { searchName: "zeytinyagli taze fasulye" },
      { searchName: "kuru fasulye" },
    ];
    expect(rankSearchResults(foods, "kuru fasulye").map((f) => f.searchName)).toEqual([
      "kuru fasulye",
      "etli kuru fasulye",
      "zeytinyagli taze fasulye",
    ]);
  });
});

describe("amountSchema", () => {
  // Sınır değerler: en az 0.5, 0.5'lik adım, en fazla 20 porsiyon
  it.each([
    [{ servings: 0.5 }, true],
    [{ servings: 1.5 }, true],
    [{ servings: 20 }, true],
    [{ servings: 0 }, false],
    [{ servings: 1.3 }, false],
    [{ servings: 20.5 }, false],
    [{ grams: 1 }, true],
    [{ grams: 3000 }, true],
    [{ grams: 0 }, false],
    [{ grams: 12.5 }, false],
    [{ grams: 3001 }, false],
  ])("%j → %s", (amount, valid) => {
    expect(amountSchema.safeParse(amount).success).toBe(valid);
  });
});

describe("toStoredAmount", () => {
  it("gramı porsiyona çevirir ve girilen gramı saklar", () => {
    expect(toStoredAmount({ grams: 125 }, 250)).toEqual({ servings: 0.5, grams: 125 });
  });

  it("porsiyon girişinde gram boş kalır", () => {
    expect(toStoredAmount({ servings: 2 }, 250)).toEqual({ servings: 2, grams: null });
  });
});

describe("tarih", () => {
  it("bugünü Türkiye saatine göre verir (UTC 22:30 = ertesi gün 01:30)", () => {
    expect(todayIn("Europe/Istanbul", new Date("2026-10-29T22:30:00Z"))).toBe("2026-10-30");
    expect(todayIn("Europe/Istanbul", new Date("2026-10-29T20:59:00Z"))).toBe("2026-10-29");
  });

  it("ay ve yıl geçişlerinde gün ekler", () => {
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
  });

  it("geçersiz takvim günlerini reddeder", () => {
    expect(isValidDate("2026-02-30")).toBe(false);
    expect(isValidDate("2026-2-3")).toBe(false);
    expect(isValidDate("2028-02-29")).toBe(true);
  });

  it.each([
    ["2026-10-29", true], // bugün
    ["2026-10-30", false], // yarın
    ["2025-10-29", true], // tam 365 gün önce
    ["2025-10-28", false], // 366 gün önce
  ])("bugün 2026-10-29 iken %s kaydedilebilir mi → %s", (date, expected) => {
    expect(isLoggableDate(date, "2026-10-29")).toBe(expected);
  });
});

describe("sumMacros", () => {
  it("toplar ve yuvarlar", () => {
    expect(
      sumMacros([
        { kcal: 100.4, proteinG: 1.15, carbG: 2, fatG: 3 },
        { kcal: 50.3, proteinG: 2.1, carbG: 0.05, fatG: 0 },
      ]),
    ).toEqual({ kcal: 151, proteinG: 3.3, carbG: 2.1, fatG: 3 });
  });

  it("boş günde sıfır döner", () => {
    expect(sumMacros([])).toEqual({ kcal: 0, proteinG: 0, carbG: 0, fatG: 0 });
  });
});

describe("entriesToCopy", () => {
  const yesterday = [
    { foodId: "yumurta", servings: 2 },
    { foodId: "peynir", servings: 1 },
    { foodId: "yumurta", servings: 1 },
  ];

  it("boş öğüne hepsini, sırasıyla ve tekrarlarıyla kopyalar", () => {
    expect(entriesToCopy(yesterday, [])).toEqual(yesterday);
  });

  it("öğünde zaten olan besinleri atlar", () => {
    expect(entriesToCopy(yesterday, [{ foodId: "yumurta" }])).toEqual([{ foodId: "peynir", servings: 1 }]);
    expect(entriesToCopy(yesterday, yesterday)).toEqual([]);
  });
});
