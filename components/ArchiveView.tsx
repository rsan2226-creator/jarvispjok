'use client';

import React, { useMemo, useState } from 'react';
import { Search, Printer, FileDown, Copy, Check, Trash2, FolderOpen } from 'lucide-react';
import { SavedDocument, SchoolContextConfig, TaskCategory } from '@/lib/types';
import { downloadWordDocument } from '@/lib/export-utils';

interface ArchiveViewProps {
  documents: SavedDocument[];
  school: SchoolContextConfig;
  onOpenPrintPreview: (title: string, content: string) => void;
  onDeleteDocument: (id: string) => void;
  onGoToGenerator: () => void;
}

const CATEGORY_LABELS: Record<TaskCategory, string> = {
  perangkat: 'Perangkat Ajar',
  asesmen: 'Asesmen & Rubrik',
  administrasi: 'Administrasi',
  permainan: 'Ide Permainan',
};

const FILTER_OPTIONS: Array<{ id: 'all' | TaskCategory; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'perangkat', label: 'Perangkat Ajar' },
  { id: 'asesmen', label: 'Asesmen' },
  { id: 'administrasi', label: 'Administrasi' },
  { id: 'permainan', label: 'Permainan' },
];

export default function ArchiveView({
  documents,
  school,
  onOpenPrintPreview,
  onDeleteDocument,
  onGoToGenerator,
}: ArchiveViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | TaskCategory>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filter !== 'all' && doc.category !== filter) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.content.toLowerCase().includes(q) ||
        doc.kelasLabel.toLowerCase().includes(q)
      );
    });
  }, [documents, filter, query]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="h-full overflow-y-auto rounded-2xl jarvis-glass px-4 sm:px-6 py-6">
      <div className="mx-auto max-w-3xl space-y-5 pb-6">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-white">
            Arsip Dokumen PJOK
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Kumpulan modul ajar, ATP, kisi-kisi asesmen, rubrik, jurnal, dan ide permainan yang
            Bapak/Ibu Guru simpan dari JARVIS.
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[210px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul, materi, atau kelas..."
              className="w-full rounded-lg border border-white/15 bg-[#091228] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
            />
          </div>

          <div
            className="flex items-center gap-1 overflow-x-auto rounded-lg border border-white/10 bg-[#0A1328] p-1"
            role="group"
            aria-label="Filter kategori arsip"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 text-white border border-cyan-400/35'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Archive List */}
        {documents.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#0B152D]/85 px-6 py-14 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-slate-600" />
            <h2 className="mt-3 font-display text-base font-semibold text-white">
              Arsip dokumen masih kosong
            </h2>
            <p className="mt-1 text-xs text-slate-400 max-w-md mx-auto">
              Klik tombol &ldquo;Arsipkan&rdquo; di bawah jawaban JARVIS mana pun untuk menyimpannya
              agar mudah dicetak atau diunduh kembali kapan saja.
            </p>
            <button
              type="button"
              onClick={onGoToGenerator}
              className="mt-5 inline-flex items-center rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white hover:from-cyan-400 hover:to-indigo-400 transition-all cursor-pointer"
            >
              Buat Dokumen Pertama
            </button>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#0B152D]/85 px-6 py-12 text-center">
            <p className="text-sm font-medium text-white">Tidak ada dokumen yang cocok</p>
            <p className="mt-1 text-xs text-slate-400">
              Coba ubah kata kunci pencarian atau pilih kategori &ldquo;Semua&rdquo;.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#0B152D]/85 overflow-hidden">
            {filteredDocs.map((doc) => (
              <article
                key={doc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                    <span className="font-medium text-cyan-300">
                      {CATEGORY_LABELS[doc.category]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.kelasLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {new Date(doc.createdAt).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-sm font-semibold text-white truncate">
                    {doc.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                    {doc.content.replace(/[#*|`>-]/g, ' ').replace(/\s+/g, ' ').trim()}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPrintPreview(doc.title, doc.content)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-100 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Cetak
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadWordDocument({
                        title: doc.title,
                        markdown: doc.content,
                        includeKop: doc.includeKop,
                        includeSignature: true,
                        school,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-100 hover:bg-indigo-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Word
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(doc.id, doc.content)}
                    aria-label="Salin dokumen"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    {copiedId === doc.id ? (
                      <Check className="h-3.5 w-3.5 text-cyan-300" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDocument(doc.id)}
                    aria-label="Hapus dari arsip"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
