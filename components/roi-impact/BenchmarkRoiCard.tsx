// components/roi-impact/BenchmarkRoiCard.tsx
// Card "ROI médio da Academia INNOVA" (aba Indicadores de referência), com o
// mesmo desenho do card "ROI médio por ciclo/ano".

'use client';

import { AlertCard } from '@/components/ui/AlertCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { InfoToggle } from './InfoToggle';
import { CardShell, RoiRing } from './RoiBreakdownCards';

const RING_COLOR = '#2F80ED';

interface BenchmarkRoiCardProps {
  avgRoi: number | null;
  sampleSize: number;
}

export function BenchmarkRoiCard({
  avgRoi,
  sampleSize,
}: BenchmarkRoiCardProps) {
  return (
    <CardShell title="ROI médio da Academia INNOVA">
      <div className="flex flex-col items-center gap-2">
        {avgRoi == null ? (
          <EmptyState variant="inline" title="Sem análises de ROI calculadas" />
        ) : (
          <RoiRing
            avg={avgRoi}
            label={`ROI médio da Academia: ${avgRoi}%`}
            parts={[{ key: 'academia', weight: 1, color: RING_COLOR }]}
          />
        )}
        <p className="flex items-center gap-2 font-body text-sm text-ink-muted">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: RING_COLOR }}
          />
          Amostra: {sampleSize} análise(s)
        </p>
      </div>
      <div className="mt-3">
        <InfoToggle tone="light">
          <AlertCard
            variant="info"
            compact
            title="Como é calculado"
            message="Média das análises de ROI calculadas na Academia, usada como ponto de comparação com os benchmarks externos."
          />
        </InfoToggle>
      </div>
    </CardShell>
  );
}
