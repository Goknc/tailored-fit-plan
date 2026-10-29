import { describe, expect, it } from "vitest";
import {
  exerciseImageUrl,
  isValidVideoId,
  parseSearchResponse,
  youtubeEmbedUrl,
  videoFetchOrder,
  youtubeSearchUrl,
} from "../../src/domain/training/exercise-media";

describe("parseSearchResponse", () => {
  it("ilk videonun kimliğini döner", () => {
    const body = { items: [{ id: { videoId: "dQw4w9WgXcQ" } }, { id: { videoId: "aaaaaaaaaaa" } }] };
    expect(parseSearchResponse(body)).toBe("dQw4w9WgXcQ");
  });

  it("sonuç yoksa null döner", () => {
    expect(parseSearchResponse({ items: [] })).toBeNull();
  });

  it.each([null, {}, { items: [{}] }, { items: [{ id: { videoId: 42 } }] }])(
    "beklenmeyen biçimde null döner: %j",
    (body) => {
      expect(parseSearchResponse(body)).toBeNull();
    },
  );

  it("geçersiz kimliği kabul etmez (gömme adresine enjeksiyon olmasın)", () => {
    expect(parseSearchResponse({ items: [{ id: { videoId: "../../evil" } }] })).toBeNull();
  });
});

describe("isValidVideoId", () => {
  it.each([
    ["dQw4w9WgXcQ", true],
    ["abc_DEF-123", true],
    ["kısa", false],
    ["dQw4w9WgXcQx", false], // 12 karakter
    ["https://youtu.be/dQw4w9WgXcQ", false], // link değil kimlik bekleniyor
  ])("%s → %s", (id, expected) => {
    expect(isValidVideoId(id)).toBe(expected);
  });
});

describe("adresler", () => {
  it("arama linki sorguyu kodlar", () => {
    expect(youtubeSearchUrl("Barbell Squat")).toBe(
      "https://www.youtube.com/results?search_query=Barbell%20Squat%20exercise%20proper%20form",
    );
  });

  it("gömme adresi çerezsiz alan adını kullanır", () => {
    expect(youtubeEmbedUrl("dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ");
  });

  it("görsel adresi free-exercise-db yolunu ekler", () => {
    expect(exerciseImageUrl("Barbell_Squat/0.jpg")).toMatch(/\/exercises\/Barbell_Squat\/0\.jpg$/);
  });
});

describe("videoFetchOrder", () => {
  const c = (nameEn: string, level: string, mechanic: string | null, inProgram = false) => ({
    nameEn,
    level,
    mechanic,
    inProgram,
  });

  it("programda olan → kolay seviye → compound → isim sırasıyla dizer", () => {
    const sorted = videoFetchOrder([
      c("Z expert", "expert", "compound"),
      c("B beginner isolation", "beginner", "isolation"),
      c("C beginner compound", "beginner", "compound"),
      c("A intermediate", "intermediate", "compound"),
      c("Y in program", "expert", "isolation", true),
    ]);
    expect(sorted.map((e) => e.nameEn)).toEqual([
      "Y in program",
      "C beginner compound",
      "B beginner isolation",
      "A intermediate",
      "Z expert",
    ]);
  });
});
