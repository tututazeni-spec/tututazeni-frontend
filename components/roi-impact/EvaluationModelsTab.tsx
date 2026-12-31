// components/roi-impact/EvaluationModelsTab.tsx
// Tab "Modelos de Avaliação" (docs/roi-impact.md §4): biblioteca de
// metodologias (Kirkpatrick/Phillips/personalizado) usadas para medir
// impacto/ROI. O modelo por omissão ("Kirkpatrick + Phillips (padrão)") é
// semeado em prisma/seed.ts, não aqui — esta tab só lista/edita o que a API
// devolve.

'use client';

import { fmt$ } from './utils';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useApiQuery, useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { PALETTE } from '@/components/onboarding/TemplateCard';
import {
  LiveListCard,
  LIVE_BTN_PRIMARY,
  LIVE_BTN_SECONDARY,
} from '@/components/live-classes/LiveListCard';
import { RoiEvaluationModelModal } from './RoiEvaluationModelModal';
import { INITIATIVE_TYPE_LABELS, ROI_MODEL_STATUS_LABELS } from './utils';
import type { RoiEvaluationModelRow } from './types';

export function EvaluationModelsTab() {
  const notify = useToast();
  const [modalModel, setModalModel] = useState<
    RoiEvaluationModelRow | 'new' | null
  >(null);

  const { data: models, isLoading: loading } = useApiQuery<
    RoiEvaluationModelRow[]
  >(queryKeys.roiImpact.evaluationModels(), '/roi-impact/evaluation-models', {
    staleTime: STALE_TIME.SEMI_STATIC,
  });

  const toggleStatus = useApiMutation(
    (m: RoiEvaluationModelRow) =>
      apiClient.patch(`/roi-impact/evaluation-models/${m.id}`, {
        status: m.status === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO',
      }),
    {
      invalidateKeys: [queryKeys.roiImpact.evaluationModels()],
      optimistic: {
        key: queryKeys.roiImpact.evaluationModels(),
        update: (prev: RoiEvaluationModelRow[] | undefined, m) =>
          prev?.map((x) =>
            x.id === m.id
              ? {
                  ...x,
                  status:
                    m.status === 'ACTIVO'
                      ? ('INACTIVO' as const)
                      : ('ACTIVO' as const),
                }
              : x,
          ),
      },
      onSuccess: () =>
        notify({ title: 'Estado actualizado', intent: 'success' }),
      onError: (e) =>
        notify({
          title: 'Erro ao actualizar',
          description: e.message,
          intent: 'danger',
        }),
    },
  );

  if (loading)
    return (
      <Skeleton
        rows={3}
        wrapperClassName="space-y-3"
        itemClassName="h-24 rounded-card bg-surface-sunken"
      />
    );

  const rows = models ?? [];
  const colorIndex = new Map(
    rows
      .map((m) => m.id)
      .sort((x, y) => x - y)
      .map((id, i) => [id, i]),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="font-body text-sm text-ink-muted">
          {rows.length} modelo(s) — metodologia usada para medir impacto/ROI com
          rigor e comparabilidade
        </p>
        <Button size="sm" onClick={() => setModalModel('new')}>
          <Plus size={14} strokeWidth={1.75} className="mr-1" />
          Novo Modelo
        </Button>
      </div>

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            title="Sem modelos de avaliação ainda"
            description="Cria o primeiro modelo para configurar a metodologia usada nas análises de ROI."
            className="border-none"
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((m) => {
            // Pela ordem de criação, para não repetir cores (até 8 modelos).
            const [, from, to] =
              PALETTE[colorIndex.get(m.id)! % PALETTE.length];
            const a = m.applicability;
            const applies = [
              a?.initiativeTypes
                ?.map((t) => INITIATIVE_TYPE_LABELS[t] ?? t)
                .join(', '),
              a?.criticality?.join(', '),
              a?.minCost != null ? `custo ≥ ${fmt$(a.minCost)}` : null,
            ]
              .filter(Boolean)
              .join(' · ');
            return (
              <LiveListCard
                key={m.id}
                fullText
                collapsible
                collapseSubtitle
                colors={[from, to]}
                stateLabel={ROI_MODEL_STATUS_LABELS[m.status] ?? m.status}
                stateColor={m.status === 'ACTIVO' ? '#34D399' : '#CBD5E1'}
                title={m.name}
                subtitle={m.description}
                thumbnailUrl="/images/kirkpatrick.jpeg"
                imageAlt={`Modelo de avaliação ${m.name}`}
                fields={[
                  {
                    label: 'Níveis',
                    value: String(m.levels.length),
                    highlight: true,
                  },
                  {
                    label: 'Obrigatórios',
                    value: String(m.levels.filter((l) => l.mandatory).length),
                    highlight: true,
                  },
                  ...m.levels.map((l) => ({
                    label: `L${l.level} ${l.name}`,
                    value: `${l.weight}%`,
                    hint: l.mandatory ? 'Obrigatório' : 'Opcional',
                  })),
                  {
                    label: 'Aplicável a',
                    value: applies || 'Todas as iniciativas',
                  },
                ]}
                footer={
                  <>
                    <button
                      type="button"
                      className={LIVE_BTN_PRIMARY}
                      onClick={() => setModalModel(m)}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className={LIVE_BTN_SECONDARY}
                      disabled={toggleStatus.isPending}
                      onClick={() => toggleStatus.mutate(m)}
                    >
                      {m.status === 'ACTIVO' ? 'Desativar' : 'Ativar'}
                    </button>
                  </>
                }
              />
            );
          })}
        </div>
      )}

      {modalModel && (
        <RoiEvaluationModelModal
          model={modalModel === 'new' ? undefined : modalModel}
          onClose={() => setModalModel(null)}
        />
      )}
    </div>
  );
}
