// components/ui/charts/useChartReveal.ts
// Estado partilhado de "revelação" dos gráficos: `seen` fica true quando o
// gráfico entra no ecrã (uma só vez) e dispara as animações de entrada.
// Com prefers-reduced-motion fica logo true e `reduce` desliga as transições.
'use client';

import { useRef } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

export function useChartReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const reduce = !!useReducedMotion();
  return { ref, seen: reduce || inView, reduce };
}
