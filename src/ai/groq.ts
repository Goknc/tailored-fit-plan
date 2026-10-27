import { AiRateLimitError, type AiProvider, type ChatMessage } from "./provider";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export function createGroqProvider(): AiProvider {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY tanımlı değil");
  const model = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";

  return {
    name: "groq",
    model,
    async completeJson(messages: ChatMessage[]) {
      const res = await fetch(GROQ_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.4,
          response_format: { type: "json_object" },
        }),
      });

      if (res.status === 429) throw new AiRateLimitError("Groq kotası doldu");
      if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string") throw new Error("Groq boş cevap döndü");
      return content;
    },
  };
}