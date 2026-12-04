'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  SlidersHorizontal,
  FileText,
  Archive,
  Plus,
  Trash2,
  Menu,
  X,
  Database,
} from 'lucide-react';
import ChatWorkspace from './ChatWorkspace';
import QuickGeneratorView from './QuickGeneratorView';
import CpVaultView from './CpVaultView';
import ArchiveView from './ArchiveView';
import PrintDocumentModal from './PrintDocumentModal';
import SupabaseSetupModal from './SupabaseSetupModal';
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

const STORAGE_KEYS = {
  sessions: 'jarvis_pjok_sessions_v1',
  cpDocs: 'jarvis_pjok_cp_docs_v1',
  archive: 'jarvis_pjok_archive_v1',
  school: 'jarvis_pjok_school_v1',
};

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
    // Ignore storage quota errors (e.g. large PDF base64 stays in session memory)
  }
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'chat', label: 'Asisten Chat', icon: MessageSquare },
  { id: 'generator', label: 'Generator Cepat', icon: SlidersHorizontal },
  { id: 'cp', label: 'Dokumen CP Resmi', icon: FileText },
  { id: 'arsip', label: 'Arsip Dokumen', icon: Archive },
];

const VIEW_TITLES: Record<WorkspaceTab, string> = {
  chat: 'Asisten Chat',
  generator: 'Generator Cepat',
  cp: 'Dokumen CP Resmi',
  arsip: 'Arsip Dokumen',
};

export default function JarvisWorkspace() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chat');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sessions, setSessions] = useState<ChatSession[]>(() => [createEmptySession()]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [cpDocuments, setCpDocuments] = useState<CpDocument[]>([]);
  const [archiveDocs, setArchiveDocs] = useState<SavedDocument[]>([]);
  const [school, setSchool] = useState<SchoolContextConfig>(DEFAULT_SCHOOL_CONTEXT);
  const [hydrated, setHydrated] = useState(false);

  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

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

  // Load workspace from Supabase (or local fallback) once on mount
  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      void loadWorkspace();
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [loadWorkspace]);

  // Persist changes after hydration
  useEffect(() => {
    if (!hydrated) return;
    // Strip large base64 attachments from old chat history before persisting to localStorage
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

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  const handleNewChat = useCallback(() => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
    const fresh = createEmptySession(activeSession?.classId ?? 'all');
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setActiveTab('chat');
    setMobileMenuOpen(false);
  }, [isStreaming, activeSession?.classId]);

  const handleSelectSession = (id: string) => {
    if (isStreaming) {
      abortRef.current?.abort();
      setIsStreaming(false);
    }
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
        // Keep local copy even if transient network error occurs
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
            // keep fallback error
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
    [cpDocuments, persistSessionToDb, school, sessions]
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
    // Dispatch immediately with fresh empty prior messages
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

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Sidebar Brand Header */}
      <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200 shrink-0">
        <span className="font-display text-base font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0">
          JARVIS PJOK
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Tutup menu samping"
          className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary New Chat Action */}
      <div className="p-3.5 shrink-0">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Percakapan Baru
        </button>
      </div>

      {/* Primary Workspace Navigation */}
      <nav className="px-3 space-y-0.5 shrink-0" aria-label="Menu utama">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const countLabel =
            item.id === 'cp' && activeCpCount > 0
              ? String(activeCpCount)
              : item.id === 'arsip' && archiveDocs.length > 0
                ? String(archiveDocs.length)
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-100 text-slate-950'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {countLabel && (
                <span className="font-mono text-xs text-slate-500 tabular-nums">
                  {countLabel}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Recent Conversations */}
      <div className="mt-5 flex flex-1 min-h-0 flex-col border-t border-slate-100 pt-4">
        <div className="px-4 pb-2 text-xs font-medium text-slate-500">
          Riwayat Percakapan
        </div>
        <div className="flex-1 overflow-y-auto px-3 space-y-0.5 pb-4">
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
                className={`group flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-emerald-50/70 text-emerald-950 font-medium'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="truncate">{session.title}</span>
                <button
                  type="button"
                  onClick={(e) => handleDeleteSession(session.id, e)}
                  aria-label={`Hapus percakapan ${session.title}`}
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600 transition-opacity cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* School Context Footer */}
      <div className="shrink-0 border-t border-slate-200 bg-slate-50/60 px-4 py-3.5 space-y-2.5">
        <div>
          <p className="font-display text-xs font-semibold text-slate-900 truncate">
            {school.sekolah}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 truncate tabular-nums">
            {school.kabupaten} · TA {school.tahunPelajaran}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500 truncate">
            Kelas I, II, III, VI · Kurikulum Merdeka
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDbModalOpen(true);
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Database className="h-3.5 w-3.5 text-emerald-700 shrink-0" />
            <span className="truncate">
              {dbStatus.checking
                ? 'Memeriksa Supabase...'
                : dbStatus.tablesReady
                  ? 'Supabase Terhubung'
                  : 'Pengaturan Supabase'}
            </span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 print:block print:h-auto print:overflow-visible">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:block w-[268px] shrink-0 h-full">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="no-print flex flex-1 min-w-0 flex-col h-full">
        {/* Clean Top Header Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka navigasi"
              className="lg:hidden inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-semibold text-slate-900 whitespace-nowrap shrink-0">
                {VIEW_TITLES[activeTab]}
              </span>
              {activeTab === 'chat' && activeSession && activeSession.messages.length > 0 && (
                <>
                  <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                    /
                  </span>
                  <span className="hidden sm:inline truncate text-slate-500 max-w-md">
                    {activeSession.title}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'cp' ? (
              <button
                type="button"
                onClick={() => setActiveTab('cp')}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {activeCpCount > 0 ? `Dokumen CP (${activeCpCount})` : 'Unggah CP Resmi'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className="rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Kembali ke Chat
              </button>
            )}
          </div>
        </header>

        {/* Active Workspace Viewport */}
        <main className="flex-1 min-h-0">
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
            />
          )}

          {activeTab === 'generator' && (
            <QuickGeneratorView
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
              onGoToGenerator={() => setActiveTab('generator')}
            />
          )}
        </main>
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
