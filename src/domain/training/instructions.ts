import { SOFT_CATEGORY, softExercise } from "./soft-exercises";
import instructionsTr from "./instructions-tr.json";

const TURKISH: Readonly<Record<string, readonly string[]>> = instructionsTr;

/**
 * Hareketin gösterilecek anlatımı. Türkçe metin externalId ile bu klasördeki dosyadan gelir;
 * yoksa veritabanındaki İngilizce metne düşer. İngilizce metin, ileride eklenecek İngilizce
 * arayüz için olduğu gibi durur. Hafif ev hareketlerinin Türkçe metni soft-exercises.ts'ten gelir.
 * Dosya büyük olduğu için yalnızca sunucuda çalışan koddan çağrılmalı.
 */
export function exerciseInstructions(exercise: { externalId: string; category: string; instructionsEn: string[] }): {
  instructions: string[];
  instructionsInEnglish: boolean;
} {
  const turkish = Object.hasOwn(TURKISH, exercise.externalId) ? TURKISH[exercise.externalId] : undefined;
  if (turkish) return { instructions: [...turkish], instructionsInEnglish: false };
  if (exercise.category === SOFT_CATEGORY) {
    return { instructions: [...(softExercise(exercise.externalId)?.steps ?? exercise.instructionsEn)], instructionsInEnglish: false };
  }
  return { instructions: exercise.instructionsEn, instructionsInEnglish: true };
}
