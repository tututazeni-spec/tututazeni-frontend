// components/ui/Parallax.tsx
// Efeito parallax: o conteúdo desloca-se mais devagar do que o scroll da
// página (± `distance` px à medida que atravessa o ecrã). Pensado para fotos
// e desenhos de fundo dentro de um contentor com overflow-hidden.
// Respeita prefers-reduced-motion.

'use client';

import { useRef, type ReactNode } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';

export interface ParallaxProps {
  children: ReactNode;
  /** Deslocamento máximo em px, para cima e para baixo. */
  distance?: number;
  className?: string;
}

export function Parallax({
  children,
  distance = 24,
  className,
}: ParallaxProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-distance, distance]);
  return (
    <motion.div
      ref={ref}
      className={className}
      style={reduce ? undefined : { y }}
    >
      {children}
    </motion.div>
  );
}
