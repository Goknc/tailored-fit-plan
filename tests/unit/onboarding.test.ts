import { describe, expect, it } from "vitest";
import { ageOn, parseExcludedFoods } from "../../src/domain/profile/onboarding-schema";

describe("ageOn", () => {
  const today = new Date(2026, 9, 27); // 27 Ekim 2026 (aylar 0'dan başlar)

  // Sınır değer analizi: 18. doğum gününün bir gün öncesi, kendisi, bir gün sonrası
  it.each([
    ["2008-10-28", 17], // doğum günü yarın
    ["2008-10-27", 18], // doğum günü bugün
    ["2008-10-26", 18], // doğum günü dündü
    ["2008-11-01", 17], // doğum ayı henüz gelmedi
    ["2008-01-15", 18], // doğum ayı geçti
  ])("%s doğumlu → %d yaş", (birthDate, expected) => {
    expect(ageOn(birthDate, today)).toBe(expected);
  });
});

describe("parseExcludedFoods", () => {
  it("virgülle ayırır, boşlukları temizler, küçük harfe çevirir", () => {
    expect(parseExcludedFoods("Mantar, bamya ,Ciğer")).toEqual(["mantar", "bamya", "ciğer"]);
  });

  it("Türkçe büyük İ ve I harflerini doğru küçültür", () => {
    expect(parseExcludedFoods("IŞKEMBE, İSPANAK")).toEqual(["ışkembe", "ispanak"]);
  });

  it("tekrarları ve boş öğeleri atar", () => {
    expect(parseExcludedFoods("mantar,, Mantar , ")).toEqual(["mantar"]);
  });

  it("boş metin boş liste döner", () => {
    expect(parseExcludedFoods("")).toEqual([]);
  });

  it("en fazla 30 öğe tutar", () => {
    const many = Array.from({ length: 40 }, (_, i) => `besin${i}`).join(",");
    expect(parseExcludedFoods(many)).toHaveLength(30);
  });
});