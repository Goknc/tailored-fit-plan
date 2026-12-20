import { AiRateLimitError, type AiProvider, type ChatMessage, type JsonOptions } from "./provider";

/**
 * Sağlayıcıları sırayla dener: biri kota (429) ya da servis hatası verirse sıradakine geçer.
 * `name`/`model`, en son cevap veren sağlayıcıyı gösterir. Hepsi kotadaysa AiRateLimitError atar.
 */
export function withFallback(providers: readonly AiProvider[]): AiProvider {
  if (providers.length === 0) throw new Error("Hiçbir AI sağlayıcısının anahtarı tanımlı değil");
  let used = providers[0];

  return {
    get name() {
      return used.name;
    },
    get model() {
      return used.model;
    },
    async completeJson(messages: ChatMessage[], options?: JsonOptions) {
      let rateLimited = false;
      let lastError: unknown = null;
      for (const provider of providers) {
        try {
          const content = await provider.completeJson(messages, options);
          used = provider;
          return content;
        } catch (error) {
          if (error instanceof AiRateLimitError) rateLimited = true;
          console.warn(`${provider.name} cevap vermedi, sıradakine geçiliyor:`, (error as Error).message);
          lastError = error;
        }
      }
      throw rateLimited ? new AiRateLimitError("Tüm AI sağlayıcılarının kotası dolu") : lastError;
    },
  };
}
