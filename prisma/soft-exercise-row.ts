import { youtubeThumbnailUrl } from "../src/domain/training/exercise-media";
import { SOFT_CATEGORY, type SoftExercise } from "../src/domain/training/soft-exercises";

/** Hafif ev hareketinin veritabanı kaydı; tekrar çalışınca aynı satırı günceller */
export function softExerciseUpsert(ex: SoftExercise) {
  const data = {
    nameEn: ex.nameEn,
    nameTr: ex.nameTr,
    category: SOFT_CATEGORY,
    level: "beginner",
    equipment: "body only",
    primaryMuscles: [...ex.primary],
    secondaryMuscles: [...(ex.secondary ?? [])],
    instructionsEn: [...ex.steps],
    images: [youtubeThumbnailUrl(ex.videoId)],
    youtubeVideoId: ex.videoId,
    youtubeSearchedAt: new Date(),
  };
  return { where: { externalId: ex.id }, create: { externalId: ex.id, ...data }, update: data };
}
