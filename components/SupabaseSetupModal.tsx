'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Database, RefreshCw } from 'lucide-react';

interface SupabaseSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  configured: boolean;
  tablesReady: boolean;
  message?: string;
  isChecking: boolean;
  onRecheck: () => void;
}

const SCHEMA_SQL = `create table if not exists public.jarvis_school_config (
  id text primary key default 'default',
  sekolah text not null default 'SD Negeri Kalimantong',
  kabupaten text not null default 'Kabupaten Sumbawa Barat',
  dinas text not null default 'Dinas Pendidikan dan Kebudayaan',
  tahun_pelajaran text not null default '2026/2027',
  kurikulum text not null default 'Kurikulum Merdeka',
  pendekatan text not null default 'Pembelajaran Mendalam (Berkesadaran, Bermakna, Menggembirakan)',
  nama_guru text not null default '',
  nip_guru text not null default '',
  nama_kepala_sekolah text not null default '',
  nip_kepala_sekolah text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.jarvis_chat_sessions (
  id text primary key,
  title text not null,
  class_id text not null default 'all',
  messages jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_jarvis_chat_sessions_updated_at
  on public.jarvis_chat_sessions (updated_at desc);

create table if not exists public.jarvis_cp_documents (
  id text primary key,
  name text not null,
  fase text not null default 'ALL' check (fase in ('A', 'B', 'C', 'ALL')),
  mime_type text not null,
  size integer not null check (size >= 0),
  active boolean not null default true,
  text_content text,
  base64_data text,
  uploaded_at timestamptz not null default now()
);

create index if not exists idx_jarvis_cp_documents_uploaded_at
  on public.jarvis_cp_documents (uploaded_at desc);

create table if not exists public.jarvis_archive_documents (
  id text primary key,
  title text not null,
  category text not null check (category in ('perangkat', 'asesmen', 'administrasi', 'permainan')),
  kelas_label text not null,
  content text not null,
  include_kop boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_jarvis_archive_documents_created_at
  on public.jarvis_archive_documents (created_at desc);

insert into public.jarvis_school_config (id)
values ('default')
on conflict (id) do nothing;

alter table public.jarvis_school_config enable row level security;
alter table public.jarvis_chat_sessions enable row level security;
alter table public.jarvis_cp_documents enable row level security;
alter table public.jarvis_archive_documents enable row level security;

drop policy if exists "jarvis_school_config_access" on public.jarvis_school_config;
create policy "jarvis_school_config_access" on public.jarvis_school_config
  for all to anon, authenticated using (id = 'default') with check (id = 'default');

drop policy if exists "jarvis_chat_sessions_access" on public.jarvis_chat_sessions;
create policy "jarvis_chat_sessions_access" on public.jarvis_chat_sessions
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "jarvis_cp_documents_access" on public.jarvis_cp_documents;
create policy "jarvis_cp_documents_access" on public.jarvis_cp_documents
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "jarvis_archive_documents_access" on public.jarvis_archive_documents;
create policy "jarvis_archive_documents_access" on public.jarvis_archive_documents
  for all to anon, authenticated using (true) with check (true);`;

export default function SupabaseSetupModal({
  isOpen,
  onClose,
  configured,
  tablesReady,
  message,
  isChecking,
  onRecheck,
}: SupabaseSetupModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SCHEMA_SQL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#030712]/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Panduan Database Supabase"
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#0B152C]">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Database className="h-4 w-4 text-cyan-300 shrink-0" />
            <h2 className="font-display text-base font-semibold text-white truncate">
              Penyimpanan Database Supabase
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-sm text-slate-300">
          <div className="rounded-xl border border-cyan-400/20 bg-cyan-500/10 px-4 py-3 text-xs leading-relaxed">
            <p className="font-semibold text-white">
              {configured && tablesReady
                ? 'Terhubung ke Supabase — semua riwayat percakapan, dokumen CP, dan arsip tersimpan otomatis di database.'
                : configured
                  ? 'Kredensial Supabase terdeteksi, namun tabel database belum dibuat.'
                  : 'Mode penyimpanan lokal aktif — kredensial Supabase belum diatur pada variabel server.'}
            </p>
            {message && !tablesReady && <p className="mt-1 text-cyan-100/80">{message}</p>}
          </div>

          <div className="space-y-2.5">
            <h3 className="font-display text-xs font-semibold text-white">
              1. Tambahkan Kredensial di Panel Settings &gt; Secrets
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Demi keamanan, kunci Supabase disimpan pada sisi server melalui panel{' '}
              <strong className="text-slate-200">Settings &gt; Secrets</strong> dengan dua variabel
              berikut:
            </p>
            <div className="rounded-lg border border-white/10 bg-[#070E1F] px-3.5 py-2.5 font-mono text-xs text-cyan-200 space-y-1">
              <div>SUPABASE_URL = https://&lt;project-id&gt;.supabase.co</div>
              <div>SUPABASE_ANON_KEY = &lt;kunci anon atau publishable proyek Anda&gt;</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xs font-semibold text-white">
                2. Jalankan Skema Tabel di Supabase SQL Editor
              </h3>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-cyan-300" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copied ? 'SQL Tersalin' : 'Salin SQL'}
              </button>
            </div>
            <pre className="max-h-56 overflow-auto rounded-lg border border-white/10 bg-[#050A17] p-3.5 font-mono text-[11px] leading-relaxed text-slate-200">
              {SCHEMA_SQL}
            </pre>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-[#081022] px-5 py-3.5">
          <button
            type="button"
            onClick={onRecheck}
            disabled={isChecking}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />
            {isChecking ? 'Memeriksa...' : 'Periksa Koneksi'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:from-cyan-400 hover:to-indigo-400 cursor-pointer whitespace-nowrap shrink-0"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
