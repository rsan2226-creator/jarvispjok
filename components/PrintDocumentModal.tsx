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
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#030712]/80 backdrop-blur-sm p-0 sm:p-6 print:static print:inset-auto print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Cetak Dokumen"
    >
      <div className="flex h-full sm:h-[92vh] w-full max-w-5xl flex-col overflow-hidden bg-[#0A1328] sm:rounded-2xl sm:border sm:border-cyan-400/20 print:h-auto print:max-w-none print:rounded-none print:border-0 print:bg-white">
        {/* Top Modal Controls (Hidden on Print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-4 border-b border-white/10 bg-[#0D1833] px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-white truncate">
              Pratinjau Cetak &amp; Ekspor Dokumen
            </h2>
            <p className="text-xs text-slate-400 truncate">
              Format A4 siap cetak dengan Kop Resmi {school.sekolah}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-cyan-300" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Tersalin' : 'Salin Teks'}
            </button>
            <button
              type="button"
              onClick={handleDownloadWord}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/35 bg-indigo-500/20 px-3 py-2 text-xs font-medium text-indigo-100 hover:bg-indigo-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="h-3.5 w-3.5" />
              Unduh Word (.doc)
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 px-3.5 py-2 text-xs font-semibold text-white hover:from-cyan-400 hover:to-indigo-400 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Left Options + Right White A4 Paper Preview */}
        <div className="flex flex-1 min-h-0 flex-col lg:flex-row print:block">
          {/* Print Options Sidebar (Hidden on Print) */}
          <aside className="no-print w-full lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-white/10 bg-[#0B152C] p-5 overflow-y-auto space-y-5">
            <div>
              <label
                htmlFor="export-doc-title"
                className="block text-xs font-medium text-slate-300 mb-1.5"
              >
                Nama File Dokumen
              </label>
              <input
                id="export-doc-title"
                type="text"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="w-full rounded-lg border border-white/15 bg-[#070E1F] px-3 py-2 text-xs text-slate-100 focus:border-cyan-400/60 focus:outline-none"
                placeholder="Contoh: Modul Ajar PJOK Kelas IV"
              />
            </div>

            <div className="space-y-3 pt-1 border-t border-white/10">
              <p className="text-xs font-semibold text-white">Kelengkapan Resmi</p>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeKop}
                  onChange={(e) => setIncludeKop(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-500 bg-slate-900 text-cyan-500 focus:ring-cyan-400"
                />
                <span className="text-xs text-slate-300 leading-snug">
                  Sertakan Kop Resmi {school.sekolah}
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeSignature}
                  onChange={(e) => setIncludeSignature(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-500 bg-slate-900 text-cyan-500 focus:ring-cyan-400"
                />
                <span className="text-xs text-slate-300 leading-snug">
                  Sertakan Kolom Tanda Tangan Kepala Sekolah &amp; Guru PJOK
                </span>
              </label>
            </div>

            {includeSignature && (
              <div className="space-y-3 pt-3 border-t border-white/10">
                <p className="text-xs font-semibold text-white">Identitas Penanda Tangan</p>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Nama Guru PJOK
                  </label>
                  <input
                    type="text"
                    value={school.namaGuru}
                    onChange={(e) =>
                      onUpdateSchool({ ...school, namaGuru: e.target.value })
                    }
                    placeholder="Opsional, misal: Ahmad, S.Pd."
                    className="w-full rounded-lg border border-white/15 bg-[#070E1F] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    NIP Guru PJOK
                  </label>
                  <input
                    type="text"
                    value={school.nipGuru}
                    onChange={(e) =>
                      onUpdateSchool({ ...school, nipGuru: e.target.value })
                    }
                    placeholder="Opsional"
                    className="w-full rounded-lg border border-white/15 bg-[#070E1F] px-3 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Nama Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={school.namaKepalaSekolah}
                    onChange={(e) =>
                      onUpdateSchool({ ...school, namaKepalaSekolah: e.target.value })
                    }
                    placeholder="Opsional"
                    className="w-full rounded-lg border border-white/15 bg-[#070E1F] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    NIP Kepala Sekolah
                  </label>
                  <input
                    type="text"
                    value={school.nipKepalaSekolah}
                    onChange={(e) =>
                      onUpdateSchool({ ...school, nipKepalaSekolah: e.target.value })
                    }
                    placeholder="Opsional"
                    className="w-full rounded-lg border border-white/15 bg-[#070E1F] px-3 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </aside>

          {/* White A4 Paper Sheet Preview (stays pure white for accurate printing!) */}
          <div className="flex-1 overflow-y-auto bg-[#060C1B] p-4 sm:p-8 print:overflow-visible print:bg-white print:p-0">
            <article className="print-only-sheet mx-auto max-w-[794px] bg-white text-slate-900 px-6 py-8 sm:px-12 sm:py-12 rounded-lg shadow-2xl print:rounded-none print:shadow-none">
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

              <MarkdownRenderer content={content} variant="light" />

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
