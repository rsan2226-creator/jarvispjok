import { NextRequest, NextResponse } from 'next/server';
import {
  clampString,
  getSupabaseServerClient,
  isValidSafeId,
} from '@/lib/supabase-server';
import { ChatMessage } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const { client, configured } = getSupabaseServerClient();
  if (!client || !configured) {
    return NextResponse.json({ synced: false }, { status: 200 });
  }

  try {
    const body = (await req.json()) as {
      id?: unknown;
      title?: unknown;
      classId?: unknown;
      updatedAt?: unknown;
      messages?: unknown;
    };

    if (!isValidSafeId(body.id)) {
      return NextResponse.json({ error: 'ID percakapan tidak valid.' }, { status: 400 });
    }

    const title = clampString(body.title, 140) || 'Percakapan Baru';
    const classId = clampString(body.classId, 40) || 'all';
    const rawMessages = Array.isArray(body.messages) ? (body.messages as ChatMessage[]) : [];

    // Strip binary base64 attachment data before storing chat transcripts in JSONB
    const sanitizedMessages = rawMessages.slice(-40).map((m) => ({
      id: clampString(m.id, 80),
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: typeof m.content === 'string' ? m.content.slice(0, 60000) : '',
      createdAt: clampString(m.createdAt, 60) || new Date().toISOString(),
      classContext: m.classContext ? clampString(m.classContext, 60) : undefined,
      isError: m.isError ? true : undefined,
      attachments: Array.isArray(m.attachments)
        ? m.attachments.slice(0, 3).map((a) => ({
            id: clampString(a.id, 80),
            name: clampString(a.name, 160),
            mimeType: clampString(a.mimeType, 80),
            size: Number.isFinite(a.size) ? Math.max(0, Math.floor(a.size)) : 0,
          }))
        : undefined,
    }));

    const { error } = await client.from('jarvis_chat_sessions').upsert(
      {
        id: body.id,
        title,
        class_id: classId,
        messages: sanitizedMessages,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      return NextResponse.json(
        { synced: false, error: 'Gagal menyimpan percakapan ke Supabase.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ synced: true });
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const { client, configured } = getSupabaseServerClient();
  if (!client || !configured) {
    return NextResponse.json({ synced: false }, { status: 200 });
  }

  const id = req.nextUrl.searchParams.get('id');
  if (!isValidSafeId(id)) {
    return NextResponse.json({ error: 'ID percakapan tidak valid.' }, { status: 400 });
  }

  const { error } = await client.from('jarvis_chat_sessions').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { synced: false, error: 'Gagal menghapus percakapan dari Supabase.' },
      { status: 502 }
    );
  }

  return NextResponse.json({ synced: true });
}
