// components/evaluation/AnalyticsTab.tsx
// Separador "Analytics" — KPIs, distribuição de performance, top
// performers e score por departamento. Dados próprios (useApiQuery) +
// apresentação. Extraído de app/(platform)/evaluation/page.tsx.

'use client';

import { Activity, Star, Users, Trophy } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Avatar } from '@/components/ui/Avatar';
import { Card, CardBody } from '@/components/ui/Card';
import { CountUp } from '@/components/ui/CountUp';
import { RingArc } from '@/components/ui/RingArc';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { SCORE_COLOR } from './constants';
import type { AnalyticsData } from './types';

const DISTRIBUTION_CONFIG = [
  {
    key: 'exceptional',
    label: 'Excepcional',
    stroke: 'stroke-success',
    textColor: 'text-success-ink',
  },
  {
    key: 'above',
    label: 'Acima',
    stroke: 'stroke-info',
    textColor: 'text-info-ink',
  },
  {
    key: 'expected',
    label: 'Esperado',
    stroke: 'stroke-warning',
    textColor: 'text-warning-ink',
  },
  {
    key: 'below',
    label: 'Abaixo',
    stroke: 'stroke-danger',
    textColor: 'text-danger-ink',
  },
] as const;

export function AnalyticsTab() {
  const { data, isLoading: loading } = useApiQuery<AnalyticsData>(
    queryKeys.evaluation.analytics(),
    '/evaluations/analytics/dashboard',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-4"
        itemClassName="skeleton-shimmer h-[155px] rounded-panel"
      />
    );
  if (!data?.hasData)
    return (
      <EmptyState
        title="Sem dados disponíveis"
        description={
          data?.message ??
          'Ainda não existem avaliações suficientes para gerar analytics.'
        }
      />
    );

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <NavyStatCard
          icon={Users}
          label="Participantes"
          value={data.kpis.totalParticipants}
          tone="blue"
        />
        <NavyStatCard
          icon={Star}
          label="Pontuação Média"
          value={data.kpis.avgScore?.toFixed(1) ?? '–'}
          tone="orange"
        />
        <SpeedometerStatCard
          label="Taxa Participação"
          value={data.kpis.participationRate}
          bands={RATE_BANDS}
          display={`${Math.round(data.kpis.participationRate)}%`}
        />
        <NavyStatCard
          icon={Activity}
          label="Total Avaliações"
          value={data.kpis.totalEvaluations}
          tone="blue"
        />
      </div>

      {/* Distribution */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
          Distribuição de Performance
        </div>
        <CardBody>
          <div className="grid grid-cols-2 gap-y-6 md:grid-cols-4 md:gap-y-0 md:divide-x md:divide-border">
            {DISTRIBUTION_CONFIG.map((d) => {
              const total = Object.values(data.distribution).reduce(
                (a, b) => a + b,
                0,
              );
              const pct =
                total > 0
                  ? Math.round((data.distribution[d.key] / total) * 100)
                  : 0;
              const R = 52;
              const C = 2 * Math.PI * R;
              return (
                <div
                  key={d.key}
                  className="flex flex-col items-center px-2 py-1"
                >
                  <div className="relative h-32 w-32">
                    <svg
                      viewBox="0 0 120 120"
                      className="h-full w-full -rotate-90"
                      aria-hidden
                    >
                      <circle
                        cx="60"
                        cy="60"
                        r={R}
                        fill="none"
                        strokeWidth="9"
                        className={`${d.stroke} opacity-20`}
                      />
                      <RingArc
                        cx="60"
                        cy="60"
                        r={R}
                        fill="none"
                        strokeWidth="9"
                        strokeLinecap="round"
                        dash={`${(pct / 100) * C} ${C}`}
                        circ={C}
                        className={d.stroke}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold leading-none text-ink">
                        <CountUp value={String(data.distribution[d.key])} />
                      </span>
                      <span className="mt-1 text-micro text-ink-muted">
                        {d.label}
                      </span>
                      <span className={`text-micro font-medium ${d.textColor}`}>
                        <CountUp value={`${pct}%`} />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top performers */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide flex items-center gap-2">
            <Trophy
              size={16}
              strokeWidth={1.75}
              className="inline align-[-2px]"
            />{' '}
            Top Performers
          </div>
          <CardBody>
            <div className="space-y-2">
              {(data.topPerformers ?? []).slice(0, 8).map((p, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-ink-faint w-5 text-right">
                    #{i + 1}
                  </span>
                  <Avatar
                    name={p.user?.fullName ?? '?'}
                    url={p.user?.avatarUrl}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-ink truncate">
                      {p.user?.fullName}
                    </p>
                    <p className="text-micro text-ink-faint">
                      {p.user?.department?.name}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-bold ${SCORE_COLOR(p.avgScore)}`}
                    >
                      {p.avgScore.toFixed(1)}
                    </p>
                    <p className="text-micro text-ink-faint">P{p.percentile}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>

        {/* By department */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Score por Departamento
          </div>
          <CardBody>
            <div className="space-y-2">
              {(data.byDepartment ?? []).map((d, i) => (
                <div key={i}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-ink-muted truncate">
                      {d.department}
                    </span>
                    <span className={`font-bold ${SCORE_COLOR(d.avgScore)}`}>
                      {d.avgScore.toFixed(1)}
                    </span>
                  </div>
                  <ProgressBar value={(d.avgScore / 5) * 100} color="#0F1F3D" />
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
