import { createOpenAiCompatibleProvider } from "./openai-compatible";
import type { AiProvider } from "./provider";

export function createGeminiProvider(apiKey: string): AiProvider {
  return createOpenAiCompatibleProvider({
    name: "gemini",
    label: "Gemini",
    url: "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    apiKey,
    model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  });
}
