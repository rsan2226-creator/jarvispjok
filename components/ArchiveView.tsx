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
    <div className="h-full overflow-y-auto bg-slate-50 px-4 sm:px-8 py-6">
      <div className="mx-auto max-w-4xl space-y-6 pb-8">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-950">
            Arsip Dokumen PJOK
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kumpulan modul ajar, ATP, kisi-kisi asesmen, rubrik, jurnal, dan ide permainan yang
            Bapak/Ibu Guru simpan dari JARVIS.
          </p>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul, materi, atau kelas..."
              className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div
            className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-200/70 p-1"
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
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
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
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-slate-300" />
            <h2 className="mt-3 font-display text-base font-semibold text-slate-900">
              Arsip dokumen masih kosong
            </h2>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Klik tombol &ldquo;Simpan ke Arsip&rdquo; di bawah jawaban JARVIS mana pun untuk
              menyimpannya agar mudah dicetak atau diunduh kembali kapan saja.
            </p>
            <button
              type="button"
              onClick={onGoToGenerator}
              className="mt-5 inline-flex items-center rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 transition-colors cursor-pointer"
            >
              Buat Dokumen Pertama
            </button>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">Tidak ada dokumen yang cocok</p>
            <p className="mt-1 text-xs text-slate-500">
              Coba ubah kata kunci pencarian atau pilih kategori &ldquo;Semua&rdquo;.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
            {filteredDocs.map((doc) => (
              <article
                key={doc.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                    <span className="font-medium text-emerald-700">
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
                  <h2 className="mt-1 font-display text-sm font-semibold text-slate-950 truncate">
                    {doc.title}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">
                    {doc.content.replace(/[#*|`>-]/g, ' ').replace(/\s+/g, ' ').trim()}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPrintPreview(doc.title, doc.content)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Word
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(doc.id, doc.content)}
                    aria-label="Salin dokumen"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    {copiedId === doc.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDocument(doc.id)}
                    aria-label="Hapus dari arsip"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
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
