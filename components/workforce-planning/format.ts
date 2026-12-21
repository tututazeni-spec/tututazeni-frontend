// components/workforce-planning/format.ts
// Utilitários de apresentação do módulo 12. O backend serializa `Decimal` como string; a conversão
// para número fica aqui, num único sítio, para que a apresentação seja consistente.

import type { DecimalString } from './types';

/** Converte um Decimal serializado (string) ou número em `number`; vazio/inválido → 0. */
export function num(v: DecimalString | number | null | undefined): number {
  if (v === null || v === undefined || v === '') return 0;
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Dinheiro na moeda indicada (AOA por omissão), sem casas decimais nos valores grandes. */
export function money(
  v: DecimalString | number | null | undefined,
  currency = 'AOA',
): string {
  const n = num(v);
  try {
    return new Intl.NumberFormat('pt-PT', {
      style: 'currency',
      currency,
      maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : 2,
    }).format(n);
  } catch {
    return `${n.toLocaleString('pt-PT')} ${currency}`;
  }
}

/** Valor abreviado para eixos/cartões densos (1,2 M, 340 mil). */
export function compact(v: DecimalString | number | null | undefined): string {
  const n = num(v);
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000)
    return `${(n / 1_000_000_000).toFixed(1).replace('.', ',')} mM`;
  if (abs >= 1_000_000)
    return `${(n / 1_000_000).toFixed(1).replace('.', ',')} M`;
  if (abs >= 1_000) return `${(n / 1_000).toFixed(0)} mil`;
  return n.toLocaleString('pt-PT');
}

export function pct(v: number | null | undefined, digits = 1): string {
  return v === null || v === undefined
    ? '—'
    : `${v.toFixed(digits).replace('.', ',')} %`;
}

export function int(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : v.toLocaleString('pt-PT');
}

export function signed(v: number): string {
  return v > 0 ? `+${v.toLocaleString('pt-PT')}` : v.toLocaleString('pt-PT');
}

const MONTHS_PT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const;

/** "2027-Q1" → "T1 2027"; "2027-03" → "mar 2027"; "2027" → "2027" (independente do ICU do browser). */
export function periodLabel(p: string): string {
  const q = /^(\d{4})-Q(\d)$/.exec(p);
  if (q) return `T${q[2]} ${q[1]}`;
  const m = /^(\d{4})-(\d{2})$/.exec(p);
  if (m) return `${MONTHS_PT[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
  return p;
}

export function dayLabel(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('pt-PT', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
}

/** Descarrega texto (CSV) como ficheiro, com BOM já incluído pelo backend. */
export function downloadText(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Revogar já após o click() grava ficheiros a 0 bytes no Chrome.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
