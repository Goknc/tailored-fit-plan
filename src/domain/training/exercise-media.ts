/** free-exercise-db görselleri (public domain) bu adresten servis edilir */
export const EXERCISE_IMAGE_BASE =
  "https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/";

/** Göreli yol free-exercise-db görselidir; tam adres (ör. YouTube küçük resmi) olduğu gibi kullanılır */
export function exerciseImageUrl(path: string): string {
  return /^https?:\/\//.test(path) ? path : EXERCISE_IMAGE_BASE + path;
}

/** Görseli olmayan hareketler için videonun küçük resmi (16:9, siyah bant yok) */
export function youtubeThumbnailUrl(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
}

/** YouTube araması için sorgu: İngilizce isim + form anlatımı videoları öne çıkar */
export function videoSearchQuery(nameEn: string): string {
  return `${nameEn} exercise proper form`;
}

/** Video bulunamazsa kullanıcıya gösterilen YouTube arama linki */
export function youtubeSearchUrl(nameEn: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(videoSearchQuery(nameEn))}`;
}

/** Gizlilik dostu gömme adresi: izlenmeden çerez bırakmaz */
export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;
}

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * YouTube Data API search cevabından ilk videonun kimliğini çıkarır.
 * Beklenmeyen biçimde veya geçersiz kimlikte null döner.
 */
export function parseSearchResponse(body: unknown): string | null {
  const items = (body as { items?: { id?: { videoId?: unknown } }[] } | null)?.items;
  const id = items?.[0]?.id?.videoId;
  return typeof id === "string" && VIDEO_ID_RE.test(id) ? id : null;
}

/** Elle girilen video kimliğinin biçimini doğrular (seed'deki override dosyası için) */
export function isValidVideoId(id: string): boolean {
  return VIDEO_ID_RE.test(id);
}

type VideoCandidate = {
  nameEn: string;
  level: string;
  mechanic: string | null;
  /** Herhangi bir kullanıcının programında yer alıyor mu */
  inProgram: boolean;
};

const LEVEL_ORDER: Record<string, number> = { beginner: 0, intermediate: 1, expert: 2 };

/**
 * Toplu video çekiminde sıra: günlük kota ~95 arama, en çok işe yarayanlar önce.
 * Programda olanlar → kolay seviye → compound → isim.
 */
export function videoFetchOrder<T extends VideoCandidate>(exercises: T[]): T[] {
  return [...exercises].sort(
    (a, b) =>
      Number(b.inProgram) - Number(a.inProgram) ||
      (LEVEL_ORDER[a.level] ?? 3) - (LEVEL_ORDER[b.level] ?? 3) ||
      Number(b.mechanic === "compound") - Number(a.mechanic === "compound") ||
      a.nameEn.localeCompare(b.nameEn),
  );
}
