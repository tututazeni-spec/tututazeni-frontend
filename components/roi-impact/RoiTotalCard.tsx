// components/roi-impact/RoiTotalCard.tsx
// Card hero "ROI Total do Investimento em Pessoas": anel de progresso, rácio benefício-custo, estado e
// narrativa. Desenho baseado em public/images/roi total.jpeg.

'use client';

import { formatAmount } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Collapse } from '@/components/ui/Collapse';
import { CountUp } from '@/components/ui/CountUp';
import { RingArc } from '@/components/ui/RingArc';
import { DonutSpin } from '@/components/ui/DonutSpin';
import { motion, useReducedMotion } from 'framer-motion';
import { CircleAlert } from 'lucide-react';
import { useId, useState } from 'react';
import { fmt$, ptInsight } from './utils';

interface RoiTotalCardProps {
  roi: number;
  totalBenefit: number;
  totalCost: number;
  /** Nº de análises de ROI validadas que alimentam o card; 0 = sem dados. */
  validatedAnalyses: number;
  narrative?: string;
}

function roiStatus(roi: number, hasData: boolean) {
  if (!hasData) return { label: 'Sem dados', color: '#9CA3AF' };
  if (roi >= 100) return { label: 'Excelente', color: '#34D399' };
  if (roi >= 0) return { label: 'Atenção', color: '#FBBF24' };
  return { label: 'Crítico', color: '#F87171' };
}

export function RoiTotalCard({
  roi,
  totalBenefit,
  totalCost,
  validatedAnalyses,
  narrative,
}: RoiTotalCardProps) {
  const gid = useId();
  const reduce = useReducedMotion();
  const [showInfo, setShowInfo] = useState(false);
  const infoId = useId();
  const hasData = validatedAnalyses > 0;
  const status = roiStatus(roi, hasData);
  const ratio = totalCost > 0 ? formatAmount(totalBenefit / totalCost) : '–';
  const roiText = hasData ? `${Math.round(roi)}%` : '—';

  const size = 120;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  // ROI negativo mantém o anel completo mas esmaecido; positivo enche até 100%.
  const pct = !hasData ? 0 : roi < 0 ? 100 : Math.min(100, roi);
  const dim = roi < 0;

  return (
    <div className="overflow-hidden rounded-panel bg-gradient-to-br from-brand via-brand-mid to-brand-dark p-4 text-center text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      <h3 className="mb-2 font-display text-base font-bold uppercase tracking-wide">
        ROI Total do Investimento em Pessoas
      </h3>

      <div className="flex flex-col items-center justify-center gap-4 md:flex-row md:gap-8">
        <motion.div
          className="relative shrink-0"
          style={{ width: size, height: size }}
          initial={reduce ? false : { opacity: 0, scale: 0.6 }}
          whileInView={{ opacity: 1, scale: 1 }}
          whileHover={reduce ? undefined : { scale: 1.08 }}
          viewport={{ once: false }}
          transition={{ type: 'spring', stiffness: 180, damping: 16 }}
        >
          <DonutSpin>
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              role="img"
              aria-label={`ROI total: ${hasData ? roiText : 'sem dados'}`}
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
                replay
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
          </DonutSpin>
          <span className="absolute inset-0 flex items-center justify-center font-display text-2xl font-bold">
            <CountUp value={roiText} />
          </span>
        </motion.div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-stretch justify-center gap-x-8 gap-y-2">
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
                className="mt-1 flex items-center justify-center gap-2 font-display text-xl font-semibold"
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
                {hasData ? fmt$(totalBenefit) : '—'}
              </p>
              <p className="font-body text-xs text-white/70">
                Custo: {hasData ? fmt$(totalCost) : '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <p className="mt-2 font-body text-xs text-white/70">
        {!hasData
          ? 'Sem análises de ROI validadas no período.'
          : validatedAnalyses === 1
            ? 'Com base em 1 análise de ROI validada.'
            : `Com base em ${validatedAnalyses} análises de ROI validadas.`}
      </p>

      <Button
        type="button"
        intent="onDarkGhost"
        size="compact"
        onClick={() => setShowInfo((v) => !v)}
        aria-expanded={showInfo}
        aria-controls={infoId}
        className="mx-auto mt-3 flex h-auto gap-3 bg-transparent px-1 py-1 font-normal"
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
