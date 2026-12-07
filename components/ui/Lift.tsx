// components/ui/Lift.tsx
// Movimento (framer-motion) partilhado por todo o projecto: entrada suave e
// elevação de 5px ao passar o cursor. Respeita prefers-reduced-motion.
// Lifts aninhados não se somam: só o mais exterior anima.

'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const InsideLift = createContext(false);

export interface LiftProps {
  children: ReactNode;
  /** Posição na grelha — escalona a entrada. */
  i?: number;
  className?: string;
}

export function Lift({ children, i = 0, className }: LiftProps) {
  const reduce = useReducedMotion();
  const nested = useContext(InsideLift);
  if (reduce || nested) return <div className={className}>{children}</div>;
  return (
    <InsideLift.Provider value>
      <motion.div
        className={className}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: i * 0.06, ease: 'easeOut' }}
        whileHover={{ y: -5 }}
      >
        {children}
      </motion.div>
    </InsideLift.Provider>
  );
}
