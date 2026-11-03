import { withFallback } from "./fallback";
import { createGeminiProvider } from "./gemini";
import { createGroqProvider } from "./groq";
import type { AiProvider } from "./provider";

/** Gemini (anahtarı varsa) önce, Groq yedek */
export function createAiProvider(): AiProvider {
  const providers: AiProvider[] = [];
  if (process.env.GEMINI_API_KEY) providers.push(createGeminiProvider(process.env.GEMINI_API_KEY));
  if (process.env.GROQ_API_KEY) providers.push(createGroqProvider(process.env.GROQ_API_KEY));
  return withFallback(providers);
}
