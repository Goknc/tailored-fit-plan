import { searchTokens } from "../nutrition/meal-log";

/** Katalog İngilizce; sık aranan Türkçe adlar İngilizce karşılıklarıyla da aranır */
const TURKISH_TERMS: Record<string, readonly string[]> = {
  sinav: ["pushup", "push-up"],
  mekik: ["sit-up", "crunch"],
  barfiks: ["pullup", "pull-up", "chin-up"],
  comelme: ["squat"],
  squat: ["squat"],
  hamle: ["lunge"],
  kurek: ["row"],
  gogus: ["chest", "bench"],
  sirt: ["back", "row"],
  omuz: ["shoulder"],
  bacak: ["leg"],
  karin: ["ab", "crunch"],
  kol: ["curl", "triceps"],
  deadlift: ["deadlift"],
};

/** Her arama kelimesi için aranacak karşılıklar; hareket adı her gruptan birini içermeli */
export function exerciseSearchVariants(query: string): string[][] {
  return searchTokens(query).map((token) => [
    token,
    ...(TURKISH_TERMS[token] ?? []).filter((term) => term !== token),
  ]);
}
