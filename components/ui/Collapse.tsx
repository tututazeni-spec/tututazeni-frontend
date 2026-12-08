// components/ui/Collapse.tsx
// Efeito acordeão (expandir / recolher): o conteúdo abre e fecha com animação
// de altura + fade em vez de aparecer/desaparecer de repente. Substitui o
// padrão `{open && <div>…</div>}`. Respeita prefers-reduced-motion.

'use client';

import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export interface CollapseProps {
  open: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
}

export function Collapse({ open, children, className, id }: CollapseProps) {
  const reduce = useReducedMotion();
  if (reduce)
    return open ? (
      <div id={id} className={className}>
        {children}
      </div>
    ) : null;
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          id={id}
          key="collapse"
          className={className}
          style={{ overflow: 'hidden' }}
          initial={{ height: 0, opacity: 0 }}
          animate={{
            height: 'auto',
            opacity: 1,
            transition: { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
          }}
          exit={{
            height: 0,
            opacity: 0,
            transition: { duration: 0.2, ease: 'easeInOut' },
          }}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
