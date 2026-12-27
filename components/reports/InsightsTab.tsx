// components/reports/InsightsTab.tsx
// Tab "Insights IA": alertas inteligentes gerados automaticamente.
// Extraído de app/(platform)/reports/page.tsx.

'use client';

import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { friendlyMessage } from '@/lib/errorReporting';
import { AlertCard, type AlertCardVariant } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { defaultRange } from './utils';
import type { InsightsData } from './types';

const SEV_VARIANT: Record<string, AlertCardVariant> = {
  HIGH: 'danger',
  MEDIUM: 'warning',
  LOW: 'success',
};

// Rótulos apenas para exibição — as chaves (ins.severity, ins.type) devem
// permanecer em inglês, pois são usadas como chave de lookup em SEV_VARIANT.
const SEV_LABEL: Record<string, string> = {
  HIGH: 'Prioridade alta',
  MEDIUM: 'Prioridade média',
  LOW: 'Prioridade baixa',
};

const TYPE_LABEL: Record<string, string> = {
  LEARNING: 'Aprendizado',
  PERFORMANCE: 'Performance',
  TALENT: 'Talento',
  ENGAGEMENT: 'Envolvimento',
};

export function InsightsTab() {
  const range = defaultRange(1);
  const {
    data,
    error,
    isLoading: loading,
    refetch,
  } = useApiQuery<InsightsData>(
    queryKeys.reports.insights({ from: range.from, to: range.to }),
    '/reports/insights',
    {
      params: { from: range.from, to: range.to },
      staleTime: STALE_TIME.SEMI_STATIC,
    },
  );

  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-3"
        itemClassName="skeleton-shimmer h-20 rounded-card"
      />
    );

  if (error)
    return (
      <AlertCard
        variant="danger"
        title="Não foi possível carregar as análises"
        message={friendlyMessage(error)}
        onAction={() => refetch()}
        actionLabel="Tentar novamente"
      />
    );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-display font-semibold text-ink">
          Análises Inteligentes
        </h3>
        <Badge intent="info">{data?.count ?? 0} Principais Conclusões</Badge>
      </div>

      {(data?.insights ?? []).length === 0 && (
        <AlertCard
          variant="success"
          title="Organização saudável"
          message="Sem alertas críticos identificados."
        />
      )}

      {(data?.insights ?? []).map((ins, i) => (
        <AlertCard
          key={i}
          variant={SEV_VARIANT[ins.severity] ?? 'success'}
          title={`${TYPE_LABEL[ins.type] ?? ins.type} · ${SEV_LABEL[ins.severity] ?? ins.severity}`}
          message={ins.message}
          detail={
            ins.recommendation
              ? `Recomendação: ${ins.recommendation}`
              : undefined
          }
        />
      ))}
    </div>
  );
}
