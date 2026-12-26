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
  /** segundos antes de começar a encher (para barras em cascata) */
  delay?: number;
  /** volta a encher sempre que reentra no ecrã (subir ou descer a página) */
  replay?: boolean;
}

export function BarFill({
  percent,
  color,
  delay = 0,
  replay = false,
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
      viewport={{ once: !replay }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
