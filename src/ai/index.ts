import { withFallback } from "./fallback";
import { createGeminiProvider } from "./gemini";
import { createGroqProvider } from "./groq";
import { createAnthropicProvider } from "./anthropic";
import type { AiProvider } from "./provider";

/** Groq kotası dolunca kısa beklemeden sonra Gemini'ye geçilir */
const GROQ_WAIT_BEFORE_FALLBACK_SEC = 10;

/**
 * Anahtarı tanımlı sağlayıcılar sırayla denenir: önce Claude (ücretli ama kota/yoğunluk sorunu
 * yok, cevap şemasına uyması garanti), sonra Groq (kotası müsaitken hızlı), Gemini (ücretsiz
 * katmanı yoğunlukta 503 veriyor) ve en son Groq'un kotası açılana kadar beklenir.
 */
export function createAiProvider(): AiProvider {
  const anthropicKey = process.env.ANTHROPIC_API_KEY;
  const groqKey = process.env.GROQ_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const providers: AiProvider[] = [];
  if (anthropicKey) providers.push(createAnthropicProvider(anthropicKey));
  if (groqKey) providers.push(createGroqProvider(groqKey, geminiKey ? GROQ_WAIT_BEFORE_FALLBACK_SEC : undefined));
  if (geminiKey) providers.push(createGeminiProvider(geminiKey));
  if (groqKey && geminiKey) providers.push(createGroqProvider(groqKey));
  return withFallback(providers);
}
