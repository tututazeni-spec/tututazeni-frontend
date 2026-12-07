// components/evaluation/Lift.tsx
// Movimento (framer-motion) usado na aba Visão geral: entrada suave e
// elevação de 5px ao passar o cursor. Respeita prefers-reduced-motion.

'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export interface LiftProps {
  children: ReactNode;
  /** Posição na grelha — escalona a entrada. */
  i?: number;
  className?: string;
}

export function Lift({ children, i = 0, className }: LiftProps) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: i * 0.06, ease: 'easeOut' }}
      whileHover={{ y: -5 }}
    >
      {children}
    </motion.div>
  );
}
