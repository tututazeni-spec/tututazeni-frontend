// components/analytics/PDIAnalyticsView.tsx
// Separador "PDI" — GET /analytics/pdi (organização inteira). Complementa
// components/analytics/ManagerView.tsx, que só mostra PDI à escala da
// equipa do gestor autenticado. Endpoint já existia sem consumidor.

'use client';

import { ProgressBar } from '@/components/ui/ProgressBar';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Card, CardBody } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import {
  ACTION_CFG,
  STATUS_CFG as PLAN_STATUS_CFG,
} from '@/components/development-plans/constants';
import type {
  ActionType,
  PlanStatus,
} from '@/components/development-plans/types';
import type { PDIAnalytics } from './types';
import { AlertTriangle, CheckCircle2, Clock, FileClock } from 'lucide-react';

// Ordem do ciclo de vida; estados com 0 também aparecem.
const STATUS_ORDER: PlanStatus[] = [
  'DRAFT',
  'PENDING_APPROVAL',
  'ACTIVE',
  'COMPLETED',
  'CANCELLED',
];

const STATUS_BAR_COLOR: Partial<Record<PlanStatus, string>> = {
  DRAFT: '#64748b',
  PENDING_APPROVAL: '#F28C28',
  ACTIVE: '#16A765',
  COMPLETED: '#1267B8',
  CANCELLED: '#C23A52',
};

const ACTION_BAR_COLOR: Record<ActionType, string> = {
  COURSE: '#1267B8',
  MENTORING: '#7C3AED',
  COACHING: '#F28C28',
  READING: '#16A765',
  PROJECT: '#C23A52',
  JOB_ROTATION: '#0D9488',
  MICROLEARNING: '#DB2777',
  WORKSHOP: '#EAB308',
  CERTIFICATION: '#0F1F3D',
  OTHER: '#64748b',
};

export function PDIAnalyticsView() {
  const { data, isLoading } = useApiQuery<PDIAnalytics>(
    queryKeys.analyticsPage.pdi(),
    '/analytics/pdi',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (isLoading || !data) return <Skeleton rows={4} />;

  // Todos os tipos que o formulário de PDI oferece (ACTION_CFG), incluindo 0.
  const countByType = new Map(data.actionsByType.map((a) => [a.type, a.count]));
  const actionsByType = (Object.keys(ACTION_CFG) as ActionType[]).map(
    (type) => ({ type, count: countByType.get(type) ?? 0 }),
  );

  const totalActions = actionsByType.reduce((sum, a) => sum + a.count, 0);

  const statuses = STATUS_ORDER;
  const totalPlans = statuses.reduce(
    (sum, status) => sum + (data.byStatus[status] ?? 0),
    0,
  );
  const pct = (n: number) =>
    totalPlans > 0 ? Math.round((n / totalPlans) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <NavyStatCard
          href="/development-plans?tab=team"
          icon={FileClock}
          label="Rascunhos parados há mais de 30 dias"
          value={data.staleDrafts}
          tone="orange"
        />
        <NavyStatCard
          href="/development-plans?tab=team"
          icon={AlertTriangle}
          label="Acções atrasadas"
          value={data.overdueActions}
          tone="red"
        />
        <NavyStatCard
          href="/development-plans?tab=team"
          icon={CheckCircle2}
          label="Concluídos este mês"
          value={data.completedThisMonth}
          tone="green"
        />
        <SpeedometerStatCard
          label="Taxa de conclusão (excl. rascunhos e cancelados)"
          value={data.completionRate}
          bands={RATE_BANDS}
          labelClassName="text-black"
          display={`${Math.round(data.completionRate)}%`}
        />
        <SpeedometerStatCard
          label="Progresso médio (PDIs activos)"
          value={data.avgProgress}
          bands={RATE_BANDS}
          labelClassName="text-black"
          display={`${Math.round(data.avgProgress)}%`}
        />
        <NavyStatCard
          href="/development-plans?tab=team"
          icon={Clock}
          label="PDIs activos com prazo ultrapassado"
          value={data.overduePlans}
          tone="red"
        />
      </div>

      {/* Estado dos PDIs */}
      <Card className="overflow-hidden">
        <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
          PDIs por estado · {totalPlans} no total
        </div>
        <CardBody>
          <div className="space-y-3">
            {statuses.map((status, i) => {
              const count = data.byStatus[status] ?? 0;
              return (
                <div key={status}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs text-ink">
                    <span className="font-medium">
                      {PLAN_STATUS_CFG[status]?.label ?? status}
                    </span>
                    <span className="flex shrink-0 gap-2 font-body tabular-nums">
                      <span className="w-6 font-bold">{count}</span>
                      <span className="w-9">{pct(count)}%</span>
                    </span>
                  </div>
                  <ProgressBar
                    value={pct(count)}
                    color={STATUS_BAR_COLOR[status]}
                    className="h-2"
                    delay={0.2 + i * 0.15}
                    replay
                  />
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {/* Acções por tipo */}
      <Card className="overflow-hidden">
        <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
          Acções por tipo · {totalActions} no total
        </div>
        <CardBody>
          <div className="space-y-3">
            {actionsByType.map((a, i) => {
              const share =
                totalActions > 0
                  ? Math.round((a.count / totalActions) * 100)
                  : 0;
              return (
                <div key={a.type}>
                  <div className="mb-1 flex items-center justify-between gap-2 text-xs text-ink">
                    <span className="font-medium">
                      {ACTION_CFG[a.type].label}
                    </span>
                    <span className="flex shrink-0 gap-2 font-body tabular-nums">
                      <span className="w-6 font-bold">{a.count}</span>
                      <span className="w-9">{share}%</span>
                    </span>
                  </div>
                  <ProgressBar
                    value={share}
                    color={ACTION_BAR_COLOR[a.type]}
                    className="h-2"
                    delay={0.2 + i * 0.15}
                    replay
                  />
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
