'use client';

import React, { useState } from 'react';
import { X, Printer, FileDown, Check, Copy } from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import { SchoolContextConfig } from '@/lib/types';
import { downloadWordDocument } from '@/lib/export-utils';

interface PrintDocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string;
  school: SchoolContextConfig;
  onUpdateSchool: (next: SchoolContextConfig) => void;
}

export default function PrintDocumentModal({
  isOpen,
  onClose,
  title,
  content,
  school,
  onUpdateSchool,
}: PrintDocumentModalProps) {
  const [includeKop, setIncludeKop] = useState(true);
  const [includeSignature, setIncludeSignature] = useState(true);
  const [docTitle, setDocTitle] = useState(title);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const todayFormatted = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadWord = () => {
    downloadWordDocument({
      title: docTitle || title,
      markdown: content,
      includeKop,
      includeSignature,
      school,
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard fallback omitted intentionally
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-0 sm:p-6 print:static print:inset-auto print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Cetak Dokumen"
    >
      <div className="flex h-full sm:h-[92vh] w-full max-w-5xl flex-col overflow-hidden bg-slate-100 sm:rounded-xl sm:border sm:border-slate-200 print:h-auto print:max-w-none print:rounded-none print:border-0 print:bg-white">
        {/* Top Modal Controls (Hidden on Print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-900 truncate">
              Pratinjau Cetak & Ekspor Dokumen
            </h2>
            <p className="text-xs text-slate-500 truncate">
              Format A4 siap cetak dengan Kop Resmi {school.sekolah}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Tersalin' : 'Salin Teks'}
            </button>
            <button
              type="button"
              onClick={handleDownloadWord}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5" />
              Unduh Word (.doc)
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Left Options + Right A4 Paper Preview */}
        <div className="flex flex-1 min-h-0 flex-col lg:flex-row print:block">
          {/* Print Options Sidebar (Hidden on Print) */}
          <aside className="no-print w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white p-5 overflow-y-auto space-y-5">
            <div>
              <label
                htmlFor="export-doc-title"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Nama File Dokumen
              </label>
              <input
                id="export-doc-title"
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                placeholder="Contoh: Asesmen PJOK Kelas VI"
              />
            </div>

            <div className="space-y-3 pt-1 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-900">Kelengkapan Resmi</p>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeKop}
                  onChange={(e) => setIncludeKop(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                />
                <span className="text-xs text-slate-700 leading-snug">
                  Sertakan Kop Resmi {school.sekolah}
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSignature}
                  onChange={(e) => setIncludeSignature(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                />
                <span className="text-xs text-slate-700 leading-snug">
                  Sertakan Kolom Tanda Tangan Kepala Sekolah & Guru PJOK
                </span>
              </label>
            </div>

            {includeSignature && (
              <div className="space-y-3 pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-900">Identitas Penanda Tangan</p>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Nama Guru PJOK
                  </label>
                  <input
                    type="text"
                    value={school.namaGuru}
                    onChange={(e) =>
                      onUpdateSchool({ ...school, namaGuru: e.target.value })
                    }
                    placeholder="Opsional, misal: Ahmad, S.Pd."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    NIP Guru PJOK
                  </label>
                  <input
                    type="text"
                    value={school.nipGuru}
                    onChange={(e) =>
                      onUpdateSchool({ ...school, nipGuru: e.target.value })
                    }
                    placeholder="Opsional"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={school.namaKepalaSekolah}
                    onChange={(e) =>
                      onUpdateSchool({ ...school, namaKepalaSekolah: e.target.value })
                    }
                    placeholder="Opsional"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">
                    NIP Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={school.nipKepalaSekolah}
                    onChange={(e) =>
                      onUpdateSchool({ ...school, nipKepalaSekolah: e.target.value })
                    }
                    placeholder="Opsional"
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}
          </aside>

          {/* A4 Paper Sheet Preview */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 print:overflow-visible print:p-0">
            <article className="print-only-sheet mx-auto max-w-[794px] bg-white px-6 py-8 sm:px-12 sm:py-12 border border-slate-200 shadow-xs print:border-0 print:shadow-none">
              {includeKop && (
                <header className="mb-7 border-b-4 border-double border-slate-900 pb-4 text-center">
                  <p className="font-display text-xs sm:text-sm font-bold tracking-wide text-slate-900">
                    PEMERINTAH {school.kabupaten.toUpperCase()}
                  </p>
                  <p className="font-display text-xs sm:text-sm font-bold tracking-wide text-slate-900">
                    {school.dinas.toUpperCase()}
                  </p>
                  <p className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-950 mt-0.5">
                    {school.sekolah.toUpperCase()}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 tabular-nums">
                    Tahun Pelajaran {school.tahunPelajaran} · Mata Pelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)
                  </p>
                </header>
              )}

              <MarkdownRenderer content={content} />

              {includeSignature && (
                <footer className="mt-12 grid grid-cols-2 gap-8 text-center text-xs text-slate-800 break-inside-avoid">
                  <div>
                    <p>Mengetahui,</p>
                    <p>Kepala {school.sekolah}</p>
                    <div className="h-16" />
                    <p className="font-semibold underline underline-offset-4">
                      {school.namaKepalaSekolah || '( ........................................ )'}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-600">
                      NIP. {school.nipKepalaSekolah || '........................................'}
                    </p>
                  </div>
                  <div>
                    <p>Kalimantong, {todayFormatted}</p>
                    <p>Guru Mata Pelajaran PJOK</p>
                    <div className="h-16" />
                    <p className="font-semibold underline underline-offset-4">
                      {school.namaGuru || '( ........................................ )'}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-600">
                      NIP. {school.nipGuru || '........................................'}
                    </p>
                  </div>
                </footer>
              )}
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}
