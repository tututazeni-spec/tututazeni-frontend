// components/talent-development/AnalyticsTab.tsx
// Separador "Analytics" — KPIs, Talent Health Score, planos por status e
// top necessidades de formação. Dados próprios (useApiQuery) +
// apresentação. Extraído de app/(platform)/talent-development/page.tsx.
//
// Talent Health Score (grau A–D) e as barras de métricas: cor decorativa
// de estado (não série de dados) — mesmo tratamento do piloto engagement
// (GRADE_COLOR, ver components/engagement/constants.ts). A cor da barra
// de cada métrica cumpre a regra "ProgressBar é mono-cor" movendo o
// significado para o número percentual adjacente.

'use client';

import {
  CheckCircle,
  HeartHandshake,
  TriangleAlert,
  Users,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Card, CardBody } from '@/components/ui/Card';
import { KpiCard } from '@/components/ui/KpiCard';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { GRADE_COLOR } from './constants';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type { DashboardData, HealthScore } from './types';

const METRIC_LABELS: Record<string, string> = {
  pdpCoverage: 'Cobertura PDI',
  skillsAssessment: 'Habilidades Avaliadas',
  reviewedRate: 'Avaliados',
  mentoringRate: 'Mentoria',
  hiPoRatio: 'Proporção de Altos Potenciais',
};

// Uma cor por métrica (mesma paleta dos cartões de PDI), começando em azul
// para "Cobertura PDI".
const METRIC_COLORS: Record<string, string> = {
  pdpCoverage: '#1267B8', // azul
  skillsAssessment: '#0E9AA7', // turquesa
  reviewedRate: '#2E9E6B', // verde
  mentoringRate: '#7B5CD6', // roxo
  hiPoRatio: '#D9822B', // âmbar
};
const METRIC_COLOR_FALLBACK = '#5B7083';

// Estados do PDI em português, cada um na sua cor, com letra branca.
const PLAN_STATUS_COLOR: Record<string, string> = {
  DRAFT: '#6B7280',
  PENDING_APPROVAL: '#D9822B',
  ACTIVE: '#1267B8',
  PAUSED: '#7B5CD6',
  AT_RISK: '#D6455D',
  COMPLETED: '#2E9E6B',
  PARTIALLY_COMPLETED: '#0E9AA7',
  CANCELLED: '#4B5563',
  OVERDUE: '#B42318',
};

const PLAN_STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Rascunho',
  PENDING_APPROVAL: 'Aguarda aprovação',
  ACTIVE: 'Activo',
  PAUSED: 'Em pausa',
  AT_RISK: 'Em risco',
  COMPLETED: 'Concluído',
  PARTIALLY_COMPLETED: 'Parcialmente concluído',
  CANCELLED: 'Cancelado',
  OVERDUE: 'Em atraso',
};

// Classes completas (literais) para o Tailwind as detectar.
const PLAN_STATUS_CFG: StatusBadgeMap<string> = {
  DRAFT: { label: PLAN_STATUS_LABEL.DRAFT, cls: 'bg-[#6B7280] text-white' },
  PENDING_APPROVAL: {
    label: PLAN_STATUS_LABEL.PENDING_APPROVAL,
    cls: 'bg-[#D9822B] text-white',
  },
  ACTIVE: { label: PLAN_STATUS_LABEL.ACTIVE, cls: 'bg-[#1267B8] text-white' },
  PAUSED: { label: PLAN_STATUS_LABEL.PAUSED, cls: 'bg-[#7B5CD6] text-white' },
  AT_RISK: { label: PLAN_STATUS_LABEL.AT_RISK, cls: 'bg-[#D6455D] text-white' },
  COMPLETED: {
    label: PLAN_STATUS_LABEL.COMPLETED,
    cls: 'bg-[#2E9E6B] text-white',
  },
  PARTIALLY_COMPLETED: {
    label: PLAN_STATUS_LABEL.PARTIALLY_COMPLETED,
    cls: 'bg-[#0E9AA7] text-white',
  },
  CANCELLED: {
    label: PLAN_STATUS_LABEL.CANCELLED,
    cls: 'bg-[#4B5563] text-white',
  },
  OVERDUE: { label: PLAN_STATUS_LABEL.OVERDUE, cls: 'bg-[#B42318] text-white' },
};

// Legenda curta do grau (limiares iguais aos do backend: 80/65/50).
const GRADE_LEGEND: Record<string, string> = {
  A: 'Excelente',
  B: 'Bom',
  C: 'Razoável — a melhorar',
  D: 'Abaixo de 50 — precisa de atenção',
};

function metricIntent(value: number): string {
  if (value >= 70) return 'text-success-ink';
  if (value >= 40) return 'text-warning-ink';
  return 'text-danger-ink';
}

export function AnalyticsTab() {
  const dashQuery = useApiQuery<DashboardData>(
    queryKeys.talentDevelopment.analytics(),
    '/talent/analytics/dashboard',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const healthQuery = useApiQuery<HealthScore>(
    queryKeys.talentDevelopment.health(),
    '/talent/analytics/talent-health',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  const dash = dashQuery.data ?? null;
  const health = healthQuery.data ?? null;

  if (dashQuery.isLoading || healthQuery.isLoading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-4"
        itemClassName="skeleton-shimmer h-24 rounded-card"
      />
    );

  const grade = GRADE_COLOR[health?.grade ?? 'C'];

  return (
    <div className="space-y-6">
      {/* Top KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        <KpiCard
          href="/users"
          icon={Users}
          label="Colaboradores Activos"
          value={dash?.kpis.totalUsers ?? 0}
          intent="primary"
        />
        <SpeedometerStatCard
          label="Com PDI Activo"
          labelClassName="text-ink-label"
          value={dash?.kpis.pdpCoverage ?? 0}
          bands={RATE_BANDS}
          display={`${dash?.kpis.pdpCoverage ?? 0}%`}
          caption={`${dash?.kpis.usersWithActivePlan ?? 0} colaboradores`}
        />
        <DonutStatCard
          label="Taxa Conclusão Acções"
          value={dash?.kpis.actionCompletion ?? 0}
        />
        <KpiCard
          href="/development-plans?tab=team"
          icon={TriangleAlert}
          label="Acções em Atraso"
          value={dash?.kpis.overdueActions ?? 0}
          intent="danger"
        />
        <KpiCard
          href="/development-plans?tab=mentoring"
          icon={HeartHandshake}
          label="Mentorias Activas"
          value={dash?.kpis.activeMentorings ?? 0}
          intent="primary"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Talent Health Score */}
        {!health && healthQuery.isError && (
          <Card className="overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
              Pontuação de Saúde do Talento
            </div>
            <CardBody>
              <p className="font-body text-xs text-ink-faint">
                Não foi possível carregar a pontuação de saúde do talento.
              </p>
            </CardBody>
          </Card>
        )}
        {health && (
          <Card className="overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
              Pontuação de Saúde do Talento
            </div>
            <CardBody className="flex flex-col items-center">
              <div
                className={`flex h-28 w-28 flex-col items-center justify-center rounded-full border-4 ${grade.border}`}
              >
                <span
                  className={`font-display text-4xl font-black ${grade.text}`}
                >
                  {health.grade}
                </span>
                <span className="font-body text-xs text-ink-muted">
                  {health.healthScore}/100
                </span>
              </div>
              <p
                className={`mb-4 mt-2 font-body text-xs font-semibold ${grade.text}`}
              >
                {GRADE_LEGEND[health.grade] ?? ''}
              </p>
              <div className="w-full space-y-2">
                {Object.entries(health.metrics).map(([k, v]) => {
                  const value = v as number;
                  return (
                    <div key={k}>
                      <div className="mb-0.5 flex justify-between font-body text-xs">
                        <span className="text-ink-muted">
                          {METRIC_LABELS[k] ?? k}
                        </span>
                        <span
                          className={`font-semibold ${metricIntent(value)}`}
                        >
                          {value}%
                        </span>
                      </div>
                      <ProgressBar
                        value={value}
                        color={METRIC_COLORS[k] ?? METRIC_COLOR_FALLBACK}
                      />
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 font-body text-xs text-ink-faint">
                Base: {health.total} colaboradores
              </p>
            </CardBody>
          </Card>
        )}

        {/* Plans by status */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Planos por Status
          </div>
          <CardBody>
            <div className="space-y-3">
              {dash?.plansByStatus.map((s) => {
                const total = dash.plansByStatus.reduce(
                  (sum, x) => sum + x.count,
                  0,
                );
                const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
                return (
                  <div key={s.status}>
                    <div className="mb-1 flex justify-between font-body text-xs">
                      <StatusBadge value={s.status} map={PLAN_STATUS_CFG} />
                      <span className="font-semibold text-ink">
                        {s.count} ({pct}%)
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      color={
                        PLAN_STATUS_COLOR[s.status] ?? METRIC_COLOR_FALLBACK
                      }
                    />
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>

        {/* Top training needs */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Top Necessidades de Formação
          </div>
          <CardBody>
            <div className="space-y-3">
              {dash?.topTrainingNeeds.map((n, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-4 font-body text-xs font-bold text-ink-faint">
                    #{i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-body text-xs font-medium text-ink">
                      {n.skill?.name}
                    </p>
                    <p className="font-body text-micro text-ink-faint">
                      {n.count} pessoas
                    </p>
                  </div>
                  <span className="shrink-0 font-display text-sm font-bold text-danger-ink">
                    -{n.avgGap}
                  </span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Recent completions */}
      {(dash?.recentCompletions.length ?? 0) > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Conclusões Recentes
          </div>
          <CardBody>
            <div className="flex flex-wrap gap-2">
              {dash?.recentCompletions.map((c, i) => (
                <div
                  key={i}
                  className="flex items-center gap-2 rounded-control bg-success-subtle px-3 py-2"
                >
                  <CheckCircle
                    size={13}
                    strokeWidth={1.75}
                    className="shrink-0 text-success"
                  />
                  <div>
                    <p className="font-body text-xs font-medium text-ink">
                      {c.user.fullName}
                    </p>
                    <p className="max-w-[160px] truncate font-body text-micro text-ink-faint">
                      {c.name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
