// components/analytics/ManagerView.tsx
// Separador "Equipa" — alertas, KPIs de gestor e tabs (equipa/9-box/
// gaps de competências). Dados próprios + apresentação. Extraído de
// app/(platform)/analytics/page.tsx. Migrado para a fundação de
// design. Lacunas: uma linha por competência, cada barra com a sua cor
// (colorAt); a severidade é comunicada pelo texto "Lacuna: N" adjacente.

'use client';

import { useState } from 'react';
import { Users, TrendingUp } from 'lucide-react';
import { NineBoxTab } from '@/components/development-plans/NineBoxTab';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useHasRole } from '@/hooks/useCurrentRole';
import { colorAt } from '@/lib/chartColors';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { ADMIN_ROLES } from '@/lib/roles';
import { AlertCard, type AlertCardVariant } from '@/components/ui/AlertCard';
import { Avatar } from '@/components/ui/Avatar';
import { Card, CardBody } from '@/components/ui/Card';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { PeriodPills } from '@/components/ui/Pills';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { TeamNineBox } from './TeamNineBox';
import type { ManagerDashboard } from './types';
import { EmptyState } from '@/components/ui/EmptyState';

interface AlertCopy {
  variant: AlertCardVariant;
  title: string;
  hint: string;
}

const ALERT_COPY: Record<string, AlertCopy> = {
  OVERDUE_ACTIONS: {
    variant: 'danger',
    title: 'Acções de PDI atrasadas',
    hint: 'Reveja os prazos com a equipa.',
  },
  LOW_COMPLETION: {
    variant: 'warning',
    title: 'Conclusão de cursos baixa',
    hint: 'Acompanhe os cursos em curso da equipa.',
  },
};

const DEFAULT_ALERT_COPY: AlertCopy = {
  variant: 'warning',
  title: 'Alerta da equipa',
  hint: 'Acompanhe a situação com a equipa.',
};

export function ManagerView() {
  const [tab, setTab] = useState<'overview' | 'ninebox' | 'gaps'>('overview');
  const { data, isLoading } = useApiQuery<ManagerDashboard>(
    queryKeys.analyticsPage.manager(),
    '/analytics/manager',
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const canSeeOrgNineBox = useHasRole(ADMIN_ROLES);

  if (isLoading || !data) return <Skeleton rows={4} />;

  const { metrics, alerts, competencyGaps, nineBox } = data;

  return (
    <div className="space-y-5">
      {/* Alertas */}
      {alerts.map((a) => {
        const copy = ALERT_COPY[a.type] ?? DEFAULT_ALERT_COPY;
        return (
          <AlertCard
            key={a.type}
            variant={copy.variant}
            title={copy.title}
            message={`${a.message}. ${copy.hint}`}
          />
        );
      })}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <NavyStatCard
          href="/users"
          label="Equipa"
          value={metrics.headcount}
          tone="blue"
          icon={Users}
        />
        <SpeedometerStatCard
          label="PDIs Activos"
          value={metrics.pdiAdoptionRate}
          bands={RATE_BANDS}
          display={`${Math.round(metrics.pdiAdoptionRate)}%`}
        />
        <SpeedometerStatCard
          label="Conclusão Cursos"
          value={metrics.completionRate}
          bands={RATE_BANDS}
          display={`${Math.round(metrics.completionRate)}%`}
        />
        <NavyStatCard
          href="/evaluation"
          label="Desempenho Médio"
          value={metrics.avgPerformance}
          tone="orange"
          icon={TrendingUp}
        />
      </div>

      {/* Tabs */}
      <PeriodPills
        label="Equipa"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'overview', label: 'Equipa' },
          {
            value: 'ninebox',
            label: 'Matriz de Desempenho e Potencial (9-Box)',
          },
          { value: 'gaps', label: 'Lacunas de Competências' },
        ]}
      />

      {tab === 'overview' && (
        <div className="space-y-2">
          {data.team.map((u) => (
            <div
              key={u.id}
              className="flex items-center gap-3 rounded-card border border-border bg-surface px-4 py-3"
            >
              <Avatar
                name={u.fullName}
                url={u.avatarUrl ?? undefined}
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-ink">{u.fullName}</div>
                <div className="text-xs text-ink-faint">
                  {u.position?.name} · {u.department?.name}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'ninebox' && (
        <ErrorBoundary source="analytics.NineBox">
          {canSeeOrgNineBox ? (
            <NineBoxTab gridOnly />
          ) : (
            <TeamNineBox data={nineBox} />
          )}
        </ErrorBoundary>
      )}

      {tab === 'gaps' && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Top De Lacunas de Competências
          </div>
          <CardBody>
            <div className="space-y-3">
              {competencyGaps.map((g, idx) => (
                <div key={g.name} className="flex items-center gap-3">
                  <div className="w-64 flex-shrink-0 break-words text-xs text-ink-muted">
                    {g.name}
                  </div>
                  <div className="flex-1">
                    <ProgressBar
                      value={Math.min(g.avgGap * 20, 100)}
                      color={colorAt(idx)}
                    />
                  </div>
                  <div className="w-16 flex-shrink-0 text-right font-body text-xs tabular-nums text-ink">
                    Lacuna: {g.avgGap}
                  </div>
                  <div className="w-16 flex-shrink-0 text-xs text-ink">
                    {g.count} {g.count === 1 ? 'pessoa' : 'pessoas'}
                  </div>
                </div>
              ))}
              {competencyGaps.length === 0 && (
                <EmptyState
                  variant="inline"
                  title="Sem lacunas identificadas"
                />
              )}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
