// components/reports/PercentGauge.tsx
// Velocímetro dos indicadores em % dos relatórios (título a preto).

import {
  INVERSE_RATE_BANDS,
  RATE_BANDS,
  SpeedometerStatCard,
  TURNOVER_BANDS,
  TURNOVER_MAX,
} from '@/components/ui/charts/SpeedometerStatCard';

export interface PercentGaugeProps {
  label: string;
  /** `null` = sem dados: ponteiro no início, «—» e a legenda «Sem dados». */
  value: number | null;
  /** `turnover` usa a escala 0–30%; `lower` = quanto mais baixo, melhor. */
  scale?: 'higher' | 'lower' | 'turnover';
}

export function PercentGauge({
  label,
  value,
  scale = 'higher',
}: PercentGaugeProps) {
  const turnover = scale === 'turnover';
  return (
    <SpeedometerStatCard
      label={label}
      labelClassName="text-black text-center"
      value={value ?? 0}
      max={turnover ? TURNOVER_MAX : 100}
      bands={
        turnover
          ? TURNOVER_BANDS
          : scale === 'lower'
            ? INVERSE_RATE_BANDS
            : RATE_BANDS
      }
      display={value === null ? '—' : `${value}%`}
      caption={value === null ? 'Sem dados' : undefined}
    />
  );
}
