import { AiRateLimitError, type AiProvider, type ChatMessage } from "./provider";

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
/** Dakikalık token kotası bu kadar saniye içinde açılacaksa bekleyip bir kez daha denenir */
const MAX_RETRY_WAIT_SEC = 20;

export function createGroqProvider(): AiProvider {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY tanımlı değil");
  const model = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile";

  return {
    name: "groq",
    model,
    async completeJson(messages: ChatMessage[]) {
      const send = () =>
        fetch(GROQ_URL, {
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

      let res = await send();
      if (res.status === 429) {
        const wait = Number(res.headers.get("retry-after"));
        if (wait > 0 && wait <= MAX_RETRY_WAIT_SEC) {
          await new Promise((resolve) => setTimeout(resolve, wait * 1000));
          res = await send();
        }
      }
      if (res.status === 429) throw new AiRateLimitError("Groq kotası doldu");
      if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);

      const data = await res.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string") throw new Error("Groq boş cevap döndü");
      return content;
    },
  };
}