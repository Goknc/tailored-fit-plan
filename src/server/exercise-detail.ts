import { prisma } from "@/lib/prisma";
import { exerciseImageUrl, youtubeSearchUrl } from "@/domain/training/exercise-media";
import { SOFT_CATEGORY } from "@/domain/training/soft-exercises";
import { isYoutubeConfigured, searchExerciseVideo, YoutubeUnavailableError } from "./youtube";

/**
 * Hareketin video kimliğini döner. Kimlik yoksa ve daha önce aranmadıysa
 * YouTube'da bir kez arar ve sonucu kaydeder; böylece her hareket için
 * kota en fazla bir kez harcanır ve sonraki herkese aynı video gelir.
 * Elle girilen kimlik (seed override) her zaman olduğu gibi kullanılır.
 */
async function resolveVideoId(exercise: {
  id: string;
  nameEn: string;
  youtubeVideoId: string | null;
  youtubeSearchedAt: Date | null;
}): Promise<string | null> {
  if (exercise.youtubeVideoId) return exercise.youtubeVideoId;
  if (exercise.youtubeSearchedAt || !isYoutubeConfigured()) return null;

  try {
    const videoId = await searchExerciseVideo(exercise.nameEn);
    await prisma.exercise.update({
      where: { id: exercise.id },
      data: { youtubeVideoId: videoId, youtubeSearchedAt: new Date() },
    });
    return videoId;
  } catch (error) {
    if (error instanceof YoutubeUnavailableError) {
      console.warn(error.message);
      return null;
    }
    throw error;
  }
}

/** searchVideo kapalıysa yalnızca kayıtlı video döner, YouTube kotası harcanmaz */
export async function getExerciseDetail(exerciseId: string, { searchVideo = true } = {}) {
  const exercise = await prisma.exercise.findUnique({ where: { id: exerciseId } });
  if (!exercise) return null;

  return {
    name: exercise.nameTr ?? exercise.nameEn,
    videoId: searchVideo ? await resolveVideoId(exercise) : exercise.youtubeVideoId,
    searchUrl: youtubeSearchUrl(exercise.nameEn),
    images: exercise.images.map(exerciseImageUrl),
    instructions: exercise.instructionsEn,
    instructionsInEnglish: exercise.category !== SOFT_CATEGORY,
    equipment: exercise.equipment,
    primaryMuscles: exercise.primaryMuscles,
    secondaryMuscles: exercise.secondaryMuscles,
  };
}

export type ExerciseDetail = NonNullable<Awaited<ReturnType<typeof getExerciseDetail>>>;
