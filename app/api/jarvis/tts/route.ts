import { NextRequest } from 'next/server';
import { getGeminiTtsClient, JARVIS_TTS_MODEL } from '@/lib/gemini';

export const runtime = 'nodejs';
export const maxDuration = 45;

const ALLOWED_VOICES = new Set(['Charon', 'Fenrir', 'Kore', 'Zephyr', 'Puck']);

function stripMarkdown(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[☑☐]/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/_{1,2}(.+?)_{1,2}/g, '$1')
    .replace(/\|/g, ' ')
    .replace(/[-_=]{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Prepares natural spoken Bahasa Indonesia from JARVIS's Markdown response.
 * Short answers are spoken in full; long table-heavy documents (like Modul Ajar)
 * are distilled into a crisp, realistic spoken briefing so playback stays clear and prompt.
 */
function prepareSpeechText(markdown: string): string {
  const trimmed = markdown.trim();
  const hasTables = /\|.+\|\s*\n\s*\|?[\s:-]+\|/.test(trimmed);

  // Short conversational reply without tables: read naturally in full
  if (!hasTables && trimmed.length <= 750) {
    return stripMarkdown(trimmed).slice(0, 750);
  }

  const lines = trimmed.split('\n');
  const titleLine = lines.find((l) => /^#{1,3}\s+/.test(l.trim()));
  const docTitle = titleLine
    ? stripMarkdown(titleLine).slice(0, 120)
    : 'dokumen PJOK yang Bapak/Ibu Guru minta';

  // Extract natural prose paragraphs (skip tables and separator lines)
  const proseParagraphs: string[] = [];
  for (const line of lines) {
    const t = line.trim();
    if (
      !t ||
      t.startsWith('|') ||
      /^[-*_]{3,}$/.test(t) ||
      /^#{1,6}\s+/.test(t) ||
      /^\[.+\]$/.test(t)
    ) {
      continue;
    }
    const clean = stripMarkdown(t);
    if (clean.length >= 24) {
      proseParagraphs.push(clean);
    }
  }

  const firstProse = proseParagraphs[0] ?? '';
  const closingProse =
    proseParagraphs.length > 1 ? proseParagraphs[proseParagraphs.length - 1] : '';

  // Detect section headings for a natural brief overview
  const sectionHeadings = lines
    .filter((l) => /^##\s+/.test(l.trim()))
    .map((l) => stripMarkdown(l))
    .filter((h) => h.length > 0 && h.length <= 55)
    .slice(0, 4);

  const parts: string[] = [];

  if (firstProse && /bapak\/ibu guru/i.test(firstProse) && firstProse.length <= 240) {
    parts.push(firstProse);
  } else {
    parts.push(`Baik, Bapak/Ibu Guru. ${docTitle} telah selesai JARVIS susun dengan rapi.`);
  }

  if (sectionHeadings.length > 0) {
    parts.push(
      `Dokumen ini mencakup bagian ${sectionHeadings.join(', ')}, serta panduan keselamatan siswa.`
    );
  } else if (firstProse && !/bapak\/ibu guru/i.test(firstProse)) {
    parts.push(firstProse.slice(0, 260));
  }

  if (
    closingProse &&
    closingProse !== firstProse &&
    /apakah|ingin|lanjut|bantu|unggah/i.test(closingProse)
  ) {
    parts.push(closingProse.slice(0, 220));
  } else {
    parts.push(
      'Bapak/Ibu Guru dapat langsung meninjau, menyimpan ke arsip, atau mencetaknya dengan kop resmi SD Negeri Kalimantong.'
    );
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 780);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text?: unknown;
      voiceName?: unknown;
    };

    if (typeof body.text !== 'string' || body.text.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: 'Teks untuk diubah menjadi suara tidak boleh kosong.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const requestedVoice =
      typeof body.voiceName === 'string' && ALLOWED_VOICES.has(body.voiceName)
        ? body.voiceName
        : 'Charon';

    const spokenText = prepareSpeechText(body.text);
    if (!spokenText) {
      return new Response(
        JSON.stringify({ error: 'Tidak ada teks yang dapat dibacakan.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const ttsAi = getGeminiTtsClient();

    const response = await ttsAi.models.generateContent({
      model: JARVIS_TTS_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: spokenText,
              speechMetadata: {
                style:
                  'Natural, warm, polite, and articulate Indonesian personal AI assistant speaking to an elementary school teacher at a calm, clear pace',
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: requestedVoice },
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      return new Response(
        JSON.stringify({ error: 'Audio suara tidak dihasilkan oleh model.' }),
        { status: 502, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Unary Gemini 3.8 TTS returns a complete 24kHz mono 16-bit WAV file (with RIFF header)
    const wavBuffer = Buffer.from(base64Audio, 'base64');

    return new Response(wavBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'no-store',
        'Content-Length': String(wavBuffer.byteLength),
      },
    });
  } catch (error) {
    console.error('JARVIS TTS error:', error);
    const rawMsg =
      error instanceof Error ? error.message : 'Gagal menghasilkan suara JARVIS.';
    let friendly = 'Gagal menghasilkan suara JARVIS. Coba klik Dengarkan kembali.';
    let status = 500;

    if (rawMsg === 'MISSING_GEMINI_API_KEY') {
      status = 503;
      friendly = 'GEMINI_API_KEY belum tersedia di server.';
    } else if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
      status = 429;
      friendly = 'Batas permintaan suara sementara tercapai. Coba beberapa saat lagi.';
    }

    return new Response(JSON.stringify({ error: friendly }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
