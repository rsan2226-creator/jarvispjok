'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Send,
  Square,
  Paperclip,
  X,
  Copy,
  Check,
  BookmarkPlus,
  Printer,
  FileDown,
  ArrowUpRight,
  FileText,
  AlertCircle,
} from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import {
  ChatAttachment,
  ChatMessage,
  CLASS_OPTIONS,
  CpDocument,
  SchoolContextConfig,
  TaskCategory,
} from '@/lib/types';
import { QUICK_STARTERS, QuickPromptStarter } from '@/lib/jarvis-prompt';
import { formatFileSize, parseUploadedFile } from '@/lib/file-utils';
import { downloadWordDocument } from '@/lib/export-utils';

interface ChatWorkspaceProps {
  messages: ChatMessage[];
  selectedClassId: string;
  onSelectClassId: (id: string) => void;
  cpDocuments: CpDocument[];
  isStreaming: boolean;
  onSendMessage: (text: string, attachments: ChatAttachment[], overrideClassId?: string) => void;
  onStopStreaming: () => void;
  onOpenCpVault: () => void;
  onOpenPrintPreview: (title: string, content: string) => void;
  onSaveToArchive: (title: string, content: string, category: TaskCategory) => void;
  school: SchoolContextConfig;
}

function inferTitleAndCategory(content: string): { title: string; category: TaskCategory } {
  const firstHeading = content
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line.startsWith('#') || (line.startsWith('**') && line.endsWith('**')));

  const cleanTitle = firstHeading
    ? firstHeading.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim().slice(0, 72)
    : 'Dokumen JARVIS PJOK';

  const lower = content.toLowerCase();
  let category: TaskCategory = 'perangkat';
  if (
    lower.includes('kisi-kisi') ||
    lower.includes('rubrik') ||
    lower.includes('pilihan ganda') ||
    lower.includes('asesmen') ||
    lower.includes('observasi')
  ) {
    category = 'asesmen';
  } else if (
    lower.includes('jurnal mengajar') ||
    lower.includes('rekap nilai') ||
    lower.includes('surat') ||
    lower.includes('laporan kegiatan')
  ) {
    category = 'administrasi';
  } else if (
    lower.includes('permainan') ||
    lower.includes('alat sederhana') ||
    lower.includes('botol bekas') ||
    lower.includes('modifikasi alat')
  ) {
    category = 'permainan';
  }

  return { title: cleanTitle || 'Dokumen JARVIS PJOK', category };
}

export default function ChatWorkspace({
  messages,
  selectedClassId,
  onSelectClassId,
  cpDocuments,
  isStreaming,
  onSendMessage,
  onStopStreaming,
  onOpenCpVault,
  onOpenPrintPreview,
  onSaveToArchive,
  school,
}: ChatWorkspaceProps) {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeCpCount = cpDocuments.filter((d) => d.active).length;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isStreaming]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && attachments.length === 0) || isStreaming) return;
    onSendMessage(trimmed || 'Mohon pelajari berkas yang saya lampirkan.', attachments);
    setInput('');
    setAttachments([]);
    setUploadError(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleStarterClick = (starter: QuickPromptStarter) => {
    if (isStreaming) return;
    const nextClassId = starter.recommendedClassId ?? selectedClassId;
    if (starter.recommendedClassId) {
      onSelectClassId(starter.recommendedClassId);
    }
    onSendMessage(starter.prompt, [], nextClassId);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadError(null);

    const parsedList: ChatAttachment[] = [];
    for (const file of Array.from(files)) {
      try {
        const parsed = await parseUploadedFile(file);
        parsedList.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...parsed,
        });
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'Gagal membaca berkas.');
      }
    }

    if (parsedList.length > 0) {
      setAttachments((prev) => [...prev, ...parsedList].slice(0, 3));
    }
    e.target.value = '';
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSave = (id: string, text: string) => {
    const { title, category } = inferTitleAndCategory(text);
    onSaveToArchive(title, text, category);
    setSavedId(id);
    setTimeout(() => setSavedId(null), 2200);
  };

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  };

  return (
    <div className="flex h-full flex-col bg-slate-50">
      {/* Scrollable Conversation Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-3xl pt-4 sm:pt-10 pb-8">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3"
            >
              <p className="text-xs font-medium text-emerald-700">
                {school.sekolah} · {school.kabupaten} · Tahun Pelajaran {school.tahunPelajaran}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-950 max-w-2xl">
                Selamat bertugas, Bapak/Ibu Guru. Apa yang perlu JARVIS siapkan hari ini?
              </h1>
              <p className="text-[15px] leading-relaxed text-slate-600 max-w-2xl">
                Saya siap menyusun perangkat ajar Kurikulum Merdeka berbasis pembelajaran mendalam,
                asesmen lengkap dengan kop resmi sekolah, administrasi PJOK, serta ide permainan aman
                untuk fasilitas terbatas di Kelas I, II, III, dan VI.
              </p>
            </motion.div>

            {/* CP Grounding Notice */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">
                  {activeCpCount > 0
                    ? `${activeCpCount} dokumen CP resmi aktif sebagai rujukan`
                    : 'Dokumen CP resmi belum diunggah'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeCpCount > 0
                    ? 'JARVIS akan menyusun TP, ATP, modul ajar, dan kisi-kisi berdasarkan dokumen CP tersebut.'
                    : 'JARVIS tidak mengarang teks Capaian Pembelajaran. Unggah PDF atau foto CP resmi agar perangkat ajar 100% akurat.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCpVault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5 text-emerald-700" />
                {activeCpCount > 0 ? 'Kelola Dokumen CP' : 'Unggah Dokumen CP'}
              </button>
            </div>

            {/* 4 Primary Task Starters */}
            <div className="mt-7">
              <p className="text-xs font-medium text-slate-500 mb-3">
                Mulai cepat sesuai tugas utama PJOK
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {QUICK_STARTERS.map((starter) => (
                  <button
                    key={starter.id}
                    type="button"
                    onClick={() => handleStarterClick(starter)}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-emerald-600/50 hover:bg-emerald-50/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-emerald-700">
                          {starter.categoryLabel}
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-700" />
                      </div>
                      <h2 className="mt-1.5 font-display text-sm font-semibold text-slate-900">
                        {starter.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {starter.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-6 pb-4">
            {messages.map((msg, idx) => {
              const isLast = idx === messages.length - 1;
              const isActivelyStreaming = isLast && msg.role === 'assistant' && isStreaming;
              const timestamp = new Date(msg.createdAt).toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
              });

              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-slate-900">
                      <div className="mb-1.5 flex items-center justify-end gap-2 text-[11px] text-slate-500 tabular-nums">
                        <span>Bapak/Ibu Guru</span>
                        {msg.classContext && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{msg.classContext}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>{timestamp}</span>
                      </div>

                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mb-2.5 space-y-1.5">
                          {msg.attachments.map((att) => (
                            <div
                              key={att.id}
                              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                              <span className="truncate font-medium">{att.name}</span>
                              <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                                {formatFileSize(att.size)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className="rounded-xl border border-slate-200 bg-white px-5 py-4 sm:px-6 sm:py-5"
                >
                  <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 text-xs text-slate-500 tabular-nums">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-semibold text-slate-900">JARVIS</span>
                      <span aria-hidden="true">·</span>
                      <span>Asisten PJOK</span>
                    </div>
                    <span>{isActivelyStreaming ? 'Menyusun jawaban...' : timestamp}</span>
                  </div>

                  {msg.isError ? (
                    <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-3 text-sm text-red-800">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                      <p>{msg.content}</p>
                    </div>
                  ) : msg.content ? (
                    <MarkdownRenderer content={msg.content} />
                  ) : (
                    <div className="space-y-2 py-1" aria-label="Memuat respons">
                      <div className="h-3.5 w-3/4 rounded bg-slate-100" />
                      <div className="h-3.5 w-1/2 rounded bg-slate-100" />
                    </div>
                  )}

                  {!isActivelyStreaming && !msg.isError && msg.content.trim().length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedId === msg.id ? 'Tersalin' : 'Salin'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSave(msg.id, msg.content)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {savedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <BookmarkPlus className="h-3.5 w-3.5" />
                        )}
                        {savedId === msg.id ? 'Tersimpan di Arsip' : 'Simpan ke Arsip'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const { title } = inferTitleAndCategory(msg.content);
                          onOpenPrintPreview(title, msg.content);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Cetak / Kop Resmi
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const { title } = inferTitleAndCategory(msg.content);
                          downloadWordDocument({
                            title,
                            markdown: msg.content,
                            includeKop: true,
                            includeSignature: true,
                            school,
                          });
                        }}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        Unduh Word
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Bottom Composer Dock */}
      <div className="shrink-0 border-t border-slate-200 bg-white px-4 sm:px-8 py-3.5">
        <div className="mx-auto max-w-3xl space-y-2.5">
          {/* Class / Fase Quick Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1"
              role="group"
              aria-label="Pilih fokus kelas dan fase"
            >
              {CLASS_OPTIONS.map((cls) => {
                const active = selectedClassId === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => onSelectClassId(cls.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cls.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onOpenCpVault}
              className="text-xs text-slate-500 hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              {activeCpCount > 0 ? `Rujukan: ${activeCpCount} CP aktif` : 'Belum ada dokumen CP'}
            </button>
          </div>

          {uploadError && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                aria-label="Tutup pesan galat"
                className="text-red-500 hover:text-red-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
                  <span className="max-w-[180px] truncate font-medium">{att.name}</span>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {formatFileSize(att.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    aria-label={`Hapus lampiran ${att.name}`}
                    className="text-slate-400 hover:text-slate-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 focus-within:border-emerald-700 focus-within:ring-1 focus-within:ring-emerald-700/20"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.csv,image/png,image/jpeg,image/webp"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Lampirkan dokumen CP (PDF, gambar, atau teks)"
              aria-label="Lampirkan berkas"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={handleTextareaInput}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Tulis permintaan Bapak/Ibu Guru di sini (misal: Buatkan ATP Kelas III materi senam lantai)..."
              className="max-h-40 flex-1 resize-none bg-transparent py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Hentikan
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && attachments.length === 0}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-700 px-4 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                Kirim
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
