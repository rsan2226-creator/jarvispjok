'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Menu,
  X,
  Database,
  BookOpen,
  ListChecks,
  ClipboardCheck,
  Trophy,
  FileSpreadsheet,
  FileText,
  ChevronRight,
  MapPin,
  Printer,
  FolderOpen,
  Volume2,
  VolumeX,
  Square,
} from 'lucide-react';
import ChatWorkspace from './ChatWorkspace';
import QuickGeneratorView from './QuickGeneratorView';
import CpVaultView from './CpVaultView';
import ArchiveView from './ArchiveView';
import PrintDocumentModal from './PrintDocumentModal';
import SupabaseSetupModal from './SupabaseSetupModal';
import { WaveformBars } from './JarvisHologram';
import {
  ChatAttachment,
  ChatMessage,
  ChatSession,
  CLASS_OPTIONS,
  CpDocument,
  DEFAULT_SCHOOL_CONTEXT,
  SavedDocument,
  SchoolContextConfig,
  TaskCategory,
  WorkspaceTab,
} from '@/lib/types';
import { QUICK_STARTERS } from '@/lib/jarvis-prompt';

const STORAGE_KEYS = {
  sessions: 'jarvis_pjok_sessions_v1',
  cpDocs: 'jarvis_pjok_cp_docs_v1',
  archive: 'jarvis_pjok_archive_v1',
  school: 'jarvis_pjok_school_v1',
  voice: 'jarvis_pjok_voice_v1',
};

const JARVIS_VOICE_OPTIONS = [
  { id: 'Charon', label: 'Charon · Tegas (JARVIS)' },
  { id: 'Fenrir', label: 'Fenrir · Berwibawa' },
  { id: 'Kore', label: 'Kore · Ramah (Wanita)' },
  { id: 'Zephyr', label: 'Zephyr · Tenang (Wanita)' },
  { id: 'Puck', label: 'Puck · Energik' },
] as const;

const TEACHER_CLASSES = CLASS_OPTIONS.filter((c) => c.id !== 'all');

function createEmptySession(classId = 'all'): ChatSession {
  return {
    id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: 'Percakapan Baru',
    updatedAt: new Date().toISOString(),
    classId,
    messages: [],
  };
}

function safeReadStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteStorage(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

const TOP_NAV_ITEMS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'chat', label: 'Asisten Chat' },
  { id: 'generator', label: 'Generator' },
  { id: 'cp', label: 'Dokumen CP' },
  { id: 'arsip', label: 'Arsip' },
];

export default function JarvisWorkspace() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chat');
  const [generatorPreset, setGeneratorPreset] = useState<{
    category: TaskCategory;
    docType: string;
    nonce: number;
  }>({
    category: 'perangkat',
    docType: 'Modul Ajar Pembelajaran Mendalam',
    nonce: 0,
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sessions, setSessions] = useState<ChatSession[]>(() => [createEmptySession()]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [cpDocuments, setCpDocuments] = useState<CpDocument[]>([]);
  const [archiveDocs, setArchiveDocs] = useState<SavedDocument[]>([]);
  const [school, setSchool] = useState<SchoolContextConfig>(DEFAULT_SCHOOL_CONTEXT);
  const [hydrated, setHydrated] = useState(false);

  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceName, setVoiceName] = useState<string>('Charon');
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [loadingVoiceMessageId, setLoadingVoiceMessageId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const audioCacheRef = useRef<Map<string, Blob>>(new Map());
  const autoSpeakRef = useRef(true);
  const voiceNameRef = useRef('Charon');

  const [printModal, setPrintModal] = useState<{
    open: boolean;
    title: string;
    content: string;
  }>({ open: false, title: '', content: '' });

  const [dbStatus, setDbStatus] = useState<{
    configured: boolean;
    tablesReady: boolean;
    message?: string;
    checking: boolean;
  }>({ configured: false, tablesReady: false, checking: true });
  const [dbModalOpen, setDbModalOpen] = useState(false);
  const schoolSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hydrateFromLocal = useCallback(() => {
    const savedSessions = safeReadStorage<ChatSession[]>(STORAGE_KEYS.sessions, []);
    const savedCp = safeReadStorage<CpDocument[]>(STORAGE_KEYS.cpDocs, []);
    const savedArchive = safeReadStorage<SavedDocument[]>(STORAGE_KEYS.archive, []);
    const savedSchool = safeReadStorage<SchoolContextConfig>(
      STORAGE_KEYS.school,
      DEFAULT_SCHOOL_CONTEXT
    );

    if (savedSessions.length > 0) {
      setSessions(savedSessions);
      setActiveSessionId(savedSessions[0].id);
    } else {
      const initial = createEmptySession();
      setSessions([initial]);
      setActiveSessionId(initial.id);
    }
    setCpDocuments(savedCp);
    setArchiveDocs(savedArchive);
    setSchool({ ...DEFAULT_SCHOOL_CONTEXT, ...savedSchool });
  }, []);

  const loadWorkspace = useCallback(async () => {
    setDbStatus((prev) => ({ ...prev, checking: true }));
    try {
      const res = await fetch('/api/workspace', { cache: 'no-store' });
      const data = (await res.json()) as {
        configured?: boolean;
        tablesReady?: boolean;
        message?: string;
        sessions?: ChatSession[];
        cpDocuments?: CpDocument[];
        archiveDocs?: SavedDocument[];
        school?: SchoolContextConfig;
      };

      if (data.configured && data.tablesReady) {
        setDbStatus({
          configured: true,
          tablesReady: true,
          checking: false,
        });

        const remoteSessions = data.sessions ?? [];
        if (remoteSessions.length > 0) {
          setSessions(remoteSessions);
          setActiveSessionId((prev) =>
            remoteSessions.some((s) => s.id === prev) ? prev : remoteSessions[0].id
          );
        } else {
          const initial = createEmptySession();
          setSessions([initial]);
          setActiveSessionId(initial.id);
        }
        setCpDocuments(data.cpDocuments ?? []);
        setArchiveDocs(data.archiveDocs ?? []);
        setSchool({ ...DEFAULT_SCHOOL_CONTEXT, ...(data.school ?? {}) });
        setHydrated(true);
        return;
      }

      setDbStatus({
        configured: Boolean(data.configured),
        tablesReady: false,
        message: data.message,
        checking: false,
      });
      hydrateFromLocal();
      setHydrated(true);
    } catch {
      setDbStatus({
        configured: false,
        tablesReady: false,
        message: 'Tidak dapat memeriksa status Supabase. Menggunakan penyimpanan lokal sementara.',
        checking: false,
      });
      hydrateFromLocal();
      setHydrated(true);
    }
  }, [hydrateFromLocal]);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      const savedVoice = safeReadStorage<{ autoSpeak?: boolean; voiceName?: string }>(
        STORAGE_KEYS.voice,
        {}
      );
      if (typeof savedVoice.autoSpeak === 'boolean') {
        setAutoSpeak(savedVoice.autoSpeak);
        autoSpeakRef.current = savedVoice.autoSpeak;
      }
      if (
        typeof savedVoice.voiceName === 'string' &&
        JARVIS_VOICE_OPTIONS.some((v) => v.id === savedVoice.voiceName)
      ) {
        setVoiceName(savedVoice.voiceName);
        voiceNameRef.current = savedVoice.voiceName;
      }
      void loadWorkspace();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [loadWorkspace]);

  const stopSpeaking = useCallback(() => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setSpeakingMessageId(null);
    setLoadingVoiceMessageId(null);
  }, []);

  const speakMessage = useCallback(
    async (messageId: string, content: string, overrideVoice?: string) => {
      const trimmed = content.trim();
      if (!trimmed) return;

      stopSpeaking();
      setVoiceError(null);

      const chosenVoice = overrideVoice ?? voiceNameRef.current;
      const cacheKey = `${messageId}:${chosenVoice}`;

      const playAudioBlob = async (blob: Blob) => {
        const objectUrl = URL.createObjectURL(blob);
        audioUrlRef.current = objectUrl;
        const audio = new Audio(objectUrl);
        audioRef.current = audio;

        const cleanupPlayback = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
          }
          if (audioUrlRef.current === objectUrl) {
            URL.revokeObjectURL(objectUrl);
            audioUrlRef.current = null;
          }
          setSpeakingMessageId((current) => (current === messageId ? null : current));
        };

        audio.onended = cleanupPlayback;
        audio.onerror = cleanupPlayback;

        setLoadingVoiceMessageId(null);
        setSpeakingMessageId(messageId);

        try {
          await audio.play();
        } catch (playErr) {
          cleanupPlayback();
          const errName = (playErr as Error)?.name;
          if (errName !== 'NotAllowedError' && errName !== 'AbortError') {
            setVoiceError('Audio tidak dapat diputar di browser ini. Klik tombol Dengarkan untuk mencoba lagi.');
          }
        }
      };

      const cachedBlob = audioCacheRef.current.get(cacheKey);
      if (cachedBlob) {
        await playAudioBlob(cachedBlob);
        return;
      }

      const controller = new AbortController();
      ttsAbortRef.current = controller;
      setLoadingVoiceMessageId(messageId);

      try {
        const response = await fetch('/api/jarvis/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            text: trimmed,
            voiceName: chosenVoice,
          }),
        });

        if (!response.ok) {
          let errMsg = 'Suara JARVIS sementara tidak tersedia.';
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson.error) errMsg = errJson.error;
          } catch {
            // keep default message
          }
          throw new Error(errMsg);
        }

        const blob = await response.blob();
        if (controller.signal.aborted) return;

        if (audioCacheRef.current.size >= 12) {
          const firstKey = audioCacheRef.current.keys().next().value;
          if (firstKey) audioCacheRef.current.delete(firstKey);
        }
        audioCacheRef.current.set(cacheKey, blob);

        if (ttsAbortRef.current === controller) {
          ttsAbortRef.current = null;
        }
        await playAudioBlob(blob);
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          return;
        }
        setLoadingVoiceMessageId((current) => (current === messageId ? null : current));
        setSpeakingMessageId((current) => (current === messageId ? null : current));
        setVoiceError(
          err instanceof Error ? err.message : 'Gagal memuat suara JARVIS.'
        );
      }
    },
    [stopSpeaking]
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, [stopSpeaking]);

  useEffect(() => {
    if (!hydrated) return;
    const lightSessions = sessions.map((s) => ({
      ...s,
      messages: s.messages.map((m) => ({
        ...m,
        attachments: m.attachments?.map((a) => ({
          ...a,
          base64Data: undefined,
        })),
      })),
    }));
    safeWriteStorage(STORAGE_KEYS.sessions, lightSessions);
  }, [sessions, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.cpDocs, cpDocuments);
  }, [cpDocuments, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.archive, archiveDocs);
  }, [archiveDocs, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.school, school);
  }, [school, hydrated]);

  useEffect(() => {
    autoSpeakRef.current = autoSpeak;
    voiceNameRef.current = voiceName;
    if (!hydrated) return;
    safeWriteStorage(STORAGE_KEYS.voice, { autoSpeak, voiceName });
  }, [autoSpeak, voiceName, hydrated]);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  const openGeneratorTool = (category: TaskCategory, docType = 'Modul Ajar Pembelajaran Mendalam') => {
    setGeneratorPreset({ category, docType, nonce: Date.now() });
    setActiveTab('generator');
    setMobileMenuOpen(false);
  };

  const handleNewChat = useCallback(() => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    stopSpeaking();
    const fresh = createEmptySession(activeSession?.classId ?? 'all');
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setActiveTab('chat');
    setMobileMenuOpen(false);
  }, [isStreaming, activeSession?.classId, stopSpeaking]);

  const handleSelectSession = (id: string) => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    stopSpeaking();
    setActiveSessionId(id);
    setActiveTab('chat');
    setMobileMenuOpen(false);
  };

  const persistSessionToDb = useCallback(
    async (session: ChatSession) => {
      if (!dbStatus.tablesReady) return;
      try {
        await fetch('/api/workspace/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(session),
        });
      } catch {
        // Keep local copy on transient failure
      }
    },
    [dbStatus.tablesReady]
  );

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (dbStatus.tablesReady) {
      void fetch(`/api/workspace/sessions?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    }
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptySession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (id === activeSessionId) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleSelectClassId = (classId: string) => {
    if (!activeSession) return;
    const updated: ChatSession = { ...activeSession, classId };
    setSessions((prev) =>
      prev.map((s) => (s.id === activeSession.id ? updated : s))
    );
    if (updated.messages.length > 0) {
      void persistSessionToDb(updated);
    }
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    stopSpeaking();
  };

  const sendToJarvis = useCallback(
    async (
      targetSessionId: string,
      priorMessages: ChatMessage[],
      userText: string,
      attachments: ChatAttachment[],
      classId: string
    ) => {
      const classOption =
        CLASS_OPTIONS.find((c) => c.id === classId) ?? CLASS_OPTIONS[0];
      const nowIso = new Date().toISOString();

      const userMessage: ChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: userText,
        createdAt: nowIso,
        attachments: attachments.length > 0 ? attachments : undefined,
        classContext: classOption.id !== 'all' ? classOption.shortLabel : undefined,
      };

      const assistantMsgId = `msg-a-${Date.now() + 1}`;
      const assistantPlaceholder: ChatMessage = {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        createdAt: nowIso,
      };

      const derivedTitle =
        priorMessages.length === 0
          ? userText.replace(/\s+/g, ' ').trim().slice(0, 46) || 'Percakapan PJOK'
          : undefined;

      setSessions((prev) =>
        prev.map((s) => {
          if (s.id !== targetSessionId) return s;
          return {
            ...s,
            title: derivedTitle ?? s.title,
            classId,
            updatedAt: nowIso,
            messages: [...priorMessages, userMessage, assistantPlaceholder],
          };
        })
      );

      stopSpeaking();
      setIsStreaming(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const payloadMessages = [...priorMessages, userMessage]
          .filter((m) => !m.isError)
          .map((m) => ({
            role: m.role,
            content: m.content,
            attachments: m.attachments,
          }));

        const response = await fetch('/api/jarvis/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: payloadMessages,
            classId,
            cpDocuments,
            schoolContext: school,
          }),
        });

        if (!response.ok) {
          let errMsg = 'Gagal menghubungi layanan JARVIS.';
          try {
            const data = (await response.json()) as { error?: string };
            if (data.error) errMsg = data.error;
          } catch {
            // keep fallback
          }
          throw new Error(errMsg);
        }

        const reader = response.body?.getReader();
        if (!reader) {
          throw new Error('Aliran respons dari server tidak tersedia.');
        }

        const decoder = new TextDecoder();
        let buffer = '';
        let accumulated = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith('data:')) continue;
            const dataStr = line.slice(5).trim();
            if (!dataStr || dataStr === '[DONE]') continue;

            try {
              const parsed = JSON.parse(dataStr) as { text?: string; error?: string };
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.text) {
                accumulated += parsed.text;
                const currentText = accumulated;
                setSessions((prev) =>
                  prev.map((s) =>
                    s.id === targetSessionId
                      ? {
                          ...s,
                          messages: s.messages.map((m) =>
                            m.id === assistantMsgId ? { ...m, content: currentText } : m
                          ),
                        }
                      : s
                  )
                );
              }
            } catch (parseErr) {
              if (parseErr instanceof Error && parseErr.message !== 'Unexpected end of JSON input') {
                throw parseErr;
              }
            }
          }
        }

        const finalTitle =
          derivedTitle ??
          sessions.find((s) => s.id === targetSessionId)?.title ??
          'Percakapan PJOK';
        const finalMessages: ChatMessage[] = [
          ...priorMessages,
          userMessage,
          { ...assistantPlaceholder, content: accumulated },
        ];
        void persistSessionToDb({
          id: targetSessionId,
          title: finalTitle,
          classId,
          updatedAt: new Date().toISOString(),
          messages: finalMessages,
        });

        if (accumulated.trim().length > 0 && autoSpeakRef.current) {
          void speakMessage(assistantMsgId, accumulated);
        }
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          setIsStreaming(false);
          return;
        }
        const errMessage =
          err instanceof Error
            ? err.message
            : 'Terjadi gangguan jaringan saat menghubungi JARVIS.';
        setSessions((prev) =>
          prev.map((s) =>
            s.id === targetSessionId
              ? {
                  ...s,
                  messages: s.messages.map((m) =>
                    m.id === assistantMsgId
                      ? { ...m, content: errMessage, isError: true }
                      : m
                  ),
                }
              : s
          )
        );
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [cpDocuments, persistSessionToDb, school, sessions, speakMessage, stopSpeaking]
  );

  const handleSendMessage = (
    text: string,
    attachments: ChatAttachment[],
    overrideClassId?: string
  ) => {
    if (!activeSession) return;
    const classId = overrideClassId ?? activeSession.classId;
    sendToJarvis(activeSession.id, activeSession.messages, text, attachments, classId);
  };

  const handleGenerateFromForm = (prompt: string, classId: string) => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    const fresh = createEmptySession(classId);
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setActiveTab('chat');
    setMobileMenuOpen(false);
    void sendToJarvis(fresh.id, [], prompt, [], classId);
  };

  const handleSaveToArchive = (title: string, content: string, category: TaskCategory) => {
    const cls =
      CLASS_OPTIONS.find((c) => c.id === activeSession?.classId) ?? CLASS_OPTIONS[0];
    const newDoc: SavedDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      category,
      kelasLabel: cls.shortLabel,
      content,
      createdAt: new Date().toISOString(),
      includeKop: true,
    };
    setArchiveDocs((prev) => [newDoc, ...prev]);
    if (dbStatus.tablesReady) {
      void fetch('/api/workspace/archive', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newDoc),
      });
    }
  };

  const handleAddCpDocument = (doc: CpDocument) => {
    setCpDocuments((prev) => [doc, ...prev]);
    if (dbStatus.tablesReady) {
      void fetch('/api/workspace/cp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(doc),
      });
    }
  };

  const handleToggleCpActive = (id: string) => {
    const target = cpDocuments.find((d) => d.id === id);
    const nextActive = target ? !target.active : true;
    setCpDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, active: nextActive } : d))
    );
    if (dbStatus.tablesReady) {
      void fetch('/api/workspace/cp', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, active: nextActive }),
      });
    }
  };

  const handleDeleteCpDocument = (id: string) => {
    setCpDocuments((prev) => prev.filter((d) => d.id !== id));
    if (dbStatus.tablesReady) {
      void fetch(`/api/workspace/cp?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    }
  };

  const handleDeleteArchiveDoc = (id: string) => {
    setArchiveDocs((prev) => prev.filter((d) => d.id !== id));
    if (dbStatus.tablesReady) {
      void fetch(`/api/workspace/archive?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    }
  };

  const handleUpdateSchool = (next: SchoolContextConfig) => {
    setSchool(next);
    if (!dbStatus.tablesReady) return;
    if (schoolSyncTimerRef.current) {
      clearTimeout(schoolSyncTimerRef.current);
    }
    schoolSyncTimerRef.current = setTimeout(() => {
      void fetch('/api/workspace/school', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
    }, 500);
  };

  const activeCpCount = cpDocuments.filter((d) => d.active).length;
  const activeClassObj =
    CLASS_OPTIONS.find((c) => c.id === activeSession?.classId) ?? CLASS_OPTIONS[0];

  // Real readiness ring calculation based on actual user data (CP docs + Saved Archive + Active Chat)
  const readinessSteps =
    (activeCpCount > 0 ? 1 : 0) +
    (archiveDocs.length > 0 ? 1 : 0) +
    (dbStatus.tablesReady ? 1 : 0);
  const ringCircumference = 2 * Math.PI * 26;
  const ringOffset = ringCircumference * (1 - readinessSteps / 3);

  const AI_TOOLS_GRID = [
    {
      label: 'Modul Ajar',
      icon: BookOpen,
      onClick: () => openGeneratorTool('perangkat', 'Modul Ajar Pembelajaran Mendalam'),
    },
    {
      label: 'TP & ATP',
      icon: ListChecks,
      onClick: () =>
        openGeneratorTool('perangkat', 'TP (Tujuan Pembelajaran) & ATP (Alur Tujuan Pembelajaran)'),
    },
    {
      label: 'Asesmen',
      icon: ClipboardCheck,
      onClick: () => openGeneratorTool('asesmen'),
    },
    {
      label: 'Permainan',
      icon: Trophy,
      onClick: () => openGeneratorTool('permainan'),
    },
    {
      label: 'Administrasi',
      icon: FileSpreadsheet,
      onClick: () => openGeneratorTool('administrasi'),
    },
    {
      label: 'Dokumen CP',
      icon: FileText,
      onClick: () => {
        setActiveTab('cp');
        setMobileMenuOpen(false);
      },
    },
  ];

  const leftRailContent = (
    <div className="flex flex-col gap-3.5 pb-2">
      {/* Greeting + Audio Waveform + Alat JARVIS 3x2 Grid */}
      <section className="rounded-2xl jarvis-glass p-4 space-y-4">
        <div>
          <p className="font-display text-lg font-semibold text-white leading-snug">
            Halo, <span className="text-cyan-300">Bapak/Ibu Guru</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Apa yang ingin kita siapkan hari ini?
          </p>
          <div className="mt-3">
            <WaveformBars active={isStreaming || Boolean(speakingMessageId)} />
          </div>

          {/* AI Voice Controls */}
          <div className="mt-3 rounded-xl border border-white/10 bg-[#081126]/80 p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (!next) stopSpeaking();
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  autoSpeak
                    ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                    : 'border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
                }`}
              >
                {autoSpeak ? (
                  <Volume2 className="h-3.5 w-3.5 text-cyan-300" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                {autoSpeak ? 'Suara AI Aktif' : 'Suara AI Mati'}
              </button>

              {(speakingMessageId || loadingVoiceMessageId) && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-400/35 bg-rose-500/15 px-2 py-1.5 text-[11px] font-medium text-rose-200 hover:bg-rose-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Hentikan
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2">
              <label htmlFor="jarvis-voice-select" className="text-[11px] text-slate-400 shrink-0">
                Karakter suara
              </label>
              <select
                id="jarvis-voice-select"
                value={voiceName}
                onChange={(e) => {
                  setVoiceName(e.target.value);
                  if (speakingMessageId) stopSpeaking();
                }}
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0E1A36] px-2 py-1 text-[11px] text-slate-200 focus:border-cyan-400/50 focus:outline-none cursor-pointer"
              >
                {JARVIS_VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id} className="bg-[#0B152C] text-slate-100">
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#081126]/80 p-3 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-200">Alat JARVIS</span>
            <span className="text-[11px] text-slate-400">PJOK SD</span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {AI_TOOLS_GRID.map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.label}
                  type="button"
                  onClick={tool.onClick}
                  className="group flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0E1A36]/90 px-1.5 py-2.5 text-center transition-all hover:border-cyan-400/45 hover:bg-cyan-500/10 cursor-pointer"
                >
                  <Icon className="h-4 w-4 text-cyan-300 transition-transform group-hover:scale-110" />
                  <span className="mt-1.5 text-[11px] font-medium text-slate-200 whitespace-nowrap">
                    {tool.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openGeneratorTool('perangkat', 'Modul Ajar Pembelajaran Mendalam')}
            className="flex w-full items-center justify-between pt-1 text-xs font-medium text-cyan-300 hover:text-cyan-200 transition-colors cursor-pointer"
          >
            <span>Buka Generator Lengkap</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* Pintasan Cerdas (Smart Shortcuts) */}
      <section className="rounded-2xl jarvis-glass p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold tracking-wide text-slate-300">
            Pintasan Cerdas
          </h2>
          <span className="text-[11px] text-slate-500">1-klik</span>
        </div>

        <div className="space-y-2">
          {QUICK_STARTERS.map((starter) => (
            <button
              key={starter.id}
              type="button"
              disabled={isStreaming}
              onClick={() =>
                handleGenerateFromForm(
                  starter.prompt,
                  starter.recommendedClassId ?? activeSession?.classId ?? 'all'
                )
              }
              className="group flex w-full items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#0A142B]/85 px-3 py-2.5 text-left hover:border-cyan-400/40 hover:bg-[#112144]/90 disabled:opacity-50 transition-all cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-100 truncate">
                  {starter.title}
                </p>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  {starter.categoryLabel}
                </p>
              </div>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-cyan-300 transition-colors" />
            </button>
          ))}
        </div>
      </section>

      {/* Riwayat Percakapan */}
      <section className="rounded-2xl jarvis-glass p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold tracking-wide text-slate-300">
            Riwayat Percakapan
          </h2>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {sessions.length}
          </span>
        </div>

        <div className="max-h-44 overflow-y-auto space-y-1 pr-0.5">
          {sessions.map((session) => {
            const isCurrent = activeTab === 'chat' && session.id === activeSession?.id;
            return (
              <div
                key={session.id}
                onClick={() => handleSelectSession(session.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectSession(session.id);
                  }
                }}
                className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
                  isCurrent
                    ? 'border border-cyan-400/35 bg-cyan-500/15 text-white font-medium'
                    : 'border border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-100'
                }`}
              >
                <span className="truncate">{session.title}</span>
                <button
                  type="button"
                  onClick={(e) => handleDeleteSession(session.id, e)}
                  aria-label={`Hapus percakapan ${session.title}`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-rose-500/15 hover:text-rose-300 transition-opacity cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );

  const rightRailContent = (
    <div className="flex flex-col gap-3.5 pb-2">
      {/* School Identity & 6-Class Selector Card */}
      <section className="rounded-2xl jarvis-glass p-4 space-y-3.5">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] text-cyan-300">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{school.kabupaten}</span>
          </div>
          <p className="mt-1 font-display text-sm font-semibold text-white truncate">
            {school.sekolah}
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="font-display text-2xl font-bold tracking-tight text-white tabular-nums">
              {school.tahunPelajaran}
            </span>
            <span className="text-[11px] text-slate-400 whitespace-nowrap">
              Kurikulum Merdeka
            </span>
          </div>
        </div>

        {/* 6-Class Interactive Tile Strip */}
        <div className="rounded-xl border border-white/10 bg-[#081126]/80 p-2">
          <div className="grid grid-cols-6 gap-1">
            {TEACHER_CLASSES.map((cls) => {
              const active = activeSession?.classId === cls.id;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => {
                    handleSelectClassId(cls.id);
                    setActiveTab('chat');
                  }}
                  title={`Pilih ${cls.label}`}
                  className={`flex flex-col items-center justify-center rounded-lg py-2 transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-cyan-500/30 to-indigo-500/30 border border-cyan-400/50 text-white'
                      : 'border border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-100'
                  }`}
                >
                  <span className="font-display text-xs font-semibold">{cls.kelas}</span>
                  <span className="mt-0.5 font-mono text-[10px] text-cyan-300/80">
                    {cls.fase}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="mt-2 px-1 text-[11px] text-slate-400 leading-snug">
            Fokus aktif: <span className="text-slate-200">{activeClassObj.label}</span>
          </p>
        </div>
      </section>

      {/* Real Workspace Summary Card (Circular Ring + Live Counts) */}
      <section className="rounded-2xl jarvis-glass p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold tracking-wide text-slate-300">
            Ringkasan Ruang Kerja
          </h2>
          <span className="font-mono text-[11px] text-cyan-300 tabular-nums">
            {readinessSteps}/3 siap
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2 text-xs tabular-nums flex-1">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Dokumen CP</span>
              <span className="font-mono font-semibold text-white">{activeCpCount}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Arsip Dokumen</span>
              <span className="font-mono font-semibold text-white">{archiveDocs.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Sesi Chat</span>
              <span className="font-mono font-semibold text-white">{sessions.length}</span>
            </div>
          </div>

          <div className="relative h-16 w-16 shrink-0 flex items-center justify-center">
            <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="rgba(148,163,184,0.16)"
                strokeWidth="5"
              />
              <circle
                cx="32"
                cy="32"
                r="26"
                fill="none"
                stroke="url(#jarvisRingGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
              <defs>
                <linearGradient id="jarvisRingGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#22D3EE" />
                  <stop offset="100%" stopColor="#818CF8" />
                </linearGradient>
              </defs>
            </svg>
            <span className="absolute font-mono text-xs font-semibold text-white tabular-nums">
              {archiveDocs.length}
            </span>
          </div>
        </div>
      </section>

      {/* Arsip Terbaru + Supabase Connection */}
      <section className="rounded-2xl jarvis-glass p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold tracking-wide text-slate-300">
            Arsip Terbaru
          </h2>
          <button
            type="button"
            onClick={() => setActiveTab('arsip')}
            className="text-[11px] font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            Lihat semua
          </button>
        </div>

        {archiveDocs.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#081126]/70 px-3 py-4 text-center">
            <FolderOpen className="mx-auto h-5 w-5 text-slate-600" />
            <p className="mt-1.5 text-xs text-slate-400">
              Belum ada dokumen di arsip.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {archiveDocs.slice(0, 3).map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => setPrintModal({ open: true, title: doc.title, content: doc.content })}
                className="group flex w-full items-center justify-between gap-2.5 rounded-xl border border-white/10 bg-[#0A142B]/85 px-3 py-2.5 text-left hover:border-cyan-400/40 transition-colors cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-100 truncate">{doc.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-400 truncate tabular-nums">
                    {doc.kelasLabel} ·{' '}
                    {new Date(doc.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </p>
                </div>
                <Printer className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-cyan-300 transition-colors" />
              </button>
            ))}
          </div>
        )}

        <div className="border-t border-white/10 pt-3">
          <button
            type="button"
            onClick={() => setDbModalOpen(true)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#081126]/90 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/40 hover:text-white transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Database className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
              <span className="truncate">
                {dbStatus.checking
                  ? 'Memeriksa Supabase...'
                  : dbStatus.tablesReady
                    ? 'Supabase Terhubung'
                    : 'Pengaturan Supabase'}
              </span>
            </span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          </button>
        </div>
      </section>
    </div>
  );

  return (
    <div className="jarvis-cosmos-bg flex h-screen w-full flex-col overflow-hidden text-slate-100 print:block print:h-auto print:overflow-visible print:bg-white">
      {/* Top 3-Zone Navigation Bar */}
      <header className="no-print shrink-0 border-b border-white/10 bg-[#070D1D]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka panel samping"
              className="xl:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 hover:text-white cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              JARVIS PJOK
            </button>
          </div>

          {/* Zone 2: Clean Single-Line Text Navigation */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Navigasi utama">
            {TOP_NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-gradient-to-r from-cyan-400 to-indigo-400" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 px-3.5 py-2 text-xs font-semibold text-white shadow-[0_0_20px_rgba(34,211,238,0.28)] hover:from-cyan-400 hover:to-indigo-400 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Percakapan Baru
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer (< xl) */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex xl:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[310px] max-w-[88vw] flex-col bg-[#081023] border-r border-white/10">
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-4 shrink-0">
              <span className="font-display text-sm font-bold text-white">Menu JARVIS</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
              {/* Mobile Nav Links */}
              <div className="grid grid-cols-2 gap-1.5 md:hidden">
                {TOP_NAV_ITEMS.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border border-cyan-400/40 bg-cyan-500/20 text-white'
                          : 'border border-white/10 bg-white/5 text-slate-300'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              {leftRailContent}
              {rightRailContent}
            </div>
          </aside>
        </div>
      )}

      {/* 3-Column Futuristic Bento Command Center */}
      <div className="no-print mx-auto grid w-full max-w-[1600px] flex-1 min-h-0 grid-cols-1 xl:grid-cols-[292px_minmax(0,1fr)_286px] gap-4 p-3 sm:p-4">
        {/* Left Column: Command, Waveform, Alat JARVIS, Shortcuts & History */}
        <aside className="hidden xl:block min-h-0 overflow-y-auto pr-1">
          {leftRailContent}
        </aside>

        {/* Center Main Stage */}
        <main className="min-w-0 min-h-0 h-full">
          {activeTab === 'chat' && activeSession && (
            <ChatWorkspace
              messages={activeSession.messages}
              selectedClassId={activeSession.classId}
              onSelectClassId={handleSelectClassId}
              cpDocuments={cpDocuments}
              isStreaming={isStreaming}
              onSendMessage={handleSendMessage}
              onStopStreaming={handleStopStreaming}
              onOpenCpVault={() => setActiveTab('cp')}
              onOpenPrintPreview={(title, content) =>
                setPrintModal({ open: true, title, content })
              }
              onSaveToArchive={handleSaveToArchive}
              school={school}
              speakingMessageId={speakingMessageId}
              loadingVoiceMessageId={loadingVoiceMessageId}
              voiceError={voiceError}
              onClearVoiceError={() => setVoiceError(null)}
              onSpeakMessage={(messageId, content) => void speakMessage(messageId, content)}
              onStopSpeaking={stopSpeaking}
            />
          )}

          {activeTab === 'generator' && (
            <QuickGeneratorView
              key={`${generatorPreset.category}-${generatorPreset.nonce}`}
              initialCategory={generatorPreset.category}
              initialDocType={generatorPreset.docType}
              onGeneratePrompt={handleGenerateFromForm}
              activeCpCount={activeCpCount}
              onOpenCpVault={() => setActiveTab('cp')}
            />
          )}

          {activeTab === 'cp' && (
            <CpVaultView
              documents={cpDocuments}
              onAddDocument={handleAddCpDocument}
              onToggleActive={handleToggleCpActive}
              onDeleteDocument={handleDeleteCpDocument}
            />
          )}

          {activeTab === 'arsip' && (
            <ArchiveView
              documents={archiveDocs}
              school={school}
              onOpenPrintPreview={(title, content) =>
                setPrintModal({ open: true, title, content })
              }
              onDeleteDocument={handleDeleteArchiveDoc}
              onGoToGenerator={() => openGeneratorTool('perangkat', 'Modul Ajar Pembelajaran Mendalam')}
            />
          )}
        </main>

        {/* Right Column: School & Classes, Real Workspace Ring, Recent Archive & Supabase */}
        <aside className="hidden xl:block min-h-0 overflow-y-auto pl-1">
          {rightRailContent}
        </aside>
      </div>

      {/* Print & Word Export Modal with Official SD Negeri Kalimantong Kop */}
      {printModal.open && (
        <PrintDocumentModal
          isOpen={printModal.open}
          onClose={() => setPrintModal({ open: false, title: '', content: '' })}
          title={printModal.title}
          content={printModal.content}
          school={school}
          onUpdateSchool={handleUpdateSchool}
        />
      )}

      {/* Supabase Setup & Connection Status Modal */}
      {dbModalOpen && (
        <SupabaseSetupModal
          isOpen={dbModalOpen}
          onClose={() => setDbModalOpen(false)}
          configured={dbStatus.configured}
          tablesReady={dbStatus.tablesReady}
          message={dbStatus.message}
          isChecking={dbStatus.checking}
          onRecheck={() => void loadWorkspace()}
        />
      )}
    </div>
  );
}
