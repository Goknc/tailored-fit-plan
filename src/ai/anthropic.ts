import Anthropic from "@anthropic-ai/sdk";
import { AiRateLimitError, AiResponseError, type AiProvider, type ChatMessage, type JsonOptions } from "./provider";

/**
 * Claude (Anthropic API). Varsayılan model en ucuzu: Claude Haiku 5.5. Cevap şeması verilirse
 * structured outputs ile cevabın o şemaya uyan geçerli JSON olması API tarafından garanti edilir.
 */
export function createAnthropicProvider(apiKey: string): AiProvider {
  const client = new Anthropic({ apiKey });
  const model = process.env.ANTHROPIC_MODEL ?? "claude-haiku-5-5";
  const effort = (process.env.ANTHROPIC_EFFORT ?? "medium") as Anthropic.OutputConfig["effort"];

  return {
    name: "claude",
    model,
    async completeJson(messages: ChatMessage[], options?: JsonOptions) {
      const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
      const turns: Anthropic.MessageParam[] = messages
        .filter((m) => m.role === "user")
        .map((m) => ({ role: "user", content: m.content }));

      let response: Anthropic.Message;
      try {
        response = await client.messages.create({
          model,
          max_tokens: 16000,
          system,
          messages: turns,
          output_config: {
            effort,
            ...(options?.jsonSchema && { format: { type: "json_schema", schema: options.jsonSchema } }),
          },
        });
      } catch (error) {
        if (error instanceof Anthropic.RateLimitError) throw new AiRateLimitError("Claude kotası doldu");
        throw error;
      }

      if (response.stop_reason === "refusal") throw new AiResponseError("Claude isteği reddetti");
      if (response.stop_reason === "max_tokens") throw new AiResponseError("Claude cevabı yarıda kesildi");
      const text = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("");
      if (!text.trim()) throw new AiResponseError("Claude boş cevap döndü");
      return text;
    },
  };
}
