'use client';
// components/ui/BarFill.tsx
// Preenchimento de barra de progresso que cresce de 0 até `percent` quando
// entra no ecrã (por isso também anima em separadores que estavam ocultos).
import { motion } from 'framer-motion';

export interface BarFillProps {
  /** 0–100 */
  percent: number;
  className?: string;
  color?: string;
}

export function BarFill({ percent, className, color }: BarFillProps) {
  return (
    <motion.div
      className={className}
      style={color ? { backgroundColor: color } : undefined}
      initial={{ width: 0 }}
      whileInView={{ width: `${percent}%` }}
      viewport={{ once: true }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}
