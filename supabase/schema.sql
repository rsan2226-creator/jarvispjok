-- JARVIS PJOK — SD Negeri Kalimantong
-- Skema Database Supabase (PostgreSQL)
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.jarvis_school_config (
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

-- Sisipkan konfigurasi awal SD Negeri Kalimantong
insert into public.jarvis_school_config (id)
values ('default')
on conflict (id) do nothing;

-- Aktifkan Row Level Security (RLS)
alter table public.jarvis_school_config enable row level security;
alter table public.jarvis_chat_sessions enable row level security;
alter table public.jarvis_cp_documents enable row level security;
alter table public.jarvis_archive_documents enable row level security;

-- Kebijakan akses untuk aplikasi guru tunggal (akses melalui server-side API key anon)
-- Catatan: Jika nantinya menambahkan akun multi-pengguna (Supabase Auth), ubah kebijakan
-- berikut agar membatasi baris berdasarkan auth.uid().
drop policy if exists "jarvis_school_config_access" on public.jarvis_school_config;
create policy "jarvis_school_config_access"
  on public.jarvis_school_config
  for all
  to anon, authenticated
  using (id = 'default')
  with check (id = 'default');

drop policy if exists "jarvis_chat_sessions_access" on public.jarvis_chat_sessions;
create policy "jarvis_chat_sessions_access"
  on public.jarvis_chat_sessions
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "jarvis_cp_documents_access" on public.jarvis_cp_documents;
create policy "jarvis_cp_documents_access"
  on public.jarvis_cp_documents
  for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "jarvis_archive_documents_access" on public.jarvis_archive_documents;
create policy "jarvis_archive_documents_access"
  on public.jarvis_archive_documents
  for all
  to anon, authenticated
  using (true)
  with check (true);
