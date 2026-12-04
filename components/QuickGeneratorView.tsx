'use client';

import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, FileDown } from 'lucide-react';
import { CLASS_OPTIONS, TaskCategory } from '@/lib/types';
import { DPL_OPTIONS } from '@/lib/jarvis-prompt';

interface QuickGeneratorViewProps {
  initialCategory?: TaskCategory;
  initialDocType?: string;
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

const INPUT_CLASS =
  'w-full rounded-lg border border-white/15 bg-[#091228] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none focus:ring-1 focus:ring-cyan-400/20';

export default function QuickGeneratorView({
  initialCategory = 'perangkat',
  initialDocType = 'Modul Ajar Pembelajaran Mendalam',
  onGeneratePrompt,
  activeCpCount,
  onOpenCpVault,
}: QuickGeneratorViewProps) {
  const [category, setCategory] = useState<TaskCategory>(initialCategory);
  const [classId, setClassId] = useState<string>('kelas-1');

  // Perangkat Ajar fields
  const [docType, setDocType] = useState(initialDocType);
  const [semester, setSemester] = useState('Semester I (Ganjil)');
  const [materi, setMateri] = useState('');
  const [pertemuan, setPertemuan] = useState('2 Pertemuan × 3 JP × 35 Menit');
  const [selectedDpls, setSelectedDpls] = useState<string[]>(['DPL5', 'DPL6', 'DPL7']);
  const [includeFullLampiran, setIncludeFullLampiran] = useState(true);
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

  const toggleDpl = (id: string) => {
    setSelectedDpls((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const isModulAjarType =
    docType === 'Modul Ajar Pembelajaran Mendalam' ||
    docType === 'Paket Lengkap (TP, ATP, Modul Ajar & LKPD)';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let prompt = '';

    if (category === 'perangkat') {
      const topic = materi.trim() || 'Gerak dasar lokomotor';
      const dplNames = DPL_OPTIONS.filter((d) => selectedDpls.includes(d.id))
        .map((d) => d.label)
        .join(', ');

      prompt = `Susun ${docType} mata pelajaran PJOK untuk Kelas ${selectedClass.kelas} / Fase ${selectedClass.fase} (usia ${selectedClass.ageRange}) di SD Negeri Kalimantong Tahun Pelajaran 2026/2027.
- Semester: ${semester}
- Topik / Materi: ${topic}
- Alokasi Waktu: ${pertemuan}
- Dimensi Profil Lulusan yang ditargetkan (tandai ☑): ${dplNames || 'DPL5 Kolaborasi, DPL6 Kemandirian, DPL7 Kesehatan'}
- Pendekatan: Kurikulum Merdeka dengan Pembelajaran Mendalam (berkesadaran, bermakna, menggembirakan).
${isModulAjarType ? `- Format WAJIB: Gunakan format baku PERENCANAAN PEMBELAJARAN MENDALAM (Template Versi 2): Identitas, A. Identifikasi, B. Desain Pembelajaran, C. Pengalaman Belajar (Awal, Inti: Memahami/Mengaplikasi/Merefleksi, Penutup), D. Asesmen Pembelajaran${includeFullLampiran ? ', serta LAMPIRAN LENGKAP (A. Asesmen Diagnostik Non-Kognitif, Formatif + Rubrik 5–1, Sikap Spiritual & Sosial SL/SR/KD/TP, Pengetahuan LKPD + Pedoman Skor 4–1, Keterampilan Unjuk Kerja PJOK + Pedoman Skor 4–1; B. Pengayaan & Remedial; C. Refleksi Guru & Peserta Didik).' : '.'}` : ''}
${catatanTambahan.trim() ? `- Catatan tambahan: ${catatanTambahan.trim()}` : ''}
Sertakan catatan keselamatan siswa dan ikuti aturan CP resmi (jangan mengarang teks CP bila dokumen CP belum terlampir).`;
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
    <div className="h-full overflow-y-auto rounded-2xl jarvis-glass px-4 sm:px-6 py-6">
      <div className="mx-auto max-w-3xl space-y-5 pb-6">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-white">
            Generator Cepat Perangkat &amp; Administrasi PJOK
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Isi rincian singkat di bawah agar JARVIS menyusun draf rapi siap cetak sesuai fase siswa
            SD Negeri Kalimantong.
          </p>
        </div>

        {/* Category Segmented Tabs */}
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0A1328] p-1"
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
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500/30 to-indigo-500/30 text-white border border-cyan-400/35'
                    : 'text-slate-400 hover:text-slate-200 border border-transparent'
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
          className="rounded-xl border border-white/10 bg-[#0B152D]/85 p-5 sm:p-6 space-y-5"
        >
          {/* Shared Class Selector */}
          <div>
            <label className="block text-xs font-semibold text-cyan-200 mb-2">
              Kelas &amp; Fase Siswa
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
                        ? 'border-cyan-400/60 bg-cyan-500/15 text-white shadow-[0_0_16px_rgba(34,211,238,0.14)]'
                        : 'border-white/10 bg-[#081022] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <div className="font-display text-xs font-semibold">Kelas {cls.kelas}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                      Fase {cls.fase} · {cls.ageRange}
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-400">{selectedClass.focusSummary}</p>
          </div>

          <hr className="border-white/10" />

          {category === 'perangkat' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gen-doc-type" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Jenis Perangkat Ajar
                  </label>
                  <select
                    id="gen-doc-type"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option>Modul Ajar Pembelajaran Mendalam</option>
                    <option>TP (Tujuan Pembelajaran) &amp; ATP (Alur Tujuan Pembelajaran)</option>
                    <option>LKPD (Lembar Kerja Peserta Didik)</option>
                    <option>Paket Lengkap (TP, ATP, Modul Ajar &amp; LKPD)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="gen-semester" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Semester
                  </label>
                  <select
                    id="gen-semester"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className={INPUT_CLASS}
                  >
                    <option>Semester I (Ganjil)</option>
                    <option>Semester II (Genap)</option>
                  </select>
                </div>
              </div>

              {isModulAjarType && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-cyan-400/20 bg-cyan-500/10 px-3.5 py-2.5 text-xs text-cyan-100">
                  <span>
                    Format aktif: <strong className="text-white">Perencanaan Pembelajaran Mendalam (Template Versi 2)</strong>
                  </span>
                  <a
                    href="/assets/aistudio/TEMPLATE_VERSI_2_MODUL_AJAR_PEMBELAJARAN_MENDALAM.docx_3e124416.pdf"
                    download="Template-Modul-Ajar-Pembelajaran-Mendalam-v2.pdf"
                    className="inline-flex items-center gap-1 font-medium text-cyan-300 hover:underline whitespace-nowrap shrink-0"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Unduh Contoh Template
                  </a>
                </div>
              )}

              <div>
                <label htmlFor="gen-materi" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Topik / Materi PJOK
                </label>
                <input
                  id="gen-materi"
                  type="text"
                  required
                  value={materi}
                  onChange={(e) => setMateri(e.target.value)}
                  placeholder="Contoh: Variasi gerak lokomotor (berjalan, berlari, melompat)"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="gen-pertemuan" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Alokasi Waktu &amp; Jumlah Pertemuan
                </label>
                <input
                  id="gen-pertemuan"
                  type="text"
                  value={pertemuan}
                  onChange={(e) => setPertemuan(e.target.value)}
                  placeholder="Contoh: 2 Pertemuan × 3 JP × 35 Menit"
                  className={INPUT_CLASS}
                />
              </div>

              {isModulAjarType && (
                <>
                  <div>
                    <span className="block text-xs font-semibold text-slate-200 mb-2">
                      Dimensi Profil Lulusan (DPL)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {DPL_OPTIONS.map((dpl) => {
                        const checked = selectedDpls.includes(dpl.id);
                        return (
                          <label
                            key={dpl.id}
                            className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                              checked
                                ? 'border-cyan-400/50 bg-cyan-500/15 text-white'
                                : 'border-white/10 bg-[#081022] text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleDpl(dpl.id)}
                              className="mt-0.5 h-3.5 w-3.5 rounded border-slate-500 bg-slate-900 text-cyan-500 focus:ring-cyan-400"
                            />
                            <span className="leading-snug">{dpl.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={includeFullLampiran}
                      onChange={(e) => setIncludeFullLampiran(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-500 bg-slate-900 text-cyan-500 focus:ring-cyan-400"
                    />
                    <span className="text-xs text-slate-300 leading-snug">
                      Sertakan Lampiran Lengkap (Asesmen Diagnostik Non-Kognitif, Formatif &amp; Rubrik 5–1, Sikap Spiritual &amp; Sosial, Pengetahuan LKPD, Keterampilan Unjuk Kerja, Remedial/Pengayaan, dan Refleksi)
                    </span>
                  </label>
                </>
              )}

              <div>
                <label htmlFor="gen-notes" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Catatan Khusus (Opsional)
                </label>
                <textarea
                  id="gen-notes"
                  rows={2}
                  value={catatanTambahan}
                  onChange={(e) => setCatatanTambahan(e.target.value)}
                  placeholder="Misal: Lapangan berpasir/terbatas, sertakan diferensiasi untuk siswa pemula."
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}

          {category === 'asesmen' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="gen-asesmen-type" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Jenis Instrumen Asesmen
                </label>
                <select
                  id="gen-asesmen-type"
                  value={asesmenType}
                  onChange={(e) => setAsesmenType(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option>Paket Lengkap (Kisi-kisi, Soal, Kunci Jawaban &amp; Rubrik)</option>
                  <option>Rubrik Penilaian Keterampilan Gerak &amp; Sikap</option>
                  <option>Lembar Observasi Praktik Lapangan</option>
                  <option>Soal Sumatif Tengah / Akhir Semester + Kunci Jawaban</option>
                </select>
              </div>

              <div>
                <label htmlFor="gen-materi-asesmen" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Materi yang Dinilai
                </label>
                <input
                  id="gen-materi-asesmen"
                  type="text"
                  required
                  value={materiAsesmen}
                  onChange={(e) => setMateriAsesmen(e.target.value)}
                  placeholder="Contoh: Permainan invasi bola tangan modifikasi / Kebugaran jasmani"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gen-aspek" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Aspek Penilaian
                  </label>
                  <input
                    id="gen-aspek"
                    type="text"
                    value={aspekNilai}
                    onChange={(e) => setAspekNilai(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="gen-jumlah" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Bentuk &amp; Jumlah Soal / Indikator
                  </label>
                  <input
                    id="gen-jumlah"
                    type="text"
                    value={jumlahSoal}
                    onChange={(e) => setJumlahSoal(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </div>
          )}

          {category === 'administrasi' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="gen-admin-type" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Jenis Dokumen Administrasi
                </label>
                <select
                  id="gen-admin-type"
                  value={adminType}
                  onChange={(e) => setAdminType(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option>Jurnal Mengajar Harian PJOK</option>
                  <option>Rekap Nilai Pengetahuan, Keterampilan &amp; Sikap</option>
                  <option>Surat Pemberitahuan / Izin Orang Tua (Kegiatan Olahraga)</option>
                  <option>Laporan Kegiatan Ekstrakurikuler / Lomba Olahraga</option>
                </select>
              </div>

              <div>
                <label htmlFor="gen-perihal" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Judul / Perihal Dokumen
                </label>
                <input
                  id="gen-perihal"
                  type="text"
                  required
                  value={perihalAdmin}
                  onChange={(e) => setPerihalAdmin(e.target.value)}
                  placeholder="Contoh: Pemberitahuan Kegiatan Senam Pagi Bersama & Jalan Sehat"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="gen-rincian" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Rincian Tanggal, Tempat, atau Data Utama (Opsional)
                </label>
                <textarea
                  id="gen-rincian"
                  rows={3}
                  value={rincianAdmin}
                  onChange={(e) => setRincianAdmin(e.target.value)}
                  placeholder="Tuliskan hari/tanggal, jumlah siswa, atau poin penting yang ingin dicantumkan."
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}

          {category === 'permainan' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="gen-materi-main" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Materi Gerak / Tujuan Aktivitas
                </label>
                <input
                  id="gen-materi-main"
                  type="text"
                  required
                  value={materiPermainan}
                  onChange={(e) => setMateriPermainan(e.target.value)}
                  placeholder="Contoh: Keseimbangan statis & dinamis, atau melempar-menangkap bola"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gen-lapangan" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Kondisi Lapangan Sekolah
                  </label>
                  <input
                    id="gen-lapangan"
                    type="text"
                    value={kondisiLapangan}
                    onChange={(e) => setKondisiLapangan(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="gen-siswa" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Perkiraan Jumlah Siswa
                  </label>
                  <input
                    id="gen-siswa"
                    type="text"
                    value={jumlahSiswa}
                    onChange={(e) => setJumlahSiswa(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="gen-alat" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Alat Sederhana yang Tersedia di Sekolah
                </label>
                <textarea
                  id="gen-alat"
                  rows={2}
                  value={alatTersedia}
                  onChange={(e) => setAlatTersedia(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>
          )}

          {/* Footer Bar with Safety & CP Context */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0" />
              <span>
                Otomatis menyertakan panduan keselamatan siswa ·{' '}
                <button
                  type="button"
                  onClick={onOpenCpVault}
                  className="text-cyan-300 underline underline-offset-2 hover:text-cyan-200 cursor-pointer"
                >
                  {activeCpCount > 0 ? `${activeCpCount} CP resmi aktif` : 'Belum ada CP terunggah'}
                </button>
              </span>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(34,211,238,0.28)] hover:from-cyan-400 hover:to-indigo-400 transition-all whitespace-nowrap shrink-0 cursor-pointer"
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
