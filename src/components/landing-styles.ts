/**
 * Ana sayfa zemin desenleri. Izgara ekrana sabit (fixed), böylece bölümler arasında noktalar hizalı kalır.
 * globals.css yerine burada: Tailwind bu sınıfları bileşen taramasıyla üretir, dev sunucusu yeniden başlatmadan güncellenir.
 */

/** Kobalt zemin: beyaz noktalar */
export const dotsOnBlue =
  "[background-image:radial-gradient(rgb(255_255_255/0.16)_1px,transparent_1px)] [background-size:22px_22px] [background-attachment:fixed]";
