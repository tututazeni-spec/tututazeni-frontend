// components/ui/NavyBars.tsx
// Barras de progresso para dentro do cartão azul-marinho (InfoPanel): etiqueta
// à esquerda, valor sempre em texto à direita e pista translúcida com
// preenchimento em cor clara — legível sobre fundo escuro, nunca só cor.

'use client';

import type { ReactNode } from 'react';
import { BarFill } from '@/components/ui/BarFill';

/** Cores de preenchimento claras o suficiente para o fundo #0F1F3D. */
export const NAVY_BAR_COLORS = [
  'bg-sky-400',
  'bg-emerald-400',
  'bg-amber-400',
  'bg-rose-400',
  'bg-violet-400',
  'bg-cyan-400',
] as const;

export const NAVY_BAR_TONE = {
  green: 'bg-emerald-400',
  red: 'bg-rose-400',
  blue: 'bg-sky-400',
  amber: 'bg-amber-400',
} as const;

export interface NavyBarRow {
  key: string | number;
  label: string;
  /** Texto do valor à direita (ex.: "12 formandos", "85%"). */
  display: ReactNode;
  /** Valor absoluto; a largura é value / max. */
  value: number;
  /** Texto secundário por baixo da etiqueta (ex.: departamento). */
  sub?: string;
  /** Classe Tailwind de cor do preenchimento; por omissão roda a paleta. */
  barClass?: string;
  onClick?: () => void;
}

interface NavyBarListProps {
  rows: NavyBarRow[];
  /** Escala: por omissão o maior valor da lista. Passar 100 para taxas. */
  max?: number;
  /** Cor única para todas as linhas (sobrepõe a paleta rotativa). */
  tone?: keyof typeof NAVY_BAR_TONE;
  /** Texto quando não há linhas. */
  empty?: string;
}

export function NavyBarList({
  rows,
  max,
  tone,
  empty = 'Sem dados',
}: NavyBarListProps) {
  if (rows.length === 0) {
    return <p className="py-3 text-center text-sm text-white/70">{empty}</p>;
  }
  const scale = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => {
        const pct = Math.min(100, Math.max(0, (r.value / scale) * 100));
        const fill =
          r.barClass ??
          (tone
            ? NAVY_BAR_TONE[tone]
            : NAVY_BAR_COLORS[i % NAVY_BAR_COLORS.length]);
        const body = (
          <>
            <span className="flex items-start justify-between gap-3">
              <span className="min-w-0 break-words text-sm font-medium text-white">
                {r.label}
                {r.sub && (
                  <span className="block text-xs font-normal text-white/65">
                    {r.sub}
                  </span>
                )}
              </span>
              <span className="shrink-0 whitespace-nowrap text-right text-sm font-bold text-white">
                {r.display}
              </span>
            </span>
            <span
              className="mt-1.5 block h-2.5 w-full overflow-hidden rounded-full bg-white/15"
              role="progressbar"
              aria-valuenow={Math.round(pct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={r.label}
            >
              <BarFill
                className={`block h-full rounded-full ${fill}`}
                percent={pct}
              />
            </span>
          </>
        );
        return (
          <li key={r.key}>
            {r.onClick ? (
              <button
                type="button"
                onClick={r.onClick}
                className="block w-full rounded-control text-left transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                {body}
              </button>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  );
}
