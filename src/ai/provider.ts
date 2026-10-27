export type ChatMessage = { role: "system" | "user"; content: string };

export interface AiProvider {
  name: string;
  model: string;
  /** Mesajları gönderir, modelin döndürdüğü JSON metnini döner. */
  completeJson(messages: ChatMessage[]): Promise<string>;
}

export class AiRateLimitError extends Error {}