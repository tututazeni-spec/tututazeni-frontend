// components/ui/RingingBell.tsx
// Sino que toca de vez em quando, para avisos em banner. Herda a cor do texto
// (`className`) e fica parado para quem pede menos movimento.

'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface RingingBellProps {
  size?: number;
  className?: string;
}

export function RingingBell({ size = 18, className }: RingingBellProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.span
      aria-hidden
      className={cn('flex shrink-0', className)}
      style={{ transformOrigin: '50% 12%' }}
      animate={
        reduceMotion ? undefined : { rotate: [0, 18, -16, 12, -8, 4, 0, 0] }
      }
      transition={{
        duration: 1.4,
        ease: 'easeInOut',
        times: [0, 0.12, 0.28, 0.44, 0.6, 0.76, 0.9, 1],
        repeat: Infinity,
        repeatDelay: 2.5,
      }}
    >
      <Bell size={size} strokeWidth={1.5} fill="currentColor" />
    </motion.span>
  );
}
