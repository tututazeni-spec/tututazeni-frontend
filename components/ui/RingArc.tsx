'use client';
// components/ui/RingArc.tsx
// Arco de anel/donut SVG que se desenha de 0 até ao valor final quando entra
// no ecrã (também em separadores que estavam ocultos). Substitui o
// `<circle strokeDasharray=... />` solto nos anéis de progresso.
import { motion, type SVGMotionProps } from 'framer-motion';

export interface RingArcProps extends Omit<
  SVGMotionProps<SVGCircleElement>,
  'initial' | 'animate' | 'whileInView' | 'transition' | 'viewport'
> {
  /** strokeDasharray final, ex.: `${len} ${circ}` */
  dash: string;
  /** circunferência — o arco parte de `0 ${circ}` */
  circ: number;
  /** opacidade final (por omissão 1) */
  opacity?: number;
  /** volta a desenhar sempre que reentra no ecrã (subir ou descer a página) */
  replay?: boolean;
}

export function RingArc({
  dash,
  circ,
  opacity = 1,
  replay = false,
  ...rest
}: RingArcProps) {
  return (
    <motion.circle
      {...rest}
      // opacity 0 no início evita o ponto da ponta redonda com comprimento 0
      initial={{ strokeDasharray: `0 ${circ}`, opacity: 0 }}
      whileInView={{ strokeDasharray: dash, opacity }}
      viewport={{ once: !replay }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
    />
  );
}
