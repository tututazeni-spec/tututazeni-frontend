// components/roi-impact/ScenarioDetailModal.tsx
// Detalhe de um cenário simulado (docs/roi-impact.md §8): custo/benefício
// esperado, proveniência do benefício (análise de referência ou premissa
// manual) e as três projecções Otimista/Realista/Pessimista.

'use client';

import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Badge } from '@/components/ui/Badge';
import { PlacarModal } from './PlacarModal';
import {
  fmt$,
  INITIATIVE_TYPE_LABELS,
  SCENARIO_CASE_INTENTS,
  SCENARIO_CASE_LABELS,
} from './utils';
import type { ScenarioDetail, ScenarioProjections } from './types';

export interface ScenarioDetailModalProps {
  id: number;
  onClose: () => void;
}

export function ScenarioDetailModal({ id, onClose }: ScenarioDetailModalProps) {
  const { data, isLoading } = useApiQuery<ScenarioDetail>(
    queryKeys.roiImpact.scenario(id),
    `/roi-impact/scenarios/${id}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const hasInfo = Boolean(
    data?.basedOnAnalysis || data?.assumptions || data?.note,
  );

  return (
    <PlacarModal
      title={data?.name}
      fallbackTitle="Cenário"
      description="Cenários & Simulações"
      loading={isLoading || !data}
      onClose={onClose}
      highlights={
        data
          ? [
              { label: 'Custo estimado', value: fmt$(data.estimatedCost) },
              {
                label: 'Benefício esperado',
                value:
                  data.expectedBenefit != null
                    ? fmt$(data.expectedBenefit)
                    : '—',
              },
            ]
          : []
      }
      rows={
        data
          ? [
              {
                label: 'Iniciativa',
                value:
                  INITIATIVE_TYPE_LABELS[data.initiativeType] ??
                  data.initiativeType,
              },
              {
                label: 'Público-alvo',
                value: `${data.targetAudienceCount ?? '—'} colaborador(es)`,
              },
              ...(data.description
                ? [{ label: 'Descrição', value: data.description }]
                : []),
            ]
          : []
      }
      info={
        data && hasInfo ? (
          <>
            {data.basedOnAnalysis && (
              <p>
                Benefício projectado a partir da análise de ROI{' '}
                <strong>{data.basedOnAnalysis.name}</strong>
                {data.basedOnAnalysis.roiPercent != null && (
                  <> (ROI medido: {data.basedOnAnalysis.roiPercent}%)</>
                )}
                .
              </p>
            )}
            {data.assumptions && (
              <p>
                <strong>Premissas assumidas:</strong> {data.assumptions}
              </p>
            )}
            {data.note && <p>{data.note}</p>}
          </>
        ) : undefined
      }
    >
      {data?.projections ? (
        <div className="mt-3 overflow-x-auto rounded-card bg-surface text-ink">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-ink-muted">
                <th className="px-3 py-2">Cenário</th>
                <th className="px-3 py-2">Custo</th>
                <th className="px-3 py-2">Benefício</th>
                <th className="px-3 py-2">ROI</th>
                <th className="px-3 py-2">Payback</th>
              </tr>
            </thead>
            <tbody>
              {(
                Object.keys(data.projections) as (keyof ScenarioProjections)[]
              ).map((k) => {
                const p = data.projections![k];
                return (
                  <tr key={k} className="border-b border-border last:border-0">
                    <td className="px-3 py-2">
                      <Badge solid intent={SCENARIO_CASE_INTENTS[k]}>
                        {SCENARIO_CASE_LABELS[k]}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">{fmt$(p.cost)}</td>
                    <td className="px-3 py-2">{fmt$(p.benefit)}</td>
                    <td className="px-3 py-2 font-semibold">{p.roiPercent}%</td>
                    <td className="px-3 py-2">
                      {p.paybackMonths != null
                        ? `${p.paybackMonths} meses`
                        : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-3 rounded-card bg-white/10 px-3 py-2 text-center text-sm">
          Sem projecção calculada — falta benefício esperado.
        </p>
      )}
    </PlacarModal>
  );
}
