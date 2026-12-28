// components/executive-reports/StrategicPanel.tsx
// Separador "Indicadores Estratégicos" (docs/Executive_Reports.md §2, §3.1):
// KPIs com meta, resultado, desvio, limiares, fórmula e origem — a definição
// única de cada indicador fica visível ao utilizador.

'use client';

import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Skeleton } from '@/components/ui/Skeleton';
import { QueryError } from '@/components/ui/QueryError';
import { ProgressBars } from './charts/ProgressBars';
import { NavyReportCard } from './NavyReportCard';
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

  return (
    <NavyReportCard title={k.name} state={k.state}>
      <p className="mt-3 text-sm text-white sm:text-base">{k.description}</p>

      <dl className="mt-5 grid grid-cols-2 gap-y-4 sm:pr-4 md:grid-cols-5 md:divide-x md:divide-white/60">
        <Stat label="Resultado" value={formatKpiValue(k.value, k.unit)} first />
        <Stat
          label="Comparação"
          value={formatKpiValue(k.previousValue, k.unit)}
        />
        <Stat
          label="Variação"
          value={
            k.change === null
              ? 'Sem dados'
              : `${k.change > 0 ? '+' : ''}${k.change.toLocaleString('pt-PT')}`
          }
          tone={good === null ? undefined : good ? 'good' : 'bad'}
        />
        <Stat label="Meta" value={formatKpiValue(k.target, k.unit)} />
        <Stat
          label="Desvio"
          value={
            k.deviation === null
              ? '—'
              : `${k.deviation > 0 ? '+' : ''}${k.deviation.toLocaleString('pt-PT')}`
          }
        />
      </dl>

      <div
        className="mt-5 border-t pt-4 sm:pr-36"
        style={{ borderColor: 'rgba(96,165,250,0.65)' }}
      >
        <div className="flex gap-4">
          <span
            aria-hidden
            className="w-1.5 shrink-0 rounded-full"
            style={{ background: '#12e07f' }}
          />
          <div className="min-w-0 space-y-1 break-words text-xs text-white sm:text-[13px]">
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
  );
}

interface StatProps {
  label: string;
  value: string;
  tone?: 'good' | 'bad';
  /** Primeira coluna: encostada à esquerda, valor centrado sob o rótulo. */
  first?: boolean;
}

function Stat({ label, value, tone, first }: StatProps) {
  const color =
    tone === 'good' ? '#6ee7b7' : tone === 'bad' ? '#fda4b4' : '#fff';
  return (
    <div
      className={
        first ? 'flex flex-col items-start' : 'flex flex-col items-center px-2'
      }
    >
      <div className={first ? 'flex flex-col items-start' : 'contents'}>
        <dt className="text-sm font-medium text-white sm:text-base">{label}</dt>
        <dd
          className="mt-1 min-w-full text-center text-2xl font-bold leading-tight sm:text-3xl"
          style={{ color }}
        >
          {value}
        </dd>
      </div>
    </div>
  );
}
