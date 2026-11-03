import { withFallback } from "./fallback";
import { createGeminiProvider } from "./gemini";
import { createGroqProvider } from "./groq";
import type { AiProvider } from "./provider";

/** Groq kotası dolunca kısa beklemeden sonra Gemini'ye geçilir */
const GROQ_WAIT_BEFORE_FALLBACK_SEC = 10;

/**
 * Önce Groq (kotası müsaitken hızlı), sonra Gemini (ücretsiz katmanı yoğunlukta 503 veriyor),
 * en son Groq'un kotası açılana kadar beklenir.
 */
export function createAiProvider(): AiProvider {
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey) return withFallback(groqKey ? [createGroqProvider(groqKey)] : []);
  if (!groqKey) return withFallback([createGeminiProvider(geminiKey)]);
  return withFallback([
    createGroqProvider(groqKey, GROQ_WAIT_BEFORE_FALLBACK_SEC),
    createGeminiProvider(geminiKey),
    createGroqProvider(groqKey),
  ]);
}
