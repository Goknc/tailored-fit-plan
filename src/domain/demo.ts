/** Herkesin /demo adresinden girdiği örnek hesap; sunucu bu hesaptan gelen değişiklikleri reddeder */
export const DEMO_USER_ID = "demo-user";

/** Reddedilen isteklerin yanıt başlığı; arayüz bununla "demo hesabı" bildirimini gösterir */
export const DEMO_BLOCKED_HEADER = "x-demo-read-only";

export function isDemoUser(userId: string): boolean {
  return userId === DEMO_USER_ID;
}

/**
 * Demo oturumunda açık olan giriş uçları: oturumu okuma, çıkış ve Google ile gerçek hesaba geçiş.
 * Diğerleri (ad değiştirme, hesap bağlama, diğer oturumları kapatma...) kapalı.
 */
const DEMO_AUTH_PATHS = ["/get-session", "/sign-out", "/sign-in/social", "/callback/google", "/error"];

export function isAuthPathOpenToDemo(pathname: string): boolean {
  return DEMO_AUTH_PATHS.some((path) => pathname === `/api/auth${path}`);
}
