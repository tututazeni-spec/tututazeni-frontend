// components/ui/charts/DonutStatCard.tsx

'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useReducedMotion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Lift } from '@/components/ui/Lift';
import { CountUp } from '@/components/ui/CountUp';

// Progresso 0→1 do desenho do anel: repete sempre que o cartão entra no ecrã
// (mesmo ritmo do CountUp); com prefers-reduced-motion fica logo completo.
function useDrawProgress() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const [t, setT] = useState(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      setT(1);
      return;
    }
    if (!inView) {
      setT(0);
      return;
    }
    const controls = animate(0, 1, {
      duration: 1.1,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: setT,
    });
    return () => controls.stop();
  }, [inView, reduce]);
  return { ref, t };
}

export interface DonutStatCardProps {
  label: string;
  /** `null` = sem dados: anel vazio e «—» ao centro (não é 0%). */
  value: number | null;
  sub?: string;
  /** Sem moldura (omisso): só título e rosca; `bare={false}` repõe o Card. */
  bare?: boolean;
  /** Cor única do progresso (omisso: azul-escuro até 50%, azul-claro depois). */
  color?: string;
  /** `false` desliga o arrastar do cartão (omisso: arrasta). */
  draggable?: boolean;
  /** O anel entra a rodar e a crescer, visível mesmo sem dados. */
  spin?: boolean;
}

// Rosca de progresso em Card próprio (fora do estilo NavyStatCard): azul escuro
// até 50%, azul claro de 50% até ao valor, cinza no restante, separadores
// brancos entre fatias. Valores acima de 100% enchem o anel.
export function DonutStatCard({
  label,
  value,
  sub,
  color,
  bare = true,
  draggable,
  spin,
}: DonutStatCardProps) {
  const reduce = useReducedMotion();
  const { ref, t } = useDrawProgress();
  const pct = Math.min(100, Math.max(0, value ?? 0));
  const parts = (
    color
      ? [
          { v: pct, color },
          { v: 100 - pct, color: 'var(--color-donut-track, #CBD2DC)' },
        ]
      : [
          { v: Math.min(pct, 50), color: '#152F59' },
          { v: Math.max(0, pct - 50), color: '#6FA8DC' },
          { v: 100 - pct, color: 'var(--color-donut-track, #CBD2DC)' },
        ]
  ).filter((p) => p.v > 0);
  const scale = bare ? 1.1 : 1;
  const size = 120 * scale;
  const stroke = 16 * scale;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const gap = parts.length > 1 ? 1.5 : 0;
  let offset = 0;
  const Wrapper = bare ? 'div' : Card;
  const card = (
    <Wrapper
      className={
        bare
          ? 'flex min-h-[155px] flex-col items-center justify-center gap-2 p-4 '
          : 'flex min-h-[155px] flex-col items-center justify-center gap-2 p-4 transition-shadow duration-200 hover:shadow-[0_10px_24px_rgba(21,47,89,0.16)]'
      }
    >
      <h3 className="font-body text-xs font-medium uppercase tracking-wide text-ink-label">
        {label}
      </h3>
      <div ref={ref} className="relative" style={{ width: size, height: size }}>
        <motion.div
          initial={
            spin && !reduce ? { rotate: -360, scale: 0.6, opacity: 0 } : false
          }
          whileInView={{ rotate: 0, scale: 1, opacity: 1 }}
          viewport={{ once: false }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={
              value === null
                ? `${label}: sem dados`
                : `${label}: ${Math.round(value)}%`
            }
            className="-rotate-90"
          >
            {parts.map((p, i) => {
              const len = (p.v / 100) * circ;
              const drawn = len * t;
              const el = (
                <circle
                  key={i}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${Math.max(0, drawn - gap * t)} ${circ}`}
                  strokeDashoffset={-offset * t}
                />
              );
              offset += len;
              return el;
            })}
          </svg>
        </motion.div>
        <span className="absolute inset-0 flex items-center justify-center font-display text-xl font-bold text-ink">
          {value === null ? '—' : <CountUp value={`${Math.round(value)}%`} />}
        </span>
      </div>
      {sub && (
        <p className="text-center font-body text-xs text-ink-faint">{sub}</p>
      )}
    </Wrapper>
  );
  return <Lift draggable={draggable}>{card}</Lift>;
}
