import { createOpenAiCompatibleProvider } from "./openai-compatible";
import type { AiProvider } from "./provider";

export function createGroqProvider(apiKey: string, maxWaitSec?: number): AiProvider {
  return createOpenAiCompatibleProvider({
    name: "groq",
    label: "Groq",
    url: "https://api.groq.com/openai/v1/chat/completions",
    apiKey,
    model: process.env.GROQ_MODEL ?? "openai/gpt-oss-120b",
    maxWaitSec,
  });
}
