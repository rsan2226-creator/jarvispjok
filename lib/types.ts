export type FaseId = 'A' | 'B' | 'C' | 'ALL';

export interface ClassOption {
  id: string;
  label: string;
  shortLabel: string;
  kelas: string;
  fase: FaseId;
  ageRange: string;
  focusSummary: string;
}

export const CLASS_OPTIONS: ClassOption[] = [
  {
    id: 'all',
    label: 'Semua Kelas (I–VI)',
    shortLabel: 'Semua',
    kelas: 'Semua Kelas',
    fase: 'ALL',
    ageRange: '6–12 tahun',
    focusSummary: 'Menyesuaikan otomatis dengan kelas yang disebutkan Bapak/Ibu Guru',
  },
  {
    id: 'kelas-1',
    label: 'Kelas I · Fase A',
    shortLabel: 'Kls I · A',
    kelas: 'I',
    fase: 'A',
    ageRange: '6–7 tahun',
    focusSummary: 'Gerak dasar lokomotor, non-lokomotor, manipulatif sederhana, kesadaran ruang & bermain aman',
  },
  {
    id: 'kelas-2',
    label: 'Kelas II · Fase A',
    shortLabel: 'Kls II · A',
    kelas: 'II',
    fase: 'A',
    ageRange: '7–8 tahun',
    focusSummary: 'Pengembangan variasi gerak dasar, keseimbangan, ritmik sederhana, dan kebersihan diri',
  },
  {
    id: 'kelas-3',
    label: 'Kelas III · Fase B',
    shortLabel: 'Kls III · B',
    kelas: 'III',
    fase: 'B',
    ageRange: '8–9 tahun',
    focusSummary: 'Kombinasi pola gerak dasar, permainan modifikasi beregu, kebugaran ringan, dan sportivitas',
  },
  {
    id: 'kelas-4',
    label: 'Kelas IV · Fase B',
    shortLabel: 'Kls IV · B',
    kelas: 'IV',
    fase: 'B',
    ageRange: '9–10 tahun',
    focusSummary: 'Pengembangan kombinasi gerak dasar dalam permainan invasi, net, lapangan sederhana, dan kebugaran jasmani',
  },
  {
    id: 'kelas-5',
    label: 'Kelas V · Fase C',
    shortLabel: 'Kls V · C',
    kelas: 'V',
    fase: 'C',
    ageRange: '10–11 tahun',
    focusSummary: 'Modifikasi gerak spesifik cabang olahraga, kerja sama tim, latihan kebugaran jasmani, dan pola hidup sehat',
  },
  {
    id: 'kelas-6',
    label: 'Kelas VI · Fase C',
    shortLabel: 'Kls VI · C',
    kelas: 'VI',
    fase: 'C',
    ageRange: '11–12 tahun',
    focusSummary: 'Penerapan gerak spesifik olahraga, strategi permainan sederhana, kebugaran jasmani, dan kesehatan reproduksi/gaya hidup aktif',
  },
];

export type TaskCategory = 'perangkat' | 'asesmen' | 'administrasi' | 'permainan';

export type WorkspaceTab = 'chat' | 'generator' | 'cp' | 'arsip';

export interface CpDocument {
  id: string;
  name: string;
  fase: FaseId;
  mimeType: string;
  size: number;
  uploadedAt: string;
  active: boolean;
  /** Plain text content if text/markdown file */
  textContent?: string;
  /** Base64 payload (without data:... prefix) for PDF or image files */
  base64Data?: string;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  textContent?: string;
  base64Data?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  attachments?: ChatAttachment[];
  classContext?: string;
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  classId: string;
  messages: ChatMessage[];
}

export interface SavedDocument {
  id: string;
  title: string;
  category: TaskCategory;
  kelasLabel: string;
  content: string;
  createdAt: string;
  includeKop: boolean;
}

export interface SchoolContextConfig {
  sekolah: string;
  kabupaten: string;
  dinas: string;
  tahunPelajaran: string;
  kurikulum: string;
  pendekatan: string;
  namaGuru: string;
  nipGuru: string;
  namaKepalaSekolah: string;
  nipKepalaSekolah: string;
}

export const DEFAULT_SCHOOL_CONTEXT: SchoolContextConfig = {
  sekolah: 'SD Negeri Kalimantong',
  kabupaten: 'Kabupaten Sumbawa Barat',
  dinas: 'Dinas Pendidikan dan Kebudayaan',
  tahunPelajaran: '2026/2027',
  kurikulum: 'Kurikulum Merdeka',
  pendekatan: 'Pembelajaran Mendalam (Berkesadaran, Bermakna, Menggembirakan)',
  namaGuru: '',
  nipGuru: '',
  namaKepalaSekolah: '',
  nipKepalaSekolah: '',
};
