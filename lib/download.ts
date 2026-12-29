// lib/download.ts
// Fonte única para descarregar ficheiros gerados pelo backend (exportações
// CSV/XLSX/PDF/ICS). Antes existiam ~15 cópias do mesmo fetch + blob + <a>,
// e a falta de um setTimeout no revokeObjectURL já causou ficheiros de 0
// bytes no Chrome — corrigir aqui corrige todos.

import { apiClient } from '@/lib/apiClient';
import { loadExportBranding } from '@/lib/exportBranding';

export type DownloadParams = Record<
  string,
  string | number | boolean | undefined | null
>;

export interface DownloadOptions {
  /** Query string; valores vazios/undefined são omitidos. */
  params?: DownloadParams;
  /** Nome forçado — ignora o Content-Disposition do servidor. */
  filename?: string;
  /** Nome usado se o servidor não enviar Content-Disposition. */
  fallbackName?: string;
  /** Mensagem de erro quando a resposta não traz `message`. */
  errorMessage?: string;
}

export interface SaveBlobOptions {
  /**
   * CSV: acrescenta o nome da organização na primeira linha. Por omissão ligado
   * (exceptuando modelos e ficheiros de importação); desligar nos CSV que outro
   * sistema lê (ex.: ficheiro bancário).
   */
  orgHeader?: boolean;
}

const NO_ORG_HEADER = /modelo|template|import/i;

const csvLine = (v: string): string =>
  /[",\r\n;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

/**
 * Põe o nome da organização na primeira linha do CSV (depois do BOM, se houver).
 * Trabalha em bytes: `Blob.text()` descodifica e perderia o BOM, de que o Excel
 * precisa para abrir os acentos.
 */
async function withOrgHeader(blob: Blob): Promise<Blob> {
  const branding = await loadExportBranding();
  if (!branding?.name) return blob;
  const head = new Uint8Array(await blob.slice(0, 3).arrayBuffer());
  const hasBom = head[0] === 0xef && head[1] === 0xbb && head[2] === 0xbf;
  const line = csvLine(branding.name) + '\r\n';
  return new Blob(hasBom ? [head, line, blob.slice(3)] : [line, blob], {
    type: blob.type || 'text/csv;charset=utf-8',
  });
}

/** Grava um blob no disco do utilizador via <a download>. */
export function saveBlob(
  blob: Blob,
  filename: string,
  { orgHeader = true }: SaveBlobOptions = {},
): void {
  const isCsv = /\.csv$/i.test(filename) || blob.type.startsWith('text/csv');
  if (isCsv && orgHeader && !NO_ORG_HEADER.test(filename)) {
    void withOrgHeader(blob)
      .catch(() => blob)
      .then((b) => writeBlob(b, filename));
    return;
  }
  writeBlob(blob, filename);
}

function writeBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Revogar já após o click() deixa o Chrome gravar o ficheiro com 0 bytes
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * GET `path` e abre o corpo (ex.: um PDF) num separador novo, para ver sem
 * descarregar. O separador abre-se antes do pedido (senão o bloqueador de
 * popups barra-o); se mesmo assim for bloqueado, descarrega o ficheiro.
 */
export async function openFromApi(
  path: string,
  {
    params,
    fallbackName = 'ficheiro',
    errorMessage = 'Não foi possível abrir o ficheiro',
  }: Omit<DownloadOptions, 'filename'> = {},
): Promise<void> {
  const tab = window.open('', '_blank');
  try {
    const res = await apiClient.getRaw(path, { params, errorMessage });
    const blob = await res.blob();
    if (!tab) {
      saveBlob(blob, fallbackName);
      return;
    }
    const url = URL.createObjectURL(blob);
    tab.location.href = url;
    // Revogar já deixaria o separador sem o ficheiro.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (e) {
    tab?.close();
    throw e;
  }
}

export function buildQuery(params: DownloadParams = {}): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  }
  const query = qs.toString();
  return query ? `?${query}` : '';
}

function filenameFromDisposition(disposition: string): string | null {
  const match = /filename="([^"]+)"/.exec(disposition);
  return match ? decodeURIComponent(match[1]) : null;
}

/**
 * GET `path` (relativo a /api, com cookie de sessão) e descarrega o corpo.
 * Lança Error com a `message` do backend quando existe, senão `errorMessage`.
 */
export async function downloadFromApi(
  path: string,
  {
    params,
    filename,
    fallbackName = 'ficheiro',
    errorMessage = 'Não foi possível descarregar o ficheiro',
  }: DownloadOptions = {},
): Promise<void> {
  const res = await apiClient.getRaw(path, { params, errorMessage });
  const blob = await res.blob();
  const name =
    filename ??
    filenameFromDisposition(res.headers.get('Content-Disposition') ?? '') ??
    fallbackName;
  saveBlob(blob, name);
}

/**
 * GET `path` (um endpoint que devolve CSV) e descarrega o mesmo conteúdo em
 * PDF. Reutiliza o CSV do backend, por isso respeita exactamente os mesmos
 * filtros e permissões da exportação CSV.
 */
export async function downloadCsvAsPdf(
  path: string,
  {
    params,
    title,
    filename,
    errorMessage = 'Não foi possível exportar o PDF',
    formatRows,
  }: Omit<DownloadOptions, 'fallbackName'> & {
    title: string;
    formatRows?: (headers: string[], rows: string[][]) => string[][];
  },
): Promise<void> {
  const res = await apiClient.getRaw(path, { params, errorMessage });
  const { csvTextToPdf } = await import('@/lib/tableExport');
  await csvTextToPdf(await res.text(), title, filename, formatRows);
}
