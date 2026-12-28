/**
 * Uykudan uyanan sunucu veritabanına bağlanmaya hemen başlar, ilk isteğin sorgusunu beklemez.
 * Bilerek beklenmiyor: register bitmeden sunucu istek almaz.
 */
export function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  void import("@/lib/prisma")
    .then(({ prisma }) => prisma.user.findFirst({ select: { id: true } }))
    // Bağlantı kurulamazsa ilk gerçek sorgu yeniden dener ve hatayı kendisi bildirir
    .catch(() => {});
}
