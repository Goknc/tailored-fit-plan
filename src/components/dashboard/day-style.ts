/**
 * Antrenman günü kartlarının başlık zemini. Günler renkle ayrılmaz; fotoğrafın üstünde ya da
 * düz zeminde tek renk, yarı saydam koyu bir katman kullanılır (gün adı yazıyla belirtilir).
 */
const DAY_SURFACE = "from-black/80 via-black/50 to-black/20";

/** Gün anahtarı ileride gün türüne göre zemin seçmek için alınır; şimdilik hepsi aynı */
export function dayGradient(key?: string): string {
  void key;
  return DAY_SURFACE;
}
