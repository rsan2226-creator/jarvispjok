export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

const TEXT_EXTENSIONS = ['.txt', '.md', '.csv'];
const SUPPORTED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/markdown',
  'text/csv',
]);

export interface ParsedUploadFile {
  name: string;
  mimeType: string;
  size: number;
  textContent?: string;
  base64Data?: string;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function parseUploadedFile(file: File): Promise<ParsedUploadFile> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(
      `Ukuran file "${file.name}" melebihi batas 4 MB. Mohon kompres atau potong halaman CP yang diperlukan.`
    );
  }

  const lowerName = file.name.toLowerCase();
  const isTextByExt = TEXT_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const inferredMime =
    file.type || (isTextByExt ? 'text/plain' : 'application/octet-stream');

  if (!isTextByExt && !SUPPORTED_MIME_TYPES.has(inferredMime)) {
    throw new Error(
      `Format file "${file.name}" belum didukung. Gunakan PDF, gambar (PNG/JPG/WEBP), atau teks (.txt/.md).`
    );
  }

  if (isTextByExt || inferredMime.startsWith('text/')) {
    const textContent = await file.text();
    return {
      name: file.name,
      mimeType: 'text/plain',
      size: file.size,
      textContent,
    };
  }

  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Gagal membaca berkas.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas.'));
    reader.readAsDataURL(file);
  });

  return {
    name: file.name,
    mimeType: inferredMime,
    size: file.size,
    base64Data,
  };
}
