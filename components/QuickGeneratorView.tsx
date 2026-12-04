'use client';

import React, { useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { CLASS_OPTIONS, TaskCategory } from '@/lib/types';

interface QuickGeneratorViewProps {
  onGeneratePrompt: (prompt: string, classId: string) => void;
  activeCpCount: number;
  onOpenCpVault: () => void;
}

const TEACHER_CLASSES = CLASS_OPTIONS.filter((c) => c.id !== 'all');

const CATEGORY_TABS: Array<{ id: TaskCategory; label: string }> = [
  { id: 'perangkat', label: 'Perangkat Ajar' },
  { id: 'asesmen', label: 'Asesmen & Rubrik' },
  { id: 'administrasi', label: 'Administrasi' },
  { id: 'permainan', label: 'Ide Permainan & Alat' },
];

export default function QuickGeneratorView({
  onGeneratePrompt,
  activeCpCount,
  onOpenCpVault,
}: QuickGeneratorViewProps) {
  const [category, setCategory] = useState<TaskCategory>('perangkat');
  const [classId, setClassId] = useState<string>('kelas-1');

  // Perangkat Ajar fields
  const [docType, setDocType] = useState('Modul Ajar Pembelajaran Mendalam');
  const [materi, setMateri] = useState('');
  const [pertemuan, setPertemuan] = useState('2 pertemuan (masing-masing 3 JP × 35 menit)');
  const [catatanTambahan, setCatatanTambahan] = useState('');

  // Asesmen fields
  const [asesmenType, setAsesmenType] = useState(
    'Paket Lengkap (Kisi-kisi, Soal, Kunci Jawaban & Rubrik)'
  );
  const [materiAsesmen, setMateriAsesmen] = useState('');
  const [jumlahSoal, setJumlahSoal] = useState('10 Pilihan Ganda dan 5 Uraian');
  const [aspekNilai, setAspekNilai] = useState('Pengetahuan, Keterampilan Gerak, dan Sikap');

  // Administrasi fields
  const [adminType, setAdminType] = useState('Jurnal Mengajar Harian PJOK');
  const [perihalAdmin, setPerihalAdmin] = useState('');
  const [rincianAdmin, setRincianAdmin] = useState('');

  // Permainan fields
  const [materiPermainan, setMateriPermainan] = useState('');
  const [kondisiLapangan, setKondisiLapangan] = useState(
    'Halaman sekolah sederhana (tanah/semen terbatas)'
  );
  const [alatTersedia, setAlatTersedia] = useState(
    'Bola plastik terbatas, tali rafia, botol air mineral bekas, kapur tulis'
  );
  const [jumlahSiswa, setJumlahSiswa] = useState('24 siswa');

  const selectedClass =
    TEACHER_CLASSES.find((c) => c.id === classId) ?? TEACHER_CLASSES[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let prompt = '';

    if (category === 'perangkat') {
      const topic = materi.trim() || 'Gerak dasar lokomotor';
      prompt = `Susun ${docType} mata pelajaran PJOK untuk Kelas ${selectedClass.kelas} (Fase ${selectedClass.fase}, usia ${selectedClass.ageRange}) di SD Negeri Kalimantong Tahun Pelajaran 2026/2027.
- Materi / Topik: ${topic}
- Alokasi Waktu: ${pertemuan}
- Pendekatan: Kurikulum Merdeka dengan Pembelajaran Mendalam (berkesadaran, bermakna, menggembirakan).
${catatanTambahan.trim() ? `- Catatan tambahan: ${catatanTambahan.trim()}` : ''}
Format rapi siap pakai dengan tabel untuk langkah kegiatan/ATP, sertakan catatan keselamatan siswa, serta ikuti aturan CP resmi (jangan mengarang teks CP bila dokumen CP belum terlampir).`;
    } else if (category === 'asesmen') {
      const topic = materiAsesmen.trim() || 'Kombinasi pola gerak dasar dalam permainan';
      prompt = `Buatkan ${asesmenType} mata pelajaran PJOK untuk Kelas ${selectedClass.kelas} (Fase ${selectedClass.fase}) SD Negeri Kalimantong Tahun Pelajaran 2026/2027.
- Materi yang dinilai: ${topic}
- Cakupan penilaian: ${aspekNilai}
- Format soal/instrumen: ${jumlahSoal}
- Sertakan identitas kop asesmen resmi (Pemerintah Kabupaten Sumbawa Barat, Dinas Pendidikan dan Kebudayaan, SD Negeri Kalimantong), tabel kisi-kisi, kunci jawaban/pedoman penskoran, serta rubrik skala 1–4 yang rapi dan siap cetak.`;
    } else if (category === 'administrasi') {
      const subject = perihalAdmin.trim() || 'Kegiatan Pembelajaran PJOK Semester Ganjil';
      prompt = `Bantu saya menyusun dokumen administrasi sekolah berupa ${adminType} untuk guru PJOK SD Negeri Kalimantong, Kab. Sumbawa Barat Tahun Pelajaran 2026/2027.
- Fokus Kelas: Kelas ${selectedClass.kelas} (Fase ${selectedClass.fase})
- Judul / Perihal: ${subject}
${rincianAdmin.trim() ? `- Rincian isi yang perlu dimasukkan: ${rincianAdmin.trim()}` : ''}
Format rapi menggunakan tabel siap pakai (jika berbentuk jurnal/rekap/laporan) atau format surat dinas resmi sesuai kop SD Negeri Kalimantong.`;
    } else {
      const topic = materiPermainan.trim() || 'Gerak lokomotor dan manipulatif';
      prompt = `Berikan 3 ide permainan PJOK yang menggembirakan, aman, dan sesuai perkembangan usia untuk Kelas ${selectedClass.kelas} (Fase ${selectedClass.fase}, usia ${selectedClass.ageRange}).
- Materi gerak: ${topic}
- Kondisi lapangan: ${kondisiLapangan}
- Alat sederhana yang tersedia: ${alatTersedia}
- Perkiraan jumlah siswa: ${jumlahSiswa}
Sajikan dalam format rapi mencakup: nama permainan, tujuan gerak, alat sederhana & cara modifikasi, aturan main singkat, variasi jika siswa lelah/cuaca panas, serta catatan keselamatan wajib.`;
    }

    onGeneratePrompt(prompt, classId);
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-50 px-4 sm:px-8 py-6">
      <div className="mx-auto max-w-3xl space-y-6 pb-8">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-950">
            Generator Cepat Perangkat & Administrasi PJOK
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Isi rincian singkat di bawah ini agar JARVIS langsung menyusun draf rapi siap cetak sesuai
            fase perkembangan siswa SD Negeri Kalimantong.
          </p>
        </div>

        {/* Category Segmented Tabs */}
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
          role="tablist"
          aria-label="Pilih kategori tugas"
        >
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(tab.id)}
                className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Main Form Surface */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
        >
          {/* Shared Class Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-900 mb-2">
              Kelas & Fase Siswa
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {TEACHER_CLASSES.map((cls) => {
                const active = classId === cls.id;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => setClassId(cls.id)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-700 bg-emerald-50/50 text-slate-950'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-display text-xs font-semibold">Kelas {cls.kelas}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      Fase {cls.fase} · {cls.ageRange}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-500">{selectedClass.focusSummary}</p>
          </div>

          <hr className="border-slate-100" />

          {category === 'perangkat' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="gen-doc-type" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Jenis Perangkat Ajar
                </label>
                <select
                  id="gen-doc-type"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                >
                  <option>Modul Ajar Pembelajaran Mendalam</option>
                  <option>TP (Tujuan Pembelajaran) & ATP (Alur Tujuan Pembelajaran)</option>
                  <option>LKPD (Lembar Kerja Peserta Didik)</option>
                  <option>Paket Lengkap (TP, ATP, Modul Ajar & LKPD)</option>
                </select>
              </div>

              <div>
                <label htmlFor="gen-materi" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Materi / Topik PJOK
                </label>
                <input
                  id="gen-materi"
                  type="text"
                  required
                  value={materi}
                  onChange={(e) => setMateri(e.target.value)}
                  placeholder="Contoh: Variasi gerak lokomotor (berjalan, berlari, melompat)"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="gen-pertemuan" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Jumlah Pertemuan & Alokasi Waktu
                </label>
                <input
                  id="gen-pertemuan"
                  type="text"
                  value={pertemuan}
                  onChange={(e) => setPertemuan(e.target.value)}
                  placeholder="Contoh: 2 pertemuan (masing-masing 3 JP × 35 menit)"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="gen-notes" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Catatan Khusus (Opsional)
                </label>
                <textarea
                  id="gen-notes"
                  rows={2}
                  value={catatanTambahan}
                  onChange={(e) => setCatatanTambahan(e.target.value)}
                  placeholder="Misal: Lapangan berpasir/terbatas, sertakan diferensiasi untuk siswa pemula."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          {category === 'asesmen' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="gen-asesmen-type" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Jenis Instrumen Asesmen
                </label>
                <select
                  id="gen-asesmen-type"
                  value={asesmenType}
                  onChange={(e) => setAsesmenType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                >
                  <option>Paket Lengkap (Kisi-kisi, Soal, Kunci Jawaban & Rubrik)</option>
                  <option>Rubrik Penilaian Keterampilan Gerak & Sikap</option>
                  <option>Lembar Observasi Praktik Lapangan</option>
                  <option>Soal Sumatif Tengah / Akhir Semester + Kunci Jawaban</option>
                </select>
              </div>

              <div>
                <label htmlFor="gen-materi-asesmen" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Materi yang Dinilai
                </label>
                <input
                  id="gen-materi-asesmen"
                  type="text"
                  required
                  value={materiAsesmen}
                  onChange={(e) => setMateriAsesmen(e.target.value)}
                  placeholder="Contoh: Permainan invasi bola tangan modifikasi / Kebugaran jasmani"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gen-aspek" className="block text-xs font-semibold text-slate-900 mb-1.5">
                    Aspek Penilaian
                  </label>
                  <input
                    id="gen-aspek"
                    type="text"
                    value={aspekNilai}
                    onChange={(e) => setAspekNilai(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gen-jumlah" className="block text-xs font-semibold text-slate-900 mb-1.5">
                    Bentuk & Jumlah Soal / Indikator
                  </label>
                  <input
                    id="gen-jumlah"
                    type="text"
                    value={jumlahSoal}
                    onChange={(e) => setJumlahSoal(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {category === 'administrasi' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="gen-admin-type" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Jenis Dokumen Administrasi
                </label>
                <select
                  id="gen-admin-type"
                  value={adminType}
                  onChange={(e) => setAdminType(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                >
                  <option>Jurnal Mengajar Harian PJOK</option>
                  <option>Rekap Nilai Pengetahuan, Keterampilan & Sikap</option>
                  <option>Surat Pemberitahuan / Izin Orang Tua (Kegiatan Olahraga)</option>
                  <option>Laporan Kegiatan Ekstrakurikuler / Lomba Olahraga</option>
                </select>
              </div>

              <div>
                <label htmlFor="gen-perihal" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Judul / Perihal Dokumen
                </label>
                <input
                  id="gen-perihal"
                  type="text"
                  required
                  value={perihalAdmin}
                  onChange={(e) => setPerihalAdmin(e.target.value)}
                  placeholder="Contoh: Pemberitahuan Kegiatan Senam Pagi Bersama & Jalan Sehat"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="gen-rincian" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Rincian Tanggal, Tempat, atau Data Utama (Opsional)
                </label>
                <textarea
                  id="gen-rincian"
                  rows={3}
                  value={rincianAdmin}
                  onChange={(e) => setRincianAdmin(e.target.value)}
                  placeholder="Tuliskan hari/tanggal, jumlah siswa, atau poin penting yang ingin dicantumkan."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          {category === 'permainan' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="gen-materi-main" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Materi Gerak / Tujuan Aktivitas
                </label>
                <input
                  id="gen-materi-main"
                  type="text"
                  required
                  value={materiPermainan}
                  onChange={(e) => setMateriPermainan(e.target.value)}
                  placeholder="Contoh: Keseimbangan statis & dinamis, atau melempar-menangkap bola"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gen-lapangan" className="block text-xs font-semibold text-slate-900 mb-1.5">
                    Kondisi Lapangan Sekolah
                  </label>
                  <input
                    id="gen-lapangan"
                    type="text"
                    value={kondisiLapangan}
                    onChange={(e) => setKondisiLapangan(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gen-siswa" className="block text-xs font-semibold text-slate-900 mb-1.5">
                    Perkiraan Jumlah Siswa
                  </label>
                  <input
                    id="gen-siswa"
                    type="text"
                    value={jumlahSiswa}
                    onChange={(e) => setJumlahSiswa(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="gen-alat" className="block text-xs font-semibold text-slate-900 mb-1.5">
                  Alat Sederhana yang Tersedia di Sekolah
                </label>
                <textarea
                  id="gen-alat"
                  rows={2}
                  value={alatTersedia}
                  onChange={(e) => setAlatTersedia(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Footer Bar with Safety & CP Context */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
              <span>
                Otomatis menyertakan panduan keselamatan siswa ·{' '}
                <button
                  type="button"
                  onClick={onOpenCpVault}
                  className="underline underline-offset-2 hover:text-emerald-700 cursor-pointer"
                >
                  {activeCpCount > 0 ? `${activeCpCount} CP resmi aktif` : 'Belum ada CP terunggah'}
                </button>
              </span>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Susun bersama JARVIS
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
