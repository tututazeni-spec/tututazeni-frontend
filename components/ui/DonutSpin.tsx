'use client';
// components/ui/DonutSpin.tsx
// Entrada dos anéis/donuts: rodam e crescem sempre que entram no ecrã. Envolve
// só o SVG (o texto ao centro fica de fora, para não rodar).
import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface DonutSpinProps {
  children: ReactNode;
  className?: string;
}

export function DonutSpin({ children, className }: DonutSpinProps) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { rotate: -360, scale: 0.6, opacity: 0 }}
      whileInView={{ rotate: 0, scale: 1, opacity: 1 }}
      viewport={{ once: false }}
      transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
