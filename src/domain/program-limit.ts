/** Kullanıcı başına bu süre içinde en fazla bir program oluşturulabilir (AI kotasını korur) */
export const GENERATION_COOLDOWN_HOURS = 24;

/**
 * Son program oluşturulduktan sonra yenisinin oluşturulabileceği an; şimdi oluşturulabiliyorsa
 * null. Başarısız denemeler program kaydı oluşturmadığı için sayılmaz.
 */
export function nextGenerationAt(lastCreatedAt: Date | null, now: Date): Date | null {
  if (!lastCreatedAt) return null;
  const next = new Date(lastCreatedAt.getTime() + GENERATION_COOLDOWN_HOURS * 3_600_000);
  return next > now ? next : null;
}
