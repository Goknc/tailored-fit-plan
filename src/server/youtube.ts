import { parseSearchResponse, videoSearchQuery } from "@/domain/training/exercise-media";

/** Günlük kota doldu veya anahtar geçersiz; arama sonra tekrar denenebilir */
export class YoutubeUnavailableError extends Error {}

export function isYoutubeConfigured(): boolean {
  return Boolean(process.env.YOUTUBE_API_KEY);
}

/**
 * Hareket için YouTube'da gömülebilir, kısa bir form videosu arar.
 * Her çağrı 100 kota birimi harcar; sonuç çağıran tarafta saklanmalı.
 * Sonuç yoksa null döner.
 */
export async function searchExerciseVideo(nameEn: string): Promise<string | null> {
  const params = new URLSearchParams({
    part: "id",
    type: "video",
    maxResults: "1",
    q: videoSearchQuery(nameEn),
    videoEmbeddable: "true",
    videoDuration: "short",
    safeSearch: "strict",
    relevanceLanguage: "en",
    key: process.env.YOUTUBE_API_KEY!,
  });
  // Route handler'larda fetch varsayılan olarak önbelleğe alınmaz; betikten de çağrılır
  const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
  if (!res.ok) {
    // 403 quotaExceeded / keyInvalid, 429, 5xx: kalıcı değil, aranmadı sayılır
    throw new YoutubeUnavailableError(`YouTube araması başarısız: ${res.status}`);
  }
  return parseSearchResponse(await res.json());
}
