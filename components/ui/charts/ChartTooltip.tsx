// components/ui/charts/ChartTooltip.tsx
// Tooltip de hover partilhado por todos os gráficos SVG do design system —
// mesmo markup já usado em components/roi-impact/ScatterPlot.tsx, extraído
// para não repetir em cada gráfico novo (dataviz skill, camada de hover).
// Efeito: aparece/desaparece em fade e desliza entre alvos (usar dentro de
// <AnimatePresence> para o fade de saída).
'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface ChartTooltipProps {
  /** posição em percentagem do contentor (0–100) */
  xPct: number;
  yPct: number;
  children: ReactNode;
}

export function ChartTooltip({ xPct, yPct, children }: ChartTooltipProps) {
  const reduce = useReducedMotion();
  const left = `${xPct}%`;
  const top = `${yPct}%`;
  return (
    <motion.div
      className="pointer-events-none absolute z-10 whitespace-nowrap rounded-card border border-border bg-surface px-2.5 py-1.5 font-body text-micro text-ink shadow-md"
      style={{ transform: 'translate(-50%, -130%)' }}
      initial={{ opacity: 0, left, top }}
      animate={{ opacity: 1, left, top }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.16, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}
