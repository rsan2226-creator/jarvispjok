import { NextResponse } from 'next/server';
import {
  getSupabaseServerClient,
  isTableMissingError,
} from '@/lib/supabase-server';
import {
  ChatSession,
  CpDocument,
  DEFAULT_SCHOOL_CONTEXT,
  FaseId,
  SavedDocument,
  SchoolContextConfig,
  TaskCategory,
} from '@/lib/types';

export const runtime = 'nodejs';

export async function GET() {
  const { client, configured, configError } = getSupabaseServerClient();

  if (!client || !configured) {
    return NextResponse.json({
      configured: false,
      tablesReady: false,
      message: configError,
    });
  }

  try {
    const [sessionsRes, cpRes, archiveRes, schoolRes] = await Promise.all([
      client
        .from('jarvis_chat_sessions')
        .select('id, title, class_id, messages, updated_at')
        .order('updated_at', { ascending: false })
        .limit(50),
      client
        .from('jarvis_cp_documents')
        .select('id, name, fase, mime_type, size, active, text_content, base64_data, uploaded_at')
        .order('uploaded_at', { ascending: false })
        .limit(30),
      client
        .from('jarvis_archive_documents')
        .select('id, title, category, kelas_label, content, include_kop, created_at')
        .order('created_at', { ascending: false })
        .limit(100),
      client
        .from('jarvis_school_config')
        .select(
          'sekolah, kabupaten, dinas, tahun_pelajaran, kurikulum, pendekatan, nama_guru, nip_guru, nama_kepala_sekolah, nip_kepala_sekolah'
        )
        .eq('id', 'default')
        .maybeSingle(),
    ]);

    const firstError =
      sessionsRes.error || cpRes.error || archiveRes.error || schoolRes.error;

    if (firstError) {
      if (isTableMissingError(firstError)) {
        return NextResponse.json({
          configured: true,
          tablesReady: false,
          message:
            'Koneksi Supabase terdeteksi, namun tabel database belum dibuat. Jalankan skrip supabase/schema.sql di SQL Editor Supabase.',
        });
      }
      return NextResponse.json(
        {
          configured: true,
          tablesReady: false,
          message: 'Gagal memuat data dari Supabase. Periksa izin RLS atau kunci API.',
        },
        { status: 502 }
      );
    }

    const sessions: ChatSession[] = (sessionsRes.data ?? []).map((row) => ({
      id: String(row.id),
      title: String(row.title),
      classId: String(row.class_id ?? 'all'),
      updatedAt: String(row.updated_at),
      messages: Array.isArray(row.messages) ? row.messages : [],
    }));

    const cpDocuments: CpDocument[] = (cpRes.data ?? []).map((row) => ({
      id: String(row.id),
      name: String(row.name),
      fase: (row.fase as FaseId) ?? 'ALL',
      mimeType: String(row.mime_type),
      size: Number(row.size ?? 0),
      active: Boolean(row.active),
      textContent: row.text_content ?? undefined,
      base64Data: row.base64_data ?? undefined,
      uploadedAt: String(row.uploaded_at),
    }));

    const archiveDocs: SavedDocument[] = (archiveRes.data ?? []).map((row) => ({
      id: String(row.id),
      title: String(row.title),
      category: (row.category as TaskCategory) ?? 'perangkat',
      kelasLabel: String(row.kelas_label),
      content: String(row.content),
      includeKop: Boolean(row.include_kop),
      createdAt: String(row.created_at),
    }));

    const school: SchoolContextConfig = schoolRes.data
      ? {
          sekolah: schoolRes.data.sekolah ?? DEFAULT_SCHOOL_CONTEXT.sekolah,
          kabupaten: schoolRes.data.kabupaten ?? DEFAULT_SCHOOL_CONTEXT.kabupaten,
          dinas: schoolRes.data.dinas ?? DEFAULT_SCHOOL_CONTEXT.dinas,
          tahunPelajaran:
            schoolRes.data.tahun_pelajaran ?? DEFAULT_SCHOOL_CONTEXT.tahunPelajaran,
          kurikulum: schoolRes.data.kurikulum ?? DEFAULT_SCHOOL_CONTEXT.kurikulum,
          pendekatan: schoolRes.data.pendekatan ?? DEFAULT_SCHOOL_CONTEXT.pendekatan,
          namaGuru: schoolRes.data.nama_guru ?? '',
          nipGuru: schoolRes.data.nip_guru ?? '',
          namaKepalaSekolah: schoolRes.data.nama_kepala_sekolah ?? '',
          nipKepalaSekolah: schoolRes.data.nip_kepala_sekolah ?? '',
        }
      : DEFAULT_SCHOOL_CONTEXT;

    return NextResponse.json({
      configured: true,
      tablesReady: true,
      sessions,
      cpDocuments,
      archiveDocs,
      school,
    });
  } catch (err) {
    console.error('Supabase workspace load failed:', err);
    return NextResponse.json(
      {
        configured: true,
        tablesReady: false,
        message: 'Terjadi kesalahan saat menghubungi server Supabase.',
      },
      { status: 500 }
    );
  }
}
