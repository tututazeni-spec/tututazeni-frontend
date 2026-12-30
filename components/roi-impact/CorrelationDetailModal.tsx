// components/roi-impact/CorrelationDetailModal.tsx
// Detalhe de uma correlação executada (docs/roi-impact.md §7): variáveis,
// período, amostra, coeficiente, significância e gráfico de dispersão —
// sempre com o aviso de que correlação não implica causalidade.

'use client';

import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { PlacarModal } from './PlacarModal';
import { ScatterPlot } from './ScatterPlot';
import { correlationStrengthLabel } from './utils';
import type { CorrelationDetail } from './types';
import { formatDateNumeric } from '@/lib/format';

export interface CorrelationDetailModalProps {
  id: number;
  onClose: () => void;
}

export function CorrelationDetailModal({
  id,
  onClose,
}: CorrelationDetailModalProps) {
  const { data, isLoading } = useApiQuery<CorrelationDetail>(
    queryKeys.roiImpact.correlation(id),
    `/roi-impact/correlations/${id}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  return (
    <PlacarModal
      title={data?.label}
      fallbackTitle="Correlação"
      description="Correlações"
      loading={isLoading || !data}
      onClose={onClose}
      highlights={
        data
          ? [
              {
                label: 'Coeficiente',
                value: data.coefficient ?? '—',
                hint:
                  data.coefficient != null
                    ? `Correlação ${correlationStrengthLabel(data.coefficient)}`
                    : null,
              },
              { label: 'Amostra', value: data.sampleSize },
            ]
          : []
      }
      rows={
        data
          ? [
              { label: 'Variável X', value: data.xLabel },
              { label: 'Variável Y', value: data.yLabel },
              {
                label: 'Período',
                value: `${formatDateNumeric(data.periodStart)} a ${formatDateNumeric(data.periodEnd)}`,
              },
              {
                label: 'Significância',
                value: data.pValue != null ? `p = ${data.pValue}` : 'Sem dados',
                hint:
                  data.pValue != null
                    ? data.significant
                      ? 'Significativo'
                      : 'Não significativo'
                    : null,
              },
            ]
          : []
      }
      info={
        <>
          {data?.note && <p>{data.note}</p>}
          <p>
            Correlação não implica causalidade — leitura interpretativa, nunca
            automática.
          </p>
        </>
      }
    >
      {data &&
        (data.dataPoints.length > 0 ? (
          <div className="mt-3 rounded-card bg-surface p-3 text-ink">
            <ScatterPlot
              points={data.dataPoints}
              xLabel={data.xLabel}
              yLabel={data.yLabel}
            />
          </div>
        ) : (
          <p className="mt-3 rounded-card bg-white/10 px-3 py-2 text-center text-sm">
            Não há pontos para desenhar o gráfico neste período. Experimenta um
            período mais alargado.
          </p>
        ))}
    </PlacarModal>
  );
}
