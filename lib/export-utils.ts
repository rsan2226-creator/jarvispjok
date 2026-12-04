import { SchoolContextConfig } from './types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatInlineMarkdown(text: string): string {
  let out = escapeHtml(text);
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*(.+?)\*/g, '<em>$1</em>');
  out = out.replace(/`(.+?)`/g, '<code>$1</code>');
  return out;
}

/**
 * Converts Markdown (including GFM tables, headings, and lists) into clean HTML
 * specifically styled for Microsoft Word (.doc) export and A4 printing.
 */
export function markdownToPrintHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      htmlParts.push('<hr style="border:0;border-top:1px solid #cbd5e1;margin:14px 0;" />');
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const rawHeadingText = headingMatch[2].trim();
      const content = formatInlineMarkdown(rawHeadingText);
      const isTemplateSectionBand =
        level >= 2 &&
        /^(IDENTITAS|A\.\s*Identifikasi|B\.\s*Desain Pembelajaran|C\.\s*Pengalaman Belajar|D\.\s*Asesmen Pembelajaran)/i.test(
          rawHeadingText
        );

      if (isTemplateSectionBand) {
        htmlParts.push(
          `<div style="background:#facc15;border:1px solid #0f172a;padding:5px 10px;font-size:11pt;font-weight:700;margin:14px 0 0;color:#0f172a;">${content}</div>`
        );
      } else {
        const sizes: Record<number, string> = {
          1: '14pt',
          2: '12.5pt',
          3: '11.5pt',
          4: '11pt',
        };
        const align =
          level === 1 && /PERENCANAAN PEMBELAJARAN MENDALAM/i.test(rawHeadingText)
            ? 'text-align:center;'
            : '';
        htmlParts.push(
          `<h${level} style="font-size:${sizes[level]};font-weight:700;margin:14px 0 6px;color:#0f172a;${align}">${content}</h${level}>`
        );
      }
      i++;
      continue;
    }

    // Markdown Table
    if (
      trimmed.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const parseRow = (rowStr: string) =>
        rowStr
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(line);
      i += 2; // skip header & separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|')) {
        rows.push(parseRow(lines[i]));
        i++;
      }

      const thead = `<thead><tr>${headers
        .map(
          (h) =>
            `<th style="border:1px solid #475569;background:#f1f5f9;padding:6px 8px;text-align:left;font-weight:700;font-size:10pt;">${formatInlineMarkdown(h)}</th>`
        )
        .join('')}</tr></thead>`;
      const tbody = `<tbody>${rows
        .map(
          (r) =>
            `<tr>${r
              .map(
                (cell) =>
                  `<td style="border:1px solid #64748b;padding:6px 8px;vertical-align:top;font-size:10pt;">${formatInlineMarkdown(cell)}</td>`
              )
              .join('')}</tr>`
        )
        .join('')}</tbody>`;

      htmlParts.push(
        `<table style="width:100%;border-collapse:collapse;margin:10px 0 14px;">${thead}${tbody}</table>`
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(
          `<li style="margin:3px 0;">${formatInlineMarkdown(
            lines[i].replace(/^\s*[-*+]\s+/, '')
          )}</li>`
        );
        i++;
      }
      htmlParts.push(`<ul style="margin:6px 0 10px 20px;padding:0;">${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(
          `<li style="margin:3px 0;">${formatInlineMarkdown(
            lines[i].replace(/^\s*\d+\.\s+/, '')
          )}</li>`
        );
        i++;
      }
      htmlParts.push(`<ol style="margin:6px 0 10px 20px;padding:0;">${items.join('')}</ol>`);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(formatInlineMarkdown(lines[i].trim().replace(/^>\s?/, '')));
        i++;
      }
      htmlParts.push(
        `<div style="background:#f8fafc;border:1px solid #cbd5e1;padding:8px 12px;margin:10px 0;font-size:10.5pt;">${quoteLines.join('<br/>')}</div>`
      );
      continue;
    }

    // Normal paragraph
    const paraLines: string[] = [formatInlineMarkdown(trimmed)];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s|[-*+]\s|\d+\.\s|>|[-*_]{3,}$)/.test(lines[i].trim()) &&
      !(lines[i].includes('|') && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1]))
    ) {
      paraLines.push(formatInlineMarkdown(lines[i].trim()));
      i++;
    }
    htmlParts.push(`<p style="margin:6px 0;line-height:1.55;">${paraLines.join('<br/>')}</p>`);
  }

  return htmlParts.join('\n');
}

export function downloadWordDocument(options: {
  title: string;
  markdown: string;
  includeKop: boolean;
  includeSignature: boolean;
  school: SchoolContextConfig;
}) {
  const { title, markdown, includeKop, includeSignature, school } = options;

  const kopHtml = includeKop
    ? `
    <div style="text-align:center;border-bottom:3px double #0f172a;padding-bottom:10px;margin-bottom:18px;">
      <div style="font-size:12pt;font-weight:700;letter-spacing:0.5px;">PEMERINTAH ${escapeHtml(school.kabupaten.toUpperCase())}</div>
      <div style="font-size:12pt;font-weight:700;letter-spacing:0.5px;">${escapeHtml(school.dinas.toUpperCase())}</div>
      <div style="font-size:14pt;font-weight:800;margin-top:2px;">${escapeHtml(school.sekolah.toUpperCase())}</div>
      <div style="font-size:9.5pt;color:#334155;margin-top:3px;">Tahun Pelajaran ${escapeHtml(school.tahunPelajaran)} &middot; Mata Pelajaran Pendidikan Jasmani, Olahraga, dan Kesehatan (PJOK)</div>
    </div>`
    : '';

  const today = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const signatureHtml = includeSignature
    ? `
    <table style="width:100%;border:none;margin-top:36px;page-break-inside:avoid;">
      <tr>
        <td style="width:50%;text-align:center;border:none;vertical-align:top;">
          <div>Mengetahui,</div>
          <div>Kepala ${escapeHtml(school.sekolah)}</div>
          <div style="height:64px;"></div>
          <div style="font-weight:700;text-decoration:underline;">${escapeHtml(school.namaKepalaSekolah || '( ........................................ )')}</div>
          <div style="font-size:9.5pt;">NIP. ${escapeHtml(school.nipKepalaSekolah || '........................................')}</div>
        </td>
        <td style="width:50%;text-align:center;border:none;vertical-align:top;">
          <div>Kalimantong, ${escapeHtml(today)}</div>
          <div>Guru Mata Pelajaran PJOK</div>
          <div style="height:64px;"></div>
          <div style="font-weight:700;text-decoration:underline;">${escapeHtml(school.namaGuru || '( ........................................ )')}</div>
          <div style="font-size:9.5pt;">NIP. ${escapeHtml(school.nipGuru || '........................................')}</div>
        </td>
      </tr>
    </table>`
    : '';

  const bodyHtml = markdownToPrintHtml(markdown);

  const docHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4; margin: 2cm; }
    body { font-family: "Calibri", "Arial", sans-serif; font-size: 11pt; color: #0f172a; line-height: 1.5; }
    table { border-collapse: collapse; width: 100%; }
  </style>
</head>
<body>
  ${kopHtml}
  ${bodyHtml}
  ${signatureHtml}
</body>
</html>`;

  const blob = new Blob(['\ufeff', docHtml], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const safeName = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'dokumen-jarvis-pjok'}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
