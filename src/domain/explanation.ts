/**
 * Kayıtlı program açıklamasını ekrana hazırlar.
 * - Bazı modeller paragraf ayracını çift kaçışla ("\\n") yazar, ekranda düz "\\n" görünmesin.
 * - Arayüzde noktalı virgül kullanılmaz: eski programlarda ve yapay zeka metinlerinde kalanlar iki cümleye bölünür.
 */
export function normalizeExplanation(text: string): string {
  return text
    .replace(/(\\r)?\\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/;\s+(\S)/g, (_, first: string) => `. ${first.toLocaleUpperCase("tr")}`)
    .trim();
}
