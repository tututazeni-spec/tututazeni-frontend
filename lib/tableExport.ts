// lib/tableExport.ts
// Exporta uma tabela (cabeçalhos + linhas de texto) para CSV, Excel ou PDF,
// no browser. Fonte única para as listagens que não têm exportação própria
// no backend; Excel e PDF carregam-se só no clique (import dinâmico).

import { loadExportBranding } from '@/lib/exportBranding';
import { saveBlob } from '@/lib/download';

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';

export interface TableExportInput {
  /** Título do PDF e base do nome do ficheiro. */
  title: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
  /** Nome sem extensão; por omissão deriva do título + data. */
  filename?: string;
  /**
   * Quadros separados, cada um com as suas colunas. Só o PDF os usa: numa folha
   * A4 a tabela única (união das colunas) fica ilegível.
   */
  sections?: TableExportSection[];
}

export interface TableExportSection {
  title: string;
  headers: string[];
  rows: (string | number | null | undefined)[][];
}

const text = (v: string | number | null | undefined): string =>
  v === null || v === undefined ? '' : String(v);

// Uma célula que começa por = + - @ seria executada como fórmula no Excel.
// Um montante negativo ("-45 200,00") é um número, não uma fórmula.
const AMOUNT = /^-\d{1,3}(\u00a0\d{3})*,\d{2}( [A-Za-z]{2,3})?$/;
const safe = (v: string): string =>
  /^[=+\-@\t\r]/.test(v) && !AMOUNT.test(v) ? `'${v}` : v;

const csvCell = (v: string): string =>
  /[",\r\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

export function buildCsvText(
  headers: string[],
  rows: TableExportInput['rows'],
) {
  const lines = [headers, ...rows].map((r) =>
    r.map((c) => csvCell(safe(text(c)))).join(','),
  );
  // BOM para o Excel abrir os acentos correctamente.
  return `﻿${lines.join('\r\n')}`;
}

interface ExportLogo {
  dataUrl: string;
  width: number;
  height: number;
}

let logoCache: Promise<ExportLogo | null> | null = null;

/**
 * Logo da organização (Definições › Visão geral) como PNG, para o PDF. Aceita
 * qualquer formato de imagem do browser (incl. SVG) redesenhando-o num canvas.
 * Nunca falha: sem logo, ou se algo correr mal, o PDF sai sem ele. Fica em cache
 * por sessão da página.
 */
function loadExportLogo(): Promise<ExportLogo | null> {
  logoCache ??= (async () => {
    try {
      const b = await loadExportBranding();
      if (!b?.logoUrl || !b.logoUrl.startsWith('data:image/')) return null;
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('logo'));
        img.src = b.logoUrl as string;
      });
      const w = img.naturalWidth || 300;
      const h = img.naturalHeight || 100;
      const scale = Math.min(1, 400 / w);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      canvas
        .getContext('2d')
        ?.drawImage(img, 0, 0, canvas.width, canvas.height);
      return {
        dataUrl: canvas.toDataURL('image/png'),
        width: canvas.width,
        height: canvas.height,
      };
    } catch {
      logoCache = null; // tenta de novo na próxima exportação
      return null;
    }
  })();
  return logoCache;
}

export async function exportTable(
  format: ExportFormat,
  { title, headers, rows, filename, sections }: TableExportInput,
): Promise<void> {
  const base = `${filename ?? (slugify(title) || 'exportacao')}-${new Date()
    .toISOString()
    .slice(0, 10)}`;

  if (format === 'csv') {
    saveBlob(
      new Blob([buildCsvText(headers, rows)], {
        type: 'text/csv;charset=utf-8',
      }),
      `${base}.csv`,
    );
    return;
  }

  if (format === 'xlsx') {
    const { default: writeXlsxFile } = await import('write-excel-file');
    const data = [
      headers.map((h) => ({ value: h, fontWeight: 'bold' as const })),
      ...rows.map((r) =>
        headers.map((_, i) => ({ type: String, value: safe(text(r[i])) })),
      ),
    ];
    await writeXlsxFile(data, { fileName: `${base}.xlsx` });
    return;
  }

  const [{ default: JsPdf }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const logo = await loadExportLogo();
  const doc = new JsPdf({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  // Logo no canto superior direito, em todas as páginas.
  const drawLogo = () => {
    if (!logo) return;
    const maxW = 110;
    const maxH = 36;
    const ratio = Math.min(maxW / logo.width, maxH / logo.height);
    const w = logo.width * ratio;
    const h = logo.height * ratio;
    doc.addImage(
      logo.dataUrl,
      'PNG',
      doc.internal.pageSize.getWidth() - 40 - w,
      20,
      w,
      h,
    );
  };
  drawLogo();
  doc.setFontSize(14);
  doc.text(title, 40, 40);
  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text(`Gerado em ${new Date().toLocaleString('pt-PT')}`, 40, 56);

  // Páginas que já têm logo (a primeira já o recebeu acima).
  const branded = new Set([1]);
  let y = 68;
  const blocks = sections?.length ? sections : [{ title: '', headers, rows }];
  for (const block of blocks) {
    if (block.title) {
      // Sem espaço para o título e as primeiras linhas: passa de página.
      if (y > doc.internal.pageSize.getHeight() - 90) {
        doc.addPage();
        branded.add(doc.getCurrentPageInfo().pageNumber);
        drawLogo();
        y = 68;
      }
      doc.setFontSize(10);
      doc.setTextColor(15, 31, 61);
      doc.text(block.title, 40, y + 10);
      y += 18;
    }
    autoTable(doc, {
      startY: y,
      head: [block.headers],
      body: block.rows.map((r) => block.headers.map((_, i) => text(r[i]))),
      styles: { fontSize: 8, cellPadding: 3 },
      headStyles: { fillColor: [15, 31, 61] },
      margin: { left: 40, right: 40, top: 68 },
      didDrawPage: () => {
        const page = doc.getCurrentPageInfo().pageNumber;
        if (branded.has(page)) return;
        branded.add(page);
        drawLogo();
      },
    });
    y =
      (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 16;
  }
  doc.save(`${base}.pdf`);
}

/** Lê CSV (separador `,` ou `;` detectado no cabeçalho, aspas, BOM) para linhas de texto. */
export function parseCsv(input: string): string[][] {
  const textIn = input.replace(/^﻿/, '');
  const firstLine = textIn.split(/\r?\n/, 1)[0] ?? '';
  const delim =
    (firstLine.match(/;/g)?.length ?? 0) > (firstLine.match(/,/g)?.length ?? 0)
      ? ';'
      : ',';
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < textIn.length; i++) {
    const ch = textIn[i];
    if (quoted) {
      if (ch === '"' && textIn[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delim) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && textIn[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      rows.push(row);
      row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ''));
}

/** Converte um CSV (texto) em PDF e descarrega-o. */
export async function csvTextToPdf(
  csv: string,
  title: string,
  filename?: string,
  /** Formata as células antes de desenhar o PDF (ex.: montantes). */
  formatRows?: (headers: string[], rows: string[][]) => string[][],
): Promise<void> {
  const [headers = [], ...rows] = parseCsv(csv);
  await exportTable('pdf', {
    title,
    headers,
    rows: formatRows ? formatRows(headers, rows) : rows,
    filename,
  });
}

/** Grava um CSV já pronto (`filename` + `content`) como CSV ou converte-o em PDF. */
export async function saveCsvContent(
  filename: string,
  content: string,
  format: ExportFormat,
  title: string,
): Promise<void> {
  if (format === 'pdf') {
    await csvTextToPdf(content, title, filename.replace(/\.csv$/i, ''));
    return;
  }
  saveBlob(new Blob([content], { type: 'text/csv;charset=utf-8' }), filename);
}
