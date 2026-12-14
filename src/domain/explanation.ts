/** Bazı modeller paragraf ayracını çift kaçışla ("\\n") yazar; ekranda düz "\\n" görünmesin */
export function normalizeExplanation(text: string): string {
  return text.replace(/(\\r)?\\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
