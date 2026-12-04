'use client';

import React, { useRef, useState } from 'react';
import { Upload, FileText, Trash2, CheckCircle2, Circle, Plus, AlertCircle } from 'lucide-react';
import { CpDocument, FaseId } from '@/lib/types';
import { formatFileSize, parseUploadedFile } from '@/lib/file-utils';

interface CpVaultViewProps {
  documents: CpDocument[];
  onAddDocument: (doc: CpDocument) => void;
  onToggleActive: (id: string) => void;
  onDeleteDocument: (id: string) => void;
}

const FASE_CHOICES: Array<{ id: FaseId; label: string }> = [
  { id: 'ALL', label: 'Semua Fase (A, B, C · Kelas I–VI)' },
  { id: 'A', label: 'Fase A (Kelas I & II)' },
  { id: 'B', label: 'Fase B (Kelas III & IV)' },
  { id: 'C', label: 'Fase C (Kelas V & VI)' },
];

export default function CpVaultView({
  documents,
  onAddDocument,
  onToggleActive,
  onDeleteDocument,
}: CpVaultViewProps) {
  const [selectedFase, setSelectedFase] = useState<FaseId>('ALL');
  const [error, setError] = useState<string | null>(null);
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualText, setManualText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);

    for (const file of Array.from(files)) {
      try {
        const parsed = await parseUploadedFile(file);
        onAddDocument({
          id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: parsed.name,
          fase: selectedFase,
          mimeType: parsed.mimeType,
          size: parsed.size,
          uploadedAt: new Date().toISOString(),
          active: true,
          textContent: parsed.textContent,
          base64Data: parsed.base64Data,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal mengunggah dokumen CP.');
      }
    }

    e.target.value = '';
  };

  const handleManualSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const title =
      manualTitle.trim() ||
      `Teks CP PJOK ${selectedFase === 'ALL' ? 'Fase A/B/C' : `Fase ${selectedFase}`}`;

    onAddDocument({
      id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: `${title}.txt`,
      fase: selectedFase,
      mimeType: 'text/plain',
      size: new Blob([manualText]).size,
      uploadedAt: new Date().toISOString(),
      active: true,
      textContent: manualText.trim(),
    });

    setManualTitle('');
    setManualText('');
    setShowManualForm(false);
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-50 px-4 sm:px-8 py-6">
      <div className="mx-auto max-w-4xl space-y-6 pb-8">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-950">
            Dokumen Capaian Pembelajaran (CP) Resmi
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            JARVIS tidak akan mengarang isi Capaian Pembelajaran. Unggah dokumen CP resmi PJOK
            (PDF, foto/scan halaman, atau salinan teks) agar setiap TP, ATP, modul ajar, dan
            kisi-kisi asesmen mengacu tepat pada dokumen resmi Bapak/Ibu Guru.
          </p>
        </div>

        {/* Upload Area */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Tambah Dokumen CP Rujukan
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mendukung PDF, gambar (PNG/JPG), atau teks (.txt/.md), maksimal 4 MB per berkas.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="cp-fase-select" className="text-xs text-slate-600 whitespace-nowrap">
                Target Fase:
              </label>
              <select
                id="cp-fase-select"
                value={selectedFase}
                onChange={(e) => setSelectedFase(e.target.value as FaseId)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
              >
                {FASE_CHOICES.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.csv,image/png,image/jpeg,image/webp"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-6 text-center hover:border-emerald-700 hover:bg-emerald-50/30 transition-colors cursor-pointer"
            >
              <Upload className="h-5 w-5 text-emerald-700" />
              <span className="mt-2 text-sm font-medium text-slate-900">
                Unggah File CP (PDF / Foto / Teks)
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                Klik untuk memilih dokumen dari perangkat
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowManualForm((prev) => !prev)}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-6 text-center hover:border-emerald-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Plus className="h-5 w-5 text-slate-700" />
              <span className="mt-2 text-sm font-medium text-slate-900">
                Tempel Teks CP Secara Manual
              </span>
              <span className="mt-0.5 text-xs text-slate-500">
                Salin-tempel langsung redaksi CP resmi dari surat keputusan
              </span>
            </button>
          </div>

          {showManualForm && (
            <form onSubmit={handleManualSave} className="space-y-3 border-t border-slate-100 pt-4">
              <div>
                <label htmlFor="manual-cp-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Judul Rujukan CP
                </label>
                <input
                  id="manual-cp-title"
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Contoh: CP PJOK Fase A — BSKAP Kemendikdasmen"
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="manual-cp-text" className="block text-xs font-medium text-slate-700 mb-1">
                  Teks Capaian Pembelajaran Resmi
                </label>
                <textarea
                  id="manual-cp-text"
                  rows={5}
                  required
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder="Tempelkan redaksi lengkap CP PJOK beserta elemennya di sini..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowManualForm(false)}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-medium text-white hover:bg-emerald-800 cursor-pointer"
                >
                  Simpan Teks CP
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Uploaded Documents Table */}
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Daftar Dokumen CP Tersimpan
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {documents.filter((d) => d.active).length} aktif / {documents.length} total
            </span>
          </div>

          {documents.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <FileText className="mx-auto h-7 w-7 text-slate-300" />
              <p className="mt-3 text-sm font-medium text-slate-900">
                Belum ada dokumen CP resmi yang diunggah
              </p>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                Saat dokumen CP belum tersedia, JARVIS tetap bisa membantu menyusun draf dan akan
                mengingatkan Bapak/Ibu Guru apabila diperlukan kutipan CP resmi.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs tabular-nums">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-5 py-3 font-medium">Nama Dokumen</th>
                    <th className="px-4 py-3 font-medium">Fase</th>
                    <th className="px-4 py-3 font-medium text-right">Ukuran</th>
                    <th className="px-4 py-3 font-medium">Status Rujukan</th>
                    <th className="px-5 py-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-900 max-w-xs truncate">
                          {doc.name}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Diunggah{' '}
                          {new Date(doc.uploadedAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                        {doc.fase === 'ALL' ? 'Fase A, B, C' : `Fase ${doc.fase}`}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-600 whitespace-nowrap">
                        {formatFileSize(doc.size)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onToggleActive(doc.id)}
                          className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${
                            doc.active ? 'text-emerald-700' : 'text-slate-500'
                          }`}
                        >
                          {doc.active ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                          {doc.active ? 'Aktif dipakai' : 'Nonaktif'}
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onDeleteDocument(doc.id)}
                          aria-label={`Hapus ${doc.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
