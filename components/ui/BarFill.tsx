'use client';
// components/ui/BarFill.tsx
// Preenchimento de barra de progresso que cresce de 0 até `percent` quando
// entra no ecrã (por isso também anima em separadores que estavam ocultos).
// Substitui o antigo `<div style={{ width: `${pct}%` }} />` solto.
import { motion, type HTMLMotionProps } from 'framer-motion';

export interface BarFillProps extends Omit<
  HTMLMotionProps<'div'>,
  'initial' | 'animate' | 'whileInView' | 'transition' | 'viewport'
> {
  /** 0–100 */
  percent: number;
  /** cor CSS arbitrária de preenchimento */
  color?: string;
}

export function BarFill({
  percent,
  color,
  style,
  children,
  ...rest
}: BarFillProps) {
  const target = Math.min(
    100,
    Math.max(0, Number.isFinite(percent) ? percent : 0),
  );
  return (
    <motion.div
      {...rest}
      style={color ? { backgroundColor: color, ...style } : style}
      initial={{ width: 0 }}
      whileInView={{ width: `${target}%` }}
      viewport={{ once: true }}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
