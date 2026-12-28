/**
 * Bütün arayüzün tasarımı tek yerden seçilir. Diğerleri silinmedi; dönmek için aşağıdaki adı değiştirmek yeterli:
 * - "renaissance": Michelangelo, Raffaello, Arcimboldo ve Vesalius'un eserlerinden kurulu sahneler (src/app/renaissance.css, src/components/renaissance)
 * - "chrome": katlanmış, ayna gibi krom metal, üstünden akan Matrix kodu (src/app/chrome.css; gerisi redpill ile ortak)
 * - "redpill": katlanmış kızıl metal, üstünden akan Matrix kodu (src/app/redpill.css, src/components/redpill)
 * - "superhot": beyaz dünya, siyah eşyalar, kırmızı kristal hedefler (src/app/superhot.css, src/components/superhot)
 * - "matrix": siyah zemin, fosfor yeşili, akan kod (src/app/matrix.css, src/components/matrix)
 * - "cobalt": açık zemin, kobalt mavisi (globals.css içindeki .theme-cobalt)
 * Pasif olanın stili globals.css'te kapalı durur: seçerken oradaki @import satırını da açmak gerekir.
 */
export const DESIGN = "cobalt" as "renaissance" | "chrome" | "redpill" | "superhot" | "matrix" | "cobalt";

export const isRenaissance = DESIGN === "renaissance";
export const isChrome = DESIGN === "chrome";
/** Katlanmış metal tasarımı: kızıl ya da krom */
export const isRedpill = DESIGN === "redpill" || isChrome;
export const isMatrix = DESIGN === "matrix";
export const isSuperhot = DESIGN === "superhot";

/** Uygulama sayfalarının dış kutusuna verilen tema sınıfları */
export const APP_THEME = `app-theme theme-landing ${{ renaissance: "theme-renaissance", chrome: "theme-redpill theme-chrome dark", redpill: "theme-redpill dark", superhot: "theme-superhot", matrix: "theme-matrix dark", cobalt: "theme-cobalt" }[DESIGN]}`;

/** Mobil tarayıcının adres çubuğu rengi */
export const THEME_COLOR = { renaissance: "#ddd3bf", chrome: "#2b2f33", redpill: "#b02c11", superhot: "#e2e5e7", matrix: "#020603", cobalt: "#0037b0" }[DESIGN];

/**
 * Kobalt açıkken pasif tasarım parçalarının yerine geçer. next.config.ts seçili tasarımı APP_DESIGN olarak derlemeye yazar,
 * böylece paketleyici pasif dosyaları hiç almaz (yoksa kullanılmasalar bile her sayfada inerler).
 */
export const passive = (): Promise<never> => Promise.reject(new Error("Bu tasarım seçili değil"));
