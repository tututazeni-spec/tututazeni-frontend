// components/ui/Lift.tsx
// Movimento (framer-motion) partilhado por todo o projecto: aparece ao entrar
// no ecrã (whileInView, uma só vez) com stagger e elevação de 5px ao passar o cursor. Respeita prefers-reduced-motion.
// Lifts aninhados não se somam: só o mais exterior anima.

'use client';

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { motion, useReducedMotion } from 'framer-motion';

const InsideLift = createContext(false);

export interface LiftProps {
  children: ReactNode;
  /** Posição na grelha — escalona a entrada. Omisso: usa a posição entre irmãos. */
  i?: number;
  className?: string;
}

export function Lift({ children, i, className }: LiftProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [auto, setAuto] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (i !== undefined || !el?.parentElement) return;
    const idx = Array.prototype.indexOf.call(el.parentElement.children, el);
    setAuto(Math.min(Math.max(idx, 0), 5));
  }, [i]);
  const nested = useContext(InsideLift);
  if (reduce || nested) return <div className={className}>{children}</div>;
  return (
    <InsideLift.Provider value>
      <motion.div
        ref={ref}
        className={className}
        initial={{ opacity: 0, y: 16 }}
        whileInView={{
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.4,
            delay: (i ?? auto) * 0.06,
            ease: 'easeOut',
          },
        }}
        viewport={{ once: true, amount: 0.15 }}
        whileHover={{ y: -5, transition: { duration: 0.2, delay: 0 } }}
      >
        {children}
      </motion.div>
    </InsideLift.Provider>
  );
}
