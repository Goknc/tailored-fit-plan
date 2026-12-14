import { AiRateLimitError, AiResponseError, type AiProvider, type ChatMessage } from "./provider";

/** Dakikalık token kotası dolunca sağlayıcının söylediği kadar beklenir; varsayılan toplam üst sınır */
const DEFAULT_MAX_WAIT_SEC = 60;

/** OpenAI uyumlu chat/completions uç noktası olan sağlayıcılar (Groq, Gemini) */
export function createOpenAiCompatibleProvider(options: {
  name: string;
  label: string;
  url: string;
  apiKey: string;
  model: string;
  /** Düşünen modellerde cevap süresini kısaltmak için (ör. "low") */
  reasoningEffort?: string;
  /** Kota için toplam bekleme üst sınırı (sn); yedek sağlayıcı varken kısa tutulur */
  maxWaitSec?: number;
}): AiProvider {
  const { name, label, url, apiKey, model, reasoningEffort } = options;
  const maxWaitSec = options.maxWaitSec ?? DEFAULT_MAX_WAIT_SEC;

  return {
    name,
    model,
    async completeJson(messages: ChatMessage[]) {
      const send = () =>
        fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model,
            messages,
            temperature: 0.4,
            ...(reasoningEffort && { reasoning_effort: reasoningEffort }),
            response_format: { type: "json_object" },
          }),
        });

      let res = await send();
      // Geçici sunucu hatası (ör. Gemini ücretsiz katmanı yoğunlukta 503): artan aralıklarla iki kez daha dene
      for (const delay of [4000, 10000]) {
        if (res.status < 500) break;
        await new Promise((resolve) => setTimeout(resolve, delay));
        res = await send();
      }
      let waited = 0;
      while (res.status === 429) {
        // Beklenen süre geçince kota hâlâ yetmeyebilir; bu yüzden döngü
        const wait = Number(res.headers.get("retry-after"));
        if (!(wait > 0) || waited + wait > maxWaitSec) break;
        await new Promise((resolve) => setTimeout(resolve, wait * 1000));
        waited += wait;
        res = await send();
      }
      if (res.status === 429) throw new AiRateLimitError(`${label} kotası doldu`);
      if (!res.ok) {
        const body = await res.text();
        // Model JSON üretemedi (Groq: json_validate_failed); istek değil cevap hatalı
        if (res.status === 400 && body.includes("json_validate_failed")) {
          // Groq üretilen metni "failed_generation" içinde döndürür; çoğu zaman JSON aslında geçerlidir
          // (ör. başında/sonunda fazladan metin). Kurtarılabilirse onu kullan.
          const recovered = recoverJson(body);
          if (recovered) return recovered;
          throw new AiResponseError(`${label} geçerli JSON üretemedi`);
        }
        throw new Error(`${label} ${res.status}: ${body}`);
      }

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string") throw new AiResponseError(`${label} boş cevap döndü`);
      return content;
    },
  };
}

/** Hata gövdesindeki "failed_generation" metninden ilk { ile son } arasını JSON olarak kurtarmayı dener */
export function recoverJson(errorBody: string): string | null {
  try {
    const text = JSON.parse(errorBody)?.error?.failed_generation;
    if (typeof text !== "string") return null;
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    const candidate = text.slice(start, end + 1);
    JSON.parse(candidate);
    return candidate;
  } catch {
    return null;
  }
}
