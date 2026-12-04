import { NextRequest, NextResponse } from 'next/server';
import { clampString, getSupabaseServerClient } from '@/lib/supabase-server';
import { DEFAULT_SCHOOL_CONTEXT } from '@/lib/types';

export const runtime = 'nodejs';

export async function PUT(req: NextRequest) {
  const { client, configured } = getSupabaseServerClient();
  if (!client || !configured) {
    return NextResponse.json({ synced: false }, { status: 200 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;

    const { error } = await client.from('jarvis_school_config').upsert(
      {
        id: 'default',
        sekolah: clampString(body.sekolah, 140) || DEFAULT_SCHOOL_CONTEXT.sekolah,
        kabupaten: clampString(body.kabupaten, 140) || DEFAULT_SCHOOL_CONTEXT.kabupaten,
        dinas: clampString(body.dinas, 140) || DEFAULT_SCHOOL_CONTEXT.dinas,
        tahun_pelajaran:
          clampString(body.tahunPelajaran, 40) || DEFAULT_SCHOOL_CONTEXT.tahunPelajaran,
        kurikulum: clampString(body.kurikulum, 100) || DEFAULT_SCHOOL_CONTEXT.kurikulum,
        pendekatan: clampString(body.pendekatan, 200) || DEFAULT_SCHOOL_CONTEXT.pendekatan,
        nama_guru: clampString(body.namaGuru, 120),
        nip_guru: clampString(body.nipGuru, 60),
        nama_kepala_sekolah: clampString(body.namaKepalaSekolah, 120),
        nip_kepala_sekolah: clampString(body.nipKepalaSekolah, 60),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (error) {
      return NextResponse.json(
        { synced: false, error: 'Gagal memperbarui profil sekolah di Supabase.' },
        { status: 502 }
      );
    }

    return NextResponse.json({ synced: true });
  } catch {
    return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
  }
}
