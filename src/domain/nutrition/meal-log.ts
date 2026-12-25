import { z } from "zod";
import { addDays, isValidDate } from "../date";
import { SERVING_STEP } from "./foods";

export const MEALS = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;

/** Geriye dönük en fazla bu kadar gün kaydedilebilir */
export const MAX_DAYS_BACK = 365;
export const MAX_SERVINGS = 20;
export const MAX_GRAMS = 3000;

const FOLD = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" } as const;

/** Arama için sadeleştirir: "Çiğ Köfte" → "cig kofte", "İSKENDER" → "iskender" */
export function foldForSearch(text: string): string {
  return text
    .toLocaleLowerCase("tr")
    .replace(/[çğıöşüâîû]/g, (ch) => FOLD[ch as keyof typeof FOLD])
    .replace(/\s+/g, " ")
    .trim();
}

/** Arama metnini kelimelere böler; besin adı her kelimeyi içermeli */
export function searchTokens(query: string): string[] {
  return foldForSearch(query).split(" ").filter(Boolean).slice(0, 5);
}

/** Sonuç sırası: adı aramayla başlayanlar önce, sonra kısa adlar */
export function rankSearchResults<T extends { searchName: string }>(foods: T[], query: string): T[] {
  const q = foldForSearch(query);
  const score = (f: T) => (f.searchName.startsWith(q) ? 0 : f.searchName.includes(` ${q}`) ? 1 : 2);
  return [...foods].sort(
    (a, b) => score(a) - score(b) || a.searchName.length - b.searchName.length,
  );
}

/** Miktar: porsiyon (0.5'lik adımlar) veya gram */
export const amountSchema = z.union([
  z.object({
    servings: z
      .number()
      .min(SERVING_STEP)
      .max(MAX_SERVINGS)
      .refine((v) => Number.isInteger(v / SERVING_STEP), "0,5'lik adımlarla gir"),
  }),
  z.object({ grams: z.number().int().min(1).max(MAX_GRAMS) }),
]);
export type Amount = z.infer<typeof amountSchema>;

/** Kayıt bugünden ileri ve bir yıldan eski olamaz */
export function isLoggableDate(date: string, today: string): boolean {
  return isValidDate(date) && date <= today && date >= addDays(today, -MAX_DAYS_BACK);
}

export const mealEntryInputSchema = z.object({
  date: z.string().refine(isValidDate),
  meal: z.enum(MEALS),
  foodId: z.string().min(1),
  amount: amountSchema,
});

/** "Dünkü öğünü kopyala": hedef gün ve öğün; kaynak her zaman bir önceki gündür */
export const copyMealInputSchema = mealEntryInputSchema.pick({ date: true, meal: true });

/** Kopyalanacak kayıtlar: hedef öğünde zaten olan besinler atlanır, tekrar basınca çift kayıt oluşmaz */
export function entriesToCopy<T extends { foodId: string }>(previous: readonly T[], existing: readonly { foodId: string }[]): T[] {
  const taken = new Set(existing.map((e) => e.foodId));
  return previous.filter((e) => !taken.has(e.foodId));
}

/** Gram girişini porsiyona çevirir; DB'de servings her zaman dolu, grams sadece gösterim için */
export function toStoredAmount(amount: Amount, servingGrams: number) {
  return "servings" in amount
    ? { servings: amount.servings, grams: null }
    : { servings: amount.grams / servingGrams, grams: amount.grams };
}

type Macros = { kcal: number; proteinG: number; carbG: number; fatG: number };

export function sumMacros(items: readonly Macros[]): Macros {
  const total = items.reduce(
    (acc, m) => ({
      kcal: acc.kcal + m.kcal,
      proteinG: acc.proteinG + m.proteinG,
      carbG: acc.carbG + m.carbG,
      fatG: acc.fatG + m.fatG,
    }),
    { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 },
  );
  const round1 = (n: number) => Math.round(n * 10) / 10;
  return {
    kcal: Math.round(total.kcal),
    proteinG: round1(total.proteinG),
    carbG: round1(total.carbG),
    fatG: round1(total.fatG),
  };
}
