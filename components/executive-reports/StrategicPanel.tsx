// components/executive-reports/StrategicPanel.tsx
// Separador "Indicadores Estratégicos" (docs/Executive_Reports.md §2, §3.1):
// KPIs com meta, resultado, desvio, limiares, fórmula e origem — a definição
// única de cada indicador fica visível ao utilizador.

'use client';

import { useState } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Skeleton } from '@/components/ui/Skeleton';
import { QueryError } from '@/components/ui/QueryError';
import { ProgressBars } from './charts/ProgressBars';
import { NavyReportCard } from './NavyReportCard';
import { NavyStat } from './NavyStat';
import { SourcesMatrix } from './SourcesMatrix';
import type {
  ExecutiveFilters,
  ExecutiveKpi,
  ExecutiveKpisResponse,
  GoalChartsResponse,
} from './dashboardTypes';
import { filtersToParams } from './filtersToParams';
import {
  changeIsGood,
  formatDateTime,
  formatKpiValue,
  moduleLabel,
} from './kpiFormat';

export interface StrategicPanelProps {
  filters: ExecutiveFilters;
}

export function StrategicPanel({ filters }: StrategicPanelProps) {
  const params = filtersToParams(filters);
  const q = useApiQuery<ExecutiveKpisResponse>(
    queryKeys.executiveReports.kpis(params),
    '/executive-reports/kpis',
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  const goalsQ = useApiQuery<GoalChartsResponse>(
    queryKeys.executiveReports.chartsGoals(params),
    '/executive-reports/charts/goals',
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  if (q.isLoading)
    return (
      <Skeleton
        rows={6}
        wrapperClassName="space-y-3"
        itemClassName="h-20 rounded-card bg-surface-sunken"
      />
    );
  if (q.error || !q.data)
    return <QueryError error={q.error} onRetry={() => q.refetch()} />;

  const goals = goalsQ.data;

  return (
    <div className="space-y-5">
      {goals && goals.vsTarget.length > 0 && (
        <NavyReportCard title="Realizado vs. meta">
          <ProgressBars
            rows={goals.vsTarget.map((g) => ({
              label: g.label,
              actual: g.actual,
              target: g.target,
              direction: g.direction === 'NEUTRAL' ? undefined : g.direction,
            }))}
          />
        </NavyReportCard>
      )}

      {goals && (
        <NavyReportCard title="Execução de planos">
          <ProgressBars
            rows={goals.execution.map((e) => ({
              label: e.label,
              actual: e.pct,
              detail: `${e.done} de ${e.total}`,
            }))}
          />
        </NavyReportCard>
      )}

      <div className="space-y-3">
        {q.data.kpis.map((k) => (
          <KpiStrategicCard key={k.code} kpi={k} />
        ))}
      </div>

      <SourcesMatrix filters={filters} />
    </div>
  );
}

function KpiStrategicCard({ kpi: k }: { kpi: ExecutiveKpi }) {
  const good = changeIsGood(k);
  const sign = k.direction === 'HIGHER_IS_BETTER' ? '<' : '>';
  // Fórmula, limiares e origem: ocultos por predefinição, o clique mostra-os.
  const [expanded, setExpanded] = useState(false);
  const toggle = () => setExpanded((v) => !v);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-expanded={expanded}
      title={
        expanded
          ? 'Ocultar fórmula, limiares e origem'
          : 'Mostrar fórmula, limiares e origem'
      }
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggle();
        }
      }}
      className="cursor-pointer rounded-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
    >
      <NavyReportCard title={k.name} state={k.state}>
        <p className="mt-5 text-xs leading-6 text-white">{k.description}</p>

        <dl className="mt-4 grid grid-cols-2 gap-4 md:gap-x-0 md:grid-cols-5 md:divide-x md:divide-white/60">
          <NavyStat
            label="Resultado"
            value={formatKpiValue(k.value, k.unit)}
            first
          />
          <NavyStat
            label="Comparação"
            value={formatKpiValue(k.previousValue, k.unit)}
          />
          <NavyStat
            label="Variação"
            value={
              k.change === null
                ? 'Sem dados'
                : `${k.change > 0 ? '+' : ''}${k.change.toLocaleString('pt-PT')}`
            }
            tone={good === null ? undefined : good ? 'good' : 'bad'}
          />
          <NavyStat label="Meta" value={formatKpiValue(k.target, k.unit)} />
          <NavyStat
            label="Desvio"
            value={
              k.deviation === null
                ? '—'
                : `${k.deviation > 0 ? '+' : ''}${k.deviation.toLocaleString('pt-PT')}`
            }
          />
        </dl>

        <div
          hidden={!expanded}
          className="mt-4 border-t pt-3 sm:pr-16"
          style={{ borderColor: 'rgba(96,165,250,0.65)' }}
        >
          <div className="flex gap-3">
            <span
              aria-hidden
              className="w-1 shrink-0 rounded-full"
              style={{ background: '#12e07f' }}
            />
            <div className="min-w-0 space-y-1 break-words text-xs text-white">
              <p>
                <span className="font-bold">Fórmula: </span>
                {k.formula}
              </p>
              {k.target !== null && (
                <p>
                  <span className="font-bold">Limiares: </span>
                  alerta {sign} {formatKpiValue(k.warningThreshold, k.unit)} ·
                  crítico {sign} {formatKpiValue(k.criticalThreshold, k.unit)}
                </p>
              )}
              <p>
                <span className="font-bold">Origem: </span>
                {k.sourceModules.map(moduleLabel).join(', ')} - actualizado{' '}
                {formatDateTime(k.lastUpdatedAt)}
              </p>
            </div>
          </div>
        </div>
      </NavyReportCard>
    </div>
  );
}
