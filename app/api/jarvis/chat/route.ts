import { NextRequest } from 'next/server';
import { Content, Part } from '@google/genai';
import { getGeminiClient, JARVIS_MODEL } from '@/lib/gemini';
import { buildJarvisSystemInstruction } from '@/lib/jarvis-prompt';
import {
  ChatAttachment,
  CLASS_OPTIONS,
  CpDocument,
  DEFAULT_SCHOOL_CONTEXT,
  SchoolContextConfig,
} from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface IncomingMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: ChatAttachment[];
}

interface ChatRequestBody {
  messages: IncomingMessage[];
  classId?: string;
  cpDocuments?: CpDocument[];
  schoolContext?: Partial<SchoolContextConfig>;
}

const ALLOWED_INLINE_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/markdown',
  'text/csv',
]);

function buildAttachmentParts(
  items: Array<{
    name: string;
    mimeType: string;
    textContent?: string;
    base64Data?: string;
  }>,
  labelPrefix: string
): Part[] {
  const parts: Part[] = [];
  for (const item of items) {
    if (item.textContent && item.textContent.trim().length > 0) {
      parts.push({
        text: `[${labelPrefix}: ${item.name}]\n${item.textContent.slice(0, 60000)}\n[Akhir ${labelPrefix}]`,
      });
    } else if (
      item.base64Data &&
      ALLOWED_INLINE_MIME_TYPES.has(item.mimeType)
    ) {
      parts.push({
        text: `[${labelPrefix} terlampir: ${item.name} (${item.mimeType})]`,
      });
      parts.push({
        inlineData: {
          mimeType: item.mimeType,
          data: item.base64Data,
        },
      });
    }
  }
  return parts;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatRequestBody;

    if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Pesan tidak boleh kosong.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const ai = getGeminiClient();

    const school: SchoolContextConfig = {
      ...DEFAULT_SCHOOL_CONTEXT,
      ...(body.schoolContext ?? {}),
    };

    const selectedClass =
      CLASS_OPTIONS.find((c) => c.id === body.classId) ?? CLASS_OPTIONS[0];

    const activeCpDocs = (body.cpDocuments ?? []).filter((doc) => doc.active);

    const systemInstruction = buildJarvisSystemInstruction({
      school,
      selectedClass,
      attachedCpDocs: activeCpDocs,
    });

    const contents: Content[] = [];

    // Attach active CP reference documents at the start of the conversation context
    // so Gemini reads PDF/Image/Text natively before answering.
    if (activeCpDocs.length > 0) {
      const cpParts = buildAttachmentParts(activeCpDocs, 'Dokumen CP Resmi');
      if (cpParts.length > 0) {
        contents.push({
          role: 'user',
          parts: [
            {
              text: 'Berikut adalah dokumen Capaian Pembelajaran (CP) resmi PJOK yang saya unggah sebagai rujukan utama:',
            },
            ...cpParts,
          ],
        });
        contents.push({
          role: 'model',
          parts: [
            {
              text: 'Baik, Bapak/Ibu Guru. Dokumen Capaian Pembelajaran (CP) resmi tersebut telah saya terima dan akan saya jadikan acuan akurat tanpa mengarang isi CP. Silakan sampaikan kebutuhan Bapak/Ibu Guru.',
            },
          ],
        });
      }
    }

    // Append conversation messages
    for (const msg of body.messages.slice(-20)) {
      const parts: Part[] = [];
      if (msg.attachments && msg.attachments.length > 0) {
        parts.push(...buildAttachmentParts(msg.attachments, 'Lampiran'));
      }
      if (msg.content && msg.content.trim().length > 0) {
        parts.push({ text: msg.content });
      }
      if (parts.length > 0) {
        contents.push({
          role: msg.role === 'assistant' ? 'model' : 'user',
          parts,
        });
      }
    }

    const stream = await ai.models.generateContentStream({
      model: JARVIS_MODEL,
      contents,
      config: {
        systemInstruction,
      },
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.text;
            if (text) {
              const payload = JSON.stringify({ text });
              controller.enqueue(encoder.encode(`data: ${payload}\n\n`));
            }
          }
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : 'Terjadi gangguan saat streaming respons JARVIS.';
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ error: message })}\n\n`)
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (error) {
    console.error('JARVIS API error:', error);
    const rawMsg =
      error instanceof Error ? error.message : 'Terjadi kesalahan pada server.';
    let friendly = rawMsg;
    let status = 500;

    if (rawMsg.includes('API_KEY') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
      status = 403;
      friendly =
        'Kunci API Gemini belum valid atau belum tersedia. Silakan periksa panel Settings > Secrets.';
    } else if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
      status = 429;
      friendly =
        'Batas permintaan API tercapai sementara. Mohon tunggu beberapa saat lalu coba kembali.';
    }

    return new Response(JSON.stringify({ error: friendly }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
