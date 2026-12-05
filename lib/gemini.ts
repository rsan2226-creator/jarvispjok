import { GoogleGenAI } from '@google/genai';

function resolveGeminiApiKey(): string {
  const rawKey = process.env.GEMINI_API_KEY ?? '';
  const apiKey = rawKey.trim().replace(/^["']|["']$/g, '');

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return apiKey;
}

let cachedApiKey: string | null = null;
let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;
const modelCooldownUntil = new Map<string, number>();

function syncApiKeyCache(apiKey: string) {
  if (cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAi = null;
    cachedTtsAi = null;
    modelCooldownUntil.clear();
  }
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  syncApiKeyCache(apiKey);
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

/**
 * Dedicated v1beta client for Gemini 3.8 TTS (`speechMetadata` & `speechConfig`
 * require apiVersion "v1beta" because @google/genai >= 3.0 defaults to v1).
 */
export function getGeminiTtsClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  syncApiKeyCache(apiKey);
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

export const JARVIS_MODEL = 'gemini-4-hydrogen';
export const JARVIS_CHAT_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
] as const;
export const JARVIS_TTS_MODEL = 'gemini-3.8-flash-lite-tts';

export function markModelQuotaExhausted(model: string, cooldownMs = 15 * 60 * 1000) {
  modelCooldownUntil.set(model, Date.now() + cooldownMs);
}

export function getOrderedChatModels(): string[] {
  const now = Date.now();
  const ready: string[] = [];
  const cooled: string[] = [];

  for (const model of JARVIS_CHAT_MODELS) {
    const until = modelCooldownUntil.get(model) ?? 0;
    if (until > now) {
      cooled.push(model);
    } else {
      modelCooldownUntil.delete(model);
      ready.push(model);
    }
  }

  return [...ready, ...cooled];
}
