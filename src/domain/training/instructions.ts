import { SOFT_CATEGORY } from "./soft-exercises";
import instructionsTr from "./instructions-tr.json";

const TURKISH: Readonly<Record<string, readonly string[]>> = instructionsTr;

/**
 * Hareketin gösterilecek anlatımı. Türkçe metin externalId ile bu klasördeki dosyadan gelir;
 * yoksa veritabanındaki İngilizce metne düşer. İngilizce metin, ileride eklenecek İngilizce
 * arayüz için olduğu gibi durur. Hafif ev hareketlerinin veritabanı metni zaten Türkçedir.
 * Dosya büyük olduğu için yalnızca sunucuda çalışan koddan çağrılmalı.
 */
export function exerciseInstructions(exercise: { externalId: string; category: string; instructionsEn: string[] }): {
  instructions: string[];
  instructionsInEnglish: boolean;
} {
  const turkish = Object.hasOwn(TURKISH, exercise.externalId) ? TURKISH[exercise.externalId] : undefined;
  if (turkish) return { instructions: [...turkish], instructionsInEnglish: false };
  return { instructions: exercise.instructionsEn, instructionsInEnglish: exercise.category !== SOFT_CATEGORY };
}
