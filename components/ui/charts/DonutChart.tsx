// components/ui/charts/DonutChart.tsx
// Composição de um total em partes — segmentos na ordem categórica fixa de
// charts/palette.ts. Acima de 4 categorias o resto agrupa-se em "Outros"
// (nunca gera uma 5ª cor — regra da skill dataviz).

'use client';

import { HoverFx } from '../HoverFx';
import { Fragment, useEffect, useMemo, useContext, useState } from 'react';
import { AnimatePresence, animate } from 'framer-motion';
import { cn } from '@/lib/cn';
import { ChartTooltip } from './ChartTooltip';
import { ChartLegend } from './ChartLegend';
import { useChartReveal } from './useChartReveal';
import { CountUp } from '../CountUp';
import { DonutSpin } from '../DonutSpin';
import {
  CATEGORICAL,
  CATEGORICAL_OTHER_COLOR,
  CATEGORICAL_OTHER_LABEL,
} from './palette';

export interface DonutChartDatum {
  label: string;
  value: number;
  color?: string;
}

export interface DonutChartProps {
  data: DonutChartDatum[];
  size?: number;
  centerLabel?: string;
  /** Texto central em vez do total (ex.: "72%" numa taxa de execução). */
  centerValue?: string;
  /** Esconde a legenda (ex.: um anel de progresso com 2 fatias óbvias). */
  hideLegend?: boolean;
  valueFormat?: (v: number) => string;
  className?: string;
  /** O anel entra a rodar e a crescer (ver ui/DonutSpin). */
  spin?: boolean;
}

const MAX_SLICES = 4;
const GAP_DEG = 2;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const angleRad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(angleRad), y: cy + r * Math.sin(angleRad) };
}

function donutSlicePath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startDeg: number,
  endDeg: number,
) {
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  const p1 = polarToCartesian(cx, cy, rOuter, startDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, endDeg);
  const p3 = polarToCartesian(cx, cy, rInner, endDeg);
  const p4 = polarToCartesian(cx, cy, rInner, startDeg);
  return [
    `M${p1.x},${p1.y}`,
    `A${rOuter},${rOuter} 0 ${largeArc} 1 ${p2.x},${p2.y}`,
    `L${p3.x},${p3.y}`,
    `A${rInner},${rInner} 0 ${largeArc} 0 ${p4.x},${p4.y}`,
    'Z',
  ].join(' ');
}

export function DonutChart({
  data,
  size = 180,
  centerLabel,
  centerValue,
  hideLegend,
  valueFormat = String,
  className,
  spin,
}: DonutChartProps) {
  const Ring = spin ? DonutSpin : Fragment;
  const [hover, setHover] = useState<number | null>(null);
  const hoverFx = useContext(HoverFx);
  const { ref, seen, reduce } = useChartReveal();
  // Efeito "fatias a desenhar-se": varredura de 0 a 360° ao entrar no ecrã.
  const [sweep, setSweep] = useState(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      setSweep(1);
      return;
    }
    if (!seen) {
      setSweep(0);
      return;
    }
    const c = animate(0, 1, {
      duration: 1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: setSweep,
    });
    return () => c.stop();
  }, [seen, reduce]);

  const slices = useMemo(() => {
    const withValues = data.filter((d) => d.value > 0);
    const sorted = [...withValues].sort((a, b) => b.value - a.value);
    const top = sorted.slice(0, MAX_SLICES);
    const rest = sorted.slice(MAX_SLICES);
    const restTotal = rest.reduce((sum, d) => sum + d.value, 0);
    const items = top.map((d, i) => ({
      ...d,
      color: d.color ?? CATEGORICAL[i % CATEGORICAL.length],
    }));
    if (restTotal > 0) {
      items.push({
        label: CATEGORICAL_OTHER_LABEL,
        value: restTotal,
        color: CATEGORICAL_OTHER_COLOR,
      });
    }
    return items;
  }, [data]);

  const total = slices.reduce((sum, d) => sum + d.value, 0) || 1;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 4;
  const rInner = rOuter * 0.62;

  const withAngles = useMemo(
    () =>
      slices.reduce<
        ((typeof slices)[number] & { startDeg: number; endDeg: number })[]
      >((acc, d) => {
        const prevEnd = acc.length > 0 ? acc[acc.length - 1].endDeg : 0;
        const endDeg = prevEnd + (d.value / total) * 360;
        return [...acc, { ...d, startDeg: prevEnd, endDeg }];
      }, []),
    [slices, total],
  );

  return (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      <div className="relative" ref={ref}>
        <Ring>
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={centerLabel ?? 'Distribuição'}
          >
            {withAngles.map((d, i) => {
              const hasGap = withAngles.length > 1;
              const start = hasGap ? d.startDeg + GAP_DEG / 2 : d.startDeg;
              const fullEnd = hasGap ? d.endDeg - GAP_DEG / 2 : d.endDeg;
              const end = Math.min(fullEnd, sweep * 360);
              if (end - start <= 0.01) return null;
              return (
                <path
                  key={d.label}
                  d={donutSlicePath(
                    cx,
                    cy,
                    rOuter,
                    rInner,
                    start,
                    // 360° exactos dão um arco degenerado (início = fim) e a fatia
                    // única desaparece — fica a 359.99°.
                    Math.min(start + 359.99, Math.max(start, end)),
                  )}
                  fill={d.color}
                  style={{
                    transformOrigin: `${cx}px ${cy}px`,
                    transform:
                      hoverFx && hover === i ? 'scale(1.04)' : undefined,
                    transition: 'transform 0.15s ease-out',
                  }}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}
          </svg>
        </Ring>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="font-display text-xl font-bold text-ink">
            <CountUp value={centerValue ?? valueFormat(total)} />
          </p>
          {centerLabel && (
            <p className="font-body text-micro text-ink-faint">{centerLabel}</p>
          )}
        </div>
        <AnimatePresence>
          {hover != null && (
            <ChartTooltip xPct={50} yPct={0}>
              <p className="font-medium">{withAngles[hover].label}</p>
              <p>{valueFormat(withAngles[hover].value)}</p>
            </ChartTooltip>
          )}
        </AnimatePresence>
      </div>
      {!hideLegend && (
        <ChartLegend
          delay={0.6}
          items={withAngles.map((d) => ({
            label: d.label,
            color: d.color,
            value: valueFormat(d.value),
          }))}
        />
      )}
    </div>
  );
}
