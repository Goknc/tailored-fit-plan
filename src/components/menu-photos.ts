import menuImages from "./menu-images.json";

/**
 * Programım → örnek menü kartlarının sabit görselleri (Unsplash; elle seçildi).
 * Kurallar gereği Unsplash adresinden gösterilir; fotoğrafçı Hakkında sayfasında ve görselin altyazısında belirtilir.
 * Menü sırasına göre döner: 1. menü kahvaltı, 2. öğle, 3. akşam, 4. ara öğün görseli...
 */
export type MenuPhoto = { meal: string; title: string; url: string; page: string; artist: string; artistUrl: string };

export const MENU_PHOTOS = menuImages as MenuPhoto[];

export function menuPhoto(index: number): { src: string; credit: string } {
  const p = MENU_PHOTOS[(Math.max(1, index) - 1) % MENU_PHOTOS.length];
  return { src: `${p.url}&w=800&h=450&fit=crop&auto=format&q=75`, credit: `Fotoğraf: ${p.artist} / Unsplash` };
}
