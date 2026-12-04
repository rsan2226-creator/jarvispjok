import { NextRequest, NextResponse } from 'next/server';
import {
  ALLOWED_CATEGORIES,
  clampString,
  getSupabaseServerClient,
  isValidSafeId,
} from '@/lib/supabase-server';
import { TaskCategory } from '@/lib/types';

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
      category?: unknown;
      kelasLabel?: unknown;
      content?: unknown;
      includeKop?: unknown;
      createdAt?: unknown;
    };

    if (!isValidSafeId(body.id)) {
      return NextResponse.json({ error: 'ID dokumen arsip tidak valid.' }, { status: 400 });
    }

    const title = clampString(body.title, 180);
    const content = typeof body.content === 'string' ? body.content.slice(0, 120000) : '';
    if (!title || !content) {
      return NextResponse.json(
        { error: 'Judul dan isi dokumen wajib diisi.' },
        { status: 400 }
      );
    }

    const category = (
      ALLOWED_CATEGORIES.has(body.category as TaskCategory) ? body.category : 'perangkat'
    ) as TaskCategory;
    const kelasLabel = clampString(body.kelasLabel, 60) || 'Semua Kelas';

    const { error } = await client.from('jarvis_archive_documents').upsert(
      {
        id: body.id,
        title,
        category,
        kelas_label: kelasLabel,
        content,
        include_kop: body.includeKop !== false,
        created_at: clampString(body.createdAt, 60) || new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      return NextResponse.json(
        { synced: false, error: 'Gagal menyimpan dokumen ke Supabase.' },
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
    return NextResponse.json({ error: 'ID dokumen arsip tidak valid.' }, { status: 400 });
  }

  const { error } = await client.from('jarvis_archive_documents').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { synced: false, error: 'Gagal menghapus dokumen dari Supabase.' },
      { status: 502 }
    );
  }

  return NextResponse.json({ synced: true });
}
