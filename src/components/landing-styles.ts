/**
 * Ana sayfa zemin desenleri. Izgara ekrana sabit (fixed), böylece bölümler arasında noktalar hizalı kalır.
 * globals.css yerine burada: Tailwind bu sınıfları bileşen taramasıyla üretir, dev sunucusu yeniden başlatmadan güncellenir.
 */

/** Yeşil zemin: siyah noktalar */
export const dotsOnGreen =
  "[background-image:radial-gradient(rgb(0_0_0/0.18)_1px,transparent_1px)] [background-size:22px_22px] [background-attachment:fixed]";
