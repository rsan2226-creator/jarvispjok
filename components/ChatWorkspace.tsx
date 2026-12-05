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
  Volume2,
  Loader2,
} from 'lucide-react';
import MarkdownRenderer from './MarkdownRenderer';
import { JarvisHologram } from './JarvisHologram';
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
  speakingMessageId: string | null;
  loadingVoiceMessageId: string | null;
  voiceError?: string | null;
  onClearVoiceError?: () => void;
  onSpeakMessage: (messageId: string, content: string) => void;
  onStopSpeaking: () => void;
}

const FOLLOW_UP_PROMPTS = [
  { label: 'Buatkan LKPD-nya', prompt: 'Lanjutkan dengan membuatkan LKPD yang sesuai dengan materi tersebut agar siap dibagikan ke siswa.' },
  { label: 'Tambah rubrik gerak', prompt: 'Tambahkan rubrik penilaian keterampilan gerak dan sikap skala 1–4 yang praktis digunakan di lapangan.' },
  { label: 'Sederhanakan alat', prompt: 'Sesuaikan aktivitasnya agar bisa dilaksanakan memakai alat sederhana yang mudah ditemukan di sekolah.' },
  { label: 'Cek keselamatan', prompt: 'Berikan daftar cek keselamatan lapangan dan pencegahan cedera khusus untuk aktivitas di atas.' },
];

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
  speakingMessageId,
  loadingVoiceMessageId,
  voiceError,
  onClearVoiceError,
  onSpeakMessage,
  onStopSpeaking,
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
    el.style.height = `${Math.min(el.scrollHeight, 150)}px`;
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl jarvis-glass">
      {/* Scrollable Conversation Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-2xl flex flex-col items-center pt-2 sm:pt-5 pb-6">
            {/* Holographic Centerpiece */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center text-center"
            >
              <span className="font-display text-xs font-medium tracking-wider text-cyan-300/90 mb-3">
                Asisten Cerdas PJOK · {school.sekolah}
              </span>

              <JarvisHologram active={isStreaming || Boolean(speakingMessageId)} />

              {/* Hologram Greeting Bubble */}
              <div className="mt-5 w-full max-w-lg rounded-2xl border border-cyan-400/25 bg-[#0D1A35]/85 px-5 py-4 text-left shadow-[0_8px_28px_rgba(6,182,212,0.12)]">
                <h1 className="font-display text-base sm:text-lg font-semibold text-white">
                  Selamat bertugas, <span className="text-cyan-300">Bapak/Ibu Guru.</span>
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">
                  Saya siap menyusun Modul Ajar Pembelajaran Mendalam (Template Versi 2), asesmen
                  berkop resmi, administrasi, dan ide permainan aman untuk Kelas I hingga Kelas VI.
                </p>
              </div>
            </motion.div>

            {/* CP Reference Strip */}
            <div className="mt-5 w-full flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B152C]/80 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-100">
                  {activeCpCount > 0
                    ? `${activeCpCount} dokumen CP resmi aktif sebagai rujukan`
                    : 'Dokumen CP resmi belum diunggah'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeCpCount > 0
                    ? 'Seluruh perangkat ajar mengacu langsung pada dokumen CP resmi yang aktif.'
                    : 'JARVIS tidak mengarang teks CP. Unggah PDF atau foto CP resmi agar 100% akurat.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenCpVault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                {activeCpCount > 0 ? 'Kelola CP' : 'Unggah CP'}
              </button>
            </div>

            {/* 4 Quick Starter Cards */}
            <div className="mt-5 w-full">
              <p className="text-xs font-medium text-slate-400 mb-2.5">
                Mulai cepat tugas utama PJOK
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {QUICK_STARTERS.map((starter) => (
                  <button
                    key={starter.id}
                    type="button"
                    onClick={() => handleStarterClick(starter)}
                    className="group flex flex-col justify-between rounded-xl border border-white/10 bg-[#0C1630]/75 p-3.5 text-left transition-colors hover:border-cyan-400/40 hover:bg-[#112042]/85 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-cyan-300">
                          {starter.categoryLabel}
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan-300" />
                      </div>
                      <h2 className="mt-1 font-display text-sm font-semibold text-slate-100">
                        {starter.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400 line-clamp-2">
                        {starter.description}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-5 pb-3">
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
                    <div className="max-w-[85%] rounded-2xl rounded-br-sm border border-indigo-400/30 bg-gradient-to-br from-indigo-600/30 to-sky-600/20 px-4 py-3 text-slate-100 shadow-[0_6px_20px_rgba(30,41,59,0.4)]">
                      <div className="mb-1.5 flex items-center justify-end gap-2 text-[11px] text-indigo-200/80 tabular-nums">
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
                              className="flex items-center gap-2 rounded-lg border border-white/15 bg-slate-950/50 px-3 py-1.5 text-xs text-slate-200"
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                              <span className="truncate font-medium">{att.name}</span>
                              <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                                {formatFileSize(att.size)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">
                        {msg.content}
                      </p>
                    </div>
                  </div>
                );
              }

              const docMeta = inferTitleAndCategory(msg.content);
              const isSpeakingThis = speakingMessageId === msg.id;
              const isLoadingVoiceThis = loadingVoiceMessageId === msg.id;

              return (
                <div key={msg.id} className="flex items-start gap-3">
                  <div className="hidden sm:block pt-0.5 shrink-0">
                    <JarvisHologram active={isActivelyStreaming || isSpeakingThis} compact />
                  </div>

                  <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-cyan-400/20 bg-[#0D1833]/85 px-4 py-4 sm:px-5 sm:py-4.5 shadow-[0_8px_28px_rgba(2,6,23,0.45)]">
                    <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/10 pb-2 text-xs text-slate-400 tabular-nums">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold text-cyan-300">JARVIS</span>
                        <span aria-hidden="true">·</span>
                        <span>Asisten PJOK</span>
                      </div>
                      <span className={isSpeakingThis || isLoadingVoiceThis ? 'text-cyan-300' : undefined}>
                        {isActivelyStreaming
                          ? 'Menyusun jawaban...'
                          : isLoadingVoiceThis
                            ? 'Menyiapkan suara...'
                            : isSpeakingThis
                              ? 'Sedang berbicara...'
                              : timestamp}
                      </span>
                    </div>

                    {msg.isError ? (
                      <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/35 bg-rose-950/40 px-3.5 py-3 text-sm text-rose-200">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
                        <p>{msg.content}</p>
                      </div>
                    ) : msg.content ? (
                      <MarkdownRenderer content={msg.content} variant="dark" />
                    ) : (
                      <div className="space-y-2 py-1" aria-label="Memuat respons">
                        <div className="h-3.5 w-3/4 rounded bg-white/10" />
                        <div className="h-3.5 w-1/2 rounded bg-white/10" />
                      </div>
                    )}

                    {/* Document Ready Action Card (inspired by screenshot's embedded document card) */}
                    {!isActivelyStreaming && !msg.isError && msg.content.trim().length > 0 && (
                      <div className="mt-4 rounded-xl border border-white/10 bg-[#081126]/90 p-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-100 truncate max-w-[240px]">
                              {docMeta.title}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Siap cetak A4 · Kop {school.sekolah}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              isSpeakingThis || isLoadingVoiceThis
                                ? onStopSpeaking()
                                : onSpeakMessage(msg.id, msg.content)
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              isSpeakingThis || isLoadingVoiceThis
                                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30'
                                : 'border-white/10 bg-white/5 text-slate-200 hover:border-cyan-400/35 hover:text-cyan-200 hover:bg-white/10'
                            }`}
                          >
                            {isLoadingVoiceThis ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-300" />
                            ) : isSpeakingThis ? (
                              <Square className="h-3.5 w-3.5 fill-current text-cyan-300" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                            )}
                            {isLoadingVoiceThis
                              ? 'Memuat...'
                              : isSpeakingThis
                                ? 'Hentikan'
                                : 'Dengarkan'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-cyan-300" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedId === msg.id ? 'Tersalin' : 'Salin'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSave(msg.id, msg.content)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {savedId === msg.id ? (
                              <Check className="h-3.5 w-3.5 text-cyan-300" />
                            ) : (
                              <BookmarkPlus className="h-3.5 w-3.5" />
                            )}
                            {savedId === msg.id ? 'Tersimpan' : 'Arsipkan'}
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenPrintPreview(docMeta.title, msg.content)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/30 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-medium text-cyan-100 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Cetak
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              downloadWordDocument({
                                title: docMeta.title,
                                markdown: msg.content,
                                includeKop: true,
                                includeSignature: true,
                                school,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-500/15 px-2.5 py-1.5 text-xs font-medium text-indigo-100 hover:bg-indigo-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <FileDown className="h-3.5 w-3.5" />
                            Word
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Bottom Composer Dock */}
      <div className="shrink-0 border-t border-white/10 bg-[#081125]/90 px-4 sm:px-5 py-3">
        <div className="mx-auto max-w-3xl space-y-2.5">
          {/* Quick Follow-Up Action Bar (when chat has replies) */}
          {messages.length > 0 && !isStreaming && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {FOLLOW_UP_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onSendMessage(item.prompt, [])}
                  className="rounded-lg border border-white/10 bg-[#101D3B]/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/40 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {/* Class / Fase Quick Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#0C1630] p-1 border border-white/10"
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
                        ? 'bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 text-white border border-cyan-400/40'
                        : 'text-slate-400 hover:text-slate-200 border border-transparent'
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
              className="text-xs text-slate-400 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              {activeCpCount > 0 ? `Rujukan: ${activeCpCount} CP aktif` : 'Belum ada dokumen CP'}
            </button>
          </div>

          {uploadError && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-500/35 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError(null)}
                aria-label="Tutup pesan galat"
                className="text-rose-300 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {voiceError && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-400/35 bg-amber-950/35 px-3 py-2 text-xs text-amber-200">
              <span>{voiceError}</span>
              {onClearVoiceError && (
                <button
                  type="button"
                  onClick={onClearVoiceError}
                  aria-label="Tutup pemberitahuan suara"
                  className="text-amber-300 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-2.5 py-1.5 text-xs text-cyan-100"
                >
                  <FileText className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                  <span className="max-w-[180px] truncate font-medium">{att.name}</span>
                  <span className="font-mono text-[11px] text-cyan-200/70 tabular-nums">
                    {formatFileSize(att.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                    }
                    aria-label={`Hapus lampiran ${att.name}`}
                    className="text-cyan-200/70 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 rounded-xl border border-white/15 bg-[#0D1833]/90 px-3 py-2 focus-within:border-cyan-400/60 focus-within:shadow-[0_0_0_2px_rgba(34,211,238,0.14)] transition-all"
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
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-cyan-300 transition-colors cursor-pointer"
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
              placeholder="Tulis permintaan Bapak/Ibu Guru di sini (misal: Buatkan Modul Ajar Kelas IV materi senam lantai)..."
              className="max-h-36 flex-1 resize-none bg-transparent py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-400/40 bg-rose-500/20 px-3.5 text-xs font-medium text-rose-100 hover:bg-rose-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Hentikan
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim() && attachments.length === 0}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 text-xs font-semibold text-white shadow-[0_0_20px_rgba(34,211,238,0.28)] hover:from-cyan-400 hover:to-indigo-400 disabled:opacity-35 disabled:cursor-not-allowed transition-all whitespace-nowrap shrink-0 cursor-pointer"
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
