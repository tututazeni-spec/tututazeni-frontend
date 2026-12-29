// components/roi-impact/RoiTotalCard.tsx
// Card hero "ROI Total do Investimento em Pessoas": anel de progresso, rácio benefício-custo, estado e
// narrativa. Desenho baseado em public/images/roi total.jpeg.

'use client';

import { formatAmount } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Collapse } from '@/components/ui/Collapse';
import { CountUp } from '@/components/ui/CountUp';
import { RingArc } from '@/components/ui/RingArc';
import { motion, useReducedMotion } from 'framer-motion';
import { CircleAlert } from 'lucide-react';
import { useId, useState } from 'react';
import { fmt$, ptInsight } from './utils';

interface RoiTotalCardProps {
  roi: number;
  totalBenefit: number;
  totalCost: number;
  narrative?: string;
}

function roiStatus(roi: number, hasBenefit: boolean) {
  if (!hasBenefit) return { label: 'Sem dados', color: '#9CA3AF' };
  if (roi >= 100) return { label: 'Excelente', color: '#34D399' };
  if (roi >= 0) return { label: 'Atenção', color: '#FBBF24' };
  return { label: 'Crítico', color: '#F87171' };
}

export function RoiTotalCard({
  roi,
  totalBenefit,
  totalCost,
  narrative,
}: RoiTotalCardProps) {
  const gid = useId();
  const reduce = useReducedMotion();
  const [showInfo, setShowInfo] = useState(false);
  const infoId = useId();
  const status = roiStatus(roi, totalBenefit > 0);
  const ratio = totalCost > 0 ? formatAmount(totalBenefit / totalCost) : '–';

  const size = 120;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  // ROI negativo mantém o anel completo mas esmaecido; positivo enche até 100%.
  const pct = roi < 0 ? 100 : Math.min(100, roi);
  const dim = roi < 0;

  return (
    <div className="overflow-hidden rounded-panel bg-gradient-to-br from-brand via-brand-mid to-brand-dark p-4 text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      <h3 className="mb-2 font-display text-base font-bold uppercase tracking-wide">
        ROI Total do Investimento em Pessoas
      </h3>

      <div className="flex flex-col items-center gap-4 md:flex-row md:gap-8">
        <motion.div
          className="relative shrink-0"
          style={{ width: size, height: size }}
          initial={reduce ? false : { opacity: 0, scale: 0.6 }}
          whileInView={{ opacity: 1, scale: 1 }}
          whileHover={reduce ? undefined : { scale: 1.08 }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 180, damping: 16 }}
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={`ROI total: ${Math.round(roi)}%`}
            className="-rotate-90"
          >
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7CC4FF" />
                <stop offset="100%" stopColor="#2F80ED" />
              </linearGradient>
            </defs>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth={stroke}
            />
            <RingArc
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={`url(#${gid})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              dash={`${(pct / 100) * circ} ${circ}`}
              circ={circ}
              opacity={dim ? 0.55 : 1}
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center font-display text-2xl font-bold">
            <CountUp value={`${Math.round(roi)}%`} />
          </span>
        </motion.div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-stretch gap-x-8 gap-y-2">
            <div>
              <p className="font-body text-sm text-white/70">
                Rácio Benefício-Custo
              </p>
              <p className="font-display text-2xl font-bold">{ratio}</p>
            </div>
            <div className="hidden w-px bg-white/20 sm:block" />
            <div>
              <p className="font-body text-sm text-white/70">Estado</p>
              <p
                className="mt-1 flex items-center gap-2 font-display text-xl font-semibold"
                style={{ color: status.color }}
              >
                <span
                  className="h-4 w-4 rounded-full"
                  style={{ backgroundColor: status.color }}
                />
                {status.label}
              </p>
            </div>
            <div className="hidden w-px bg-white/20 sm:block" />
            <div>
              <p className="font-body text-sm text-white/70">
                Benefício / Custo
              </p>
              <p className="font-display text-xl font-bold">
                {fmt$(totalBenefit)}
              </p>
              <p className="font-body text-xs text-white/70">
                Custo: {fmt$(totalCost)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <Button
        type="button"
        intent="onDarkGhost"
        size="compact"
        onClick={() => setShowInfo((v) => !v)}
        aria-expanded={showInfo}
        aria-controls={infoId}
        className="mt-3 h-auto gap-3 bg-transparent px-1 py-1 font-normal"
      >
        <span className="relative flex h-7 w-7 shrink-0 items-center justify-center">
          {!reduce && !showInfo && (
            <motion.span
              aria-hidden
              className="absolute inset-0 rounded-full bg-white/40"
              animate={{ scale: [1, 1.8], opacity: [0.7, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
            />
          )}
          <motion.span
            className="relative flex"
            animate={
              reduce || showInfo ? { scale: 1 } : { scale: [1, 1.18, 1] }
            }
            transition={
              reduce || showInfo
                ? { duration: 0.2 }
                : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
            }
          >
            <CircleAlert className="h-7 w-7 text-on-brand-accent" aria-hidden />
          </motion.span>
        </span>
        <span>
          {showInfo ? 'Ocultar informação' : 'Clique para mais informações'}
        </span>
      </Button>

      <Collapse open={showInfo} id={infoId}>
        <p className="mt-2 rounded-card bg-white/10 px-4 py-2 font-body text-sm">
          {narrative
            ? ptInsight(narrative)
            : 'Dados insuficientes para gerar narrativa de impacto.'}
        </p>
      </Collapse>
    </div>
  );
}
