// components/executive-reports/SourcesMatrix.tsx
// Matriz de integração por módulo (docs/Executive_Reports.md §4.1): que dados
// cada módulo fornece, se a ligação já existe e quantos registos há no âmbito
// do utilizador. Ligações por fazer aparecem como "Planeado" — nunca com dados
// inventados.

'use client';

import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Skeleton } from '@/components/ui/Skeleton';
import { QueryError } from '@/components/ui/QueryError';
import { Badge, type BadgeProps } from '@/components/ui/Badge';
import type {
  ExecutiveFilters,
  SourceStatus,
  SourcesResponse,
} from './dashboardTypes';
import { filtersToParams } from './filtersToParams';
import { formatDateTime, moduleLabel } from './kpiFormat';

const STATUS_LABEL: Record<SourceStatus, string> = {
  INTEGRATED: 'Integrado',
  PLANNED: 'Planeado',
  CONTEXT: 'Contexto',
  REPLACED: 'Substituído',
};

const STATUS_INTENT: Record<SourceStatus, BadgeProps['intent']> = {
  INTEGRATED: 'success',
  PLANNED: 'neutral',
  CONTEXT: 'info',
  REPLACED: 'warning',
};

export function SourcesMatrix({ filters }: { filters: ExecutiveFilters }) {
  const params = filtersToParams(filters);
  const q = useApiQuery<SourcesResponse>(
    queryKeys.executiveReports.sources(params),
    '/executive-reports/sources',
    { params, staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (q.isLoading)
    return (
      <Skeleton
        rows={1}
        wrapperClassName=""
        itemClassName="h-40 rounded-card bg-surface-sunken"
      />
    );
  if (q.error || !q.data)
    return <QueryError error={q.error} onRetry={() => q.refetch()} />;

  const { summary, sources, checkedAt } = q.data;

  return (
    <div className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 bg-brand-dark px-5 py-3">
        <h3 className="font-body font-semibold text-white">
          Integração com os módulos
        </h3>
        <span className="font-body text-xs text-white">
          verificado {formatDateTime(checkedAt)}
        </span>
      </div>
      <div className="p-5">
        <p className="mb-4 font-body text-xs text-ink-muted">
          {summary.integrated} de {summary.total} módulos integrados (
          {summary.withData} com registos) · {summary.planned} planeados. Os
          indicadores só usam módulos integrados.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border font-body text-xs text-ink-muted">
                <th className="py-2 pr-3 font-medium">Módulo</th>
                <th className="py-2 pr-3 font-medium">Estado</th>
                <th className="py-2 pr-3 font-medium">Registos</th>
                <th className="py-2 pr-3 font-medium">Dados consumidos</th>
                <th className="py-2 font-medium">Usado em</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sources.map((s) => (
                <tr key={s.module} className="align-top font-body text-xs">
                  <td className="py-2 pr-3 font-medium text-ink">
                    {moduleLabel(s.module)}
                  </td>
                  <td className="py-2 pr-3">
                    <Badge intent={STATUS_INTENT[s.status]} solid dot={false}>
                      {STATUS_LABEL[s.status]}
                    </Badge>
                  </td>
                  <td className="py-2 pr-3 text-ink">
                    {s.recordCount === null
                      ? '—'
                      : s.recordCount.toLocaleString('pt-PT')}
                  </td>
                  <td className="py-2 pr-3 text-ink-muted">
                    {s.consumes}
                    {s.note && (
                      <span className="mt-0.5 block text-ink-faint">
                        {s.note}
                      </span>
                    )}
                  </td>
                  <td className="py-2 text-ink-muted">
                    {s.usedBy.length > 0 ? s.usedBy.join(', ') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
