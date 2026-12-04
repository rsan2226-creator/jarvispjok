import { NextRequest, NextResponse } from 'next/server';
import {
  ALLOWED_CP_MIME_TYPES,
  ALLOWED_FASES,
  clampString,
  getSupabaseServerClient,
  isValidSafeId,
  MAX_CP_SIZE_BYTES,
} from '@/lib/supabase-server';
import { FaseId } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const { client, configured } = getSupabaseServerClient();
  if (!client || !configured) {
    return NextResponse.json({ synced: false }, { status: 200 });
  }

  try {
    const body = (await req.json()) as {
      id?: unknown;
      name?: unknown;
      fase?: unknown;
      mimeType?: unknown;
      size?: unknown;
      active?: unknown;
      textContent?: unknown;
      base64Data?: unknown;
      uploadedAt?: unknown;
    };

    if (!isValidSafeId(body.id)) {
      return NextResponse.json({ error: 'ID dokumen CP tidak valid.' }, { status: 400 });
    }

    const name = clampString(body.name, 200);
    if (!name) {
      return NextResponse.json({ error: 'Nama dokumen wajib diisi.' }, { status: 400 });
    }

    const fase = (ALLOWED_FASES.has(body.fase as FaseId) ? body.fase : 'ALL') as FaseId;
    const mimeType = clampString(body.mimeType, 80);
    if (!ALLOWED_CP_MIME_TYPES.has(mimeType)) {
      return NextResponse.json({ error: 'Format file CP tidak didukung.' }, { status: 400 });
    }

    const size = typeof body.size === 'number' && Number.isFinite(body.size) ? Math.floor(body.size) : 0;
    if (size < 0 || size > MAX_CP_SIZE_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran dokumen CP melebihi batas 4 MB.' },
        { status: 413 }
      );
    }

    const textContent =
      typeof body.textContent === 'string' ? body.textContent.slice(0, 120000) : null;
    const base64Data =
      typeof body.base64Data === 'string' && body.base64Data.length <= 6_000_000
        ? body.base64Data
        : null;

    const { error } = await client.from('jarvis_cp_documents').upsert(
      {
        id: body.id,
        name,
        fase,
        mime_type: mimeType,
        size,
        active: body.active !== false,
        text_content: textContent,
        base64_data: base64Data,
        uploaded_at: clampString(body.uploadedAt, 60) || new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      return NextResponse.json(
        { synced: false, error: 'Gagal menyimpan dokumen CP ke Supabase.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ synced: true });
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const { client, configured } = getSupabaseServerClient();
  if (!client || !configured) {
    return NextResponse.json({ synced: false }, { status: 200 });
  }

  try {
    const body = (await req.json()) as { id?: unknown; active?: unknown };
    if (!isValidSafeId(body.id) || typeof body.active !== 'boolean') {
      return NextResponse.json({ error: 'Parameter pembaruan tidak valid.' }, { status: 400 });
    }

    const { error } = await client
      .from('jarvis_cp_documents')
      .update({ active: body.active })
      .eq('id', body.id);

    if (error) {
      return NextResponse.json(
        { synced: false, error: 'Gagal memperbarui status CP di Supabase.' },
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
    return NextResponse.json({ error: 'ID dokumen CP tidak valid.' }, { status: 400 });
  }

  const { error } = await client.from('jarvis_cp_documents').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { synced: false, error: 'Gagal menghapus dokumen CP dari Supabase.' },
      { status: 502 }
    );
  }

  return NextResponse.json({ synced: true });
}
