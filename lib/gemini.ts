import { GoogleGenAI } from '@google/genai';

export function getGeminiClient(): GoogleGenAI {
  const rawKey = process.env.GEMINI_API_KEY ?? '';
  const apiKey = rawKey.trim().replace(/^["']|["']$/g, '');

  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_GEMINI_API_KEY');
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export const JARVIS_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-4-hydrogen';
