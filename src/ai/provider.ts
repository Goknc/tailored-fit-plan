export type ChatMessage = { role: "system" | "user"; content: string };

/** İsteğe bağlı cevap şeması (JSON Schema); destekleyen sağlayıcı (Claude) cevabı buna zorlar */
export type JsonOptions = { jsonSchema?: Record<string, unknown> };

export interface AiProvider {
  name: string;
  model: string;
  /** Mesajları gönderir, modelin döndürdüğü JSON metnini döner. */
  completeJson(messages: ChatMessage[], options?: JsonOptions): Promise<string>;
}

export class AiRateLimitError extends Error {}
/** Model geçersiz/eksik cevap verdi; aynı istek yeniden denenebilir */
export class AiResponseError extends Error {}
