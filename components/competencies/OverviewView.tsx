// components/competencies/OverviewView.tsx
// Separador "Visão Geral" (docs/módulo_competencies.md §1) — painel de
// KPIs organizacionais do módulo, primeira aba da estrutura final do
// spec. Consome GET /competencies/overview (ADMIN/RH/GESTOR, mesmo nível
// de acesso do "Dashboard RH"). Segue o mesmo padrão visual de
// DashboardView.tsx: ProgressBar mono-cor, severidade comunicada por
// texto, não por recoloração.

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  Target,
  TrendingUp,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { CATEGORY_CFG } from './constants';
import { OverviewUsersModal } from './OverviewUsersModal';
import type { CompetencyCategory, CompetencyOverview } from './types';
import { CompetencyExportMenu } from './CompetencyExportMenu';
import { CATEGORY_CFG as CATEGORY_LABELS } from './constants';

export function OverviewView() {
  const [selected, setSelected] = useState<{
    id: number;
    name: string;
    mode: 'gap' | 'top';
  } | null>(null);
  const { data, isLoading } = useApiQuery<CompetencyOverview>(
    queryKeys.competencies.overview(),
    '/competencies/overview',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (isLoading || !data) return <Skeleton rows={4} />;

  const buildExport = () => {
    const cat = (c: string) =>
      CATEGORY_LABELS[c as CompetencyCategory]?.label ?? c;
    const rows: (string | number)[][] = [
      ['Indicadores', 'Total de competências', data.total, ''],
      ['Indicadores', 'Competências activas', data.active, ''],
      ['Indicadores', 'Em revisão', data.inReview, ''],
      ['Indicadores', 'Competências críticas', data.critical, ''],
      ['Indicadores', 'Competências estratégicas', data.strategic, ''],
      ['Indicadores', 'Colaboradores avaliados', data.evaluatedUsers, ''],
      ['Indicadores', 'Média global de proficiência', data.avgProficiency, ''],
      ['Indicadores', 'Avaliações pendentes', data.pendingEvaluations, ''],
      ['Por categoria', 'Técnicas', data.byCategory.technical, ''],
      ['Por categoria', 'Comportamentais', data.byCategory.behavioral, ''],
      ['Por categoria', 'Liderança', data.byCategory.leadership, ''],
      ['Por categoria', 'Funcionais', data.byCategory.functional, ''],
      ['Por categoria', 'Idiomas', data.byCategory.language, ''],
      ['Por categoria', 'Ferramentas', data.byCategory.tool, ''],
      ...data.criticalAlerts.map((c) => [
        'Alertas críticos',
        c.name,
        c.usersWithGap,
        cat(c.category),
      ]),
      ...data.biggestGaps.map((c) => [
        'Maior lacuna',
        c.name,
        c.usersWithGap,
        cat(c.category),
      ]),
      ...data.topCompetencies.map((c) => [
        'Mais fortes',
        c.competency?.name ?? String(c.competencyId),
        c.avgLevel,
        c.competency ? cat(c.competency.category) : '',
      ]),
    ];
    return {
      title: 'Competências — Visão geral',
      filename: 'competencias-visao-geral',
      headers: ['Secção', 'Indicador', 'Valor', 'Detalhe'],
      rows,
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <CompetencyExportMenu build={buildExport} />
      </div>
      {/* KPIs gerais */}
      <div className="grid grid-cols-4 gap-4">
        <NavyStatCard
          hover={false}
          tab="catalog"
          icon={Layers}
          tone="blue"
          label="Total de competências"
          value={data.total}
        />
        <NavyStatCard
          hover={false}
          icon={CheckCircle2}
          tone="green"
          label="Competências activas"
          value={data.active}
        />
        <NavyStatCard
          hover={false}
          icon={Clock}
          tone="orange"
          label="Em revisão"
          value={data.inReview}
        />
        <NavyStatCard
          hover={false}
          icon={AlertTriangle}
          tone="red"
          label="Competências críticas"
          value={data.critical}
        />
      </div>

      {/* Por categoria */}
      <div className="grid grid-cols-4 gap-4">
        <NavyStatCard
          hover={false}
          tab="catalog"
          icon={Wrench}
          tone="blue"
          label="Técnicas"
          value={data.byCategory.technical}
        />
        <NavyStatCard
          hover={false}
          tab="catalog"
          icon={Users}
          tone="blue"
          label="Comportamentais"
          value={data.byCategory.behavioral}
        />
        <NavyStatCard
          hover={false}
          tab="catalog"
          icon={Award}
          tone="blue"
          label="Liderança"
          value={data.byCategory.leadership}
        />
        <NavyStatCard
          hover={false}
          tab="catalog"
          icon={Briefcase}
          tone="blue"
          label="Funcionais"
          value={data.byCategory.functional}
        />
      </div>

      {/* Avaliação da organização */}
      <div className="grid grid-cols-4 gap-4">
        <NavyStatCard
          hover={false}
          icon={Target}
          tone="blue"
          label="Competências estratégicas"
          value={data.strategic}
        />
        <NavyStatCard
          hover={false}
          tab="evaluations"
          icon={UserCheck}
          tone="blue"
          label="Colaboradores avaliados"
          value={data.evaluatedUsers}
        />
        <NavyStatCard
          hover={false}
          tab="matrix"
          icon={TrendingUp}
          tone="green"
          label="Média global de proficiência"
          value={data.avgProficiency}
        />
        <NavyStatCard
          hover={false}
          tab="evaluations"
          icon={ClipboardList}
          tone="orange"
          label="Avaliações pendentes"
          value={data.pendingEvaluations}
        />
      </div>

      {/* Alertas de competências críticas */}
      {data.criticalAlerts.length > 0 && (
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
            Alertas — competências críticas com lacunas
          </div>
          {data.criticalAlerts.map((c) => {
            const pct =
              data.evaluatedUsers > 0
                ? Math.round((c.usersWithGap / data.evaluatedUsers) * 100)
                : 0;
            return (
              <div
                key={c.id}
                className="flex items-center gap-4 border-b border-border px-4 py-3 last:border-0"
              >
                <div className="flex-1">
                  <div className="font-body text-sm font-medium text-ink">
                    {c.name}
                  </div>
                  <StatusBadge
                    value={c.category as CompetencyCategory}
                    map={CATEGORY_CFG}
                  />
                </div>
                <div className="w-40">
                  <div className="mb-1 flex justify-between font-body text-xs text-ink-faint">
                    <span>{c.usersWithGap} utilizadores</span>
                    <span className="font-semibold text-danger">{pct}%</span>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Competências com maior lacuna */}
      <div className="overflow-hidden rounded-card border border-border bg-surface">
        <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
          Competências com maior lacuna
        </div>
        {data.biggestGaps.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="Sem lacunas identificadas"
              description="Nenhum colaborador tem um nível abaixo do alvo definido."
            />
          </div>
        ) : (
          data.biggestGaps.map((c) => (
            <button
              type="button"
              key={c.id}
              onClick={() =>
                setSelected({ id: c.id, name: c.name, mode: 'gap' })
              }
              className="flex w-full items-center gap-4 border-b border-border px-4 py-3 cursor-pointer text-left last:border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="flex-1">
                <div className="font-body text-sm font-medium text-ink">
                  {c.name}
                </div>
                <StatusBadge
                  value={c.category as CompetencyCategory}
                  map={CATEGORY_CFG}
                />
              </div>
              <span className="font-body text-sm text-ink-muted">
                {c.usersWithGap} utilizadores com lacuna
              </span>
            </button>
          ))
        )}
      </div>

      {/* Top competências */}
      {data.topCompetencies.length > 0 && (
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
            Top competências da organização
          </div>
          {data.topCompetencies.map((t, idx) => (
            <button
              type="button"
              key={t.competencyId}
              onClick={() =>
                setSelected({
                  id: t.competencyId,
                  name: t.competency?.name ?? 'Competência',
                  mode: 'top',
                })
              }
              className="flex w-full items-center gap-4 border-b border-border px-4 py-3 cursor-pointer text-left last:border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="w-6 text-center font-data text-lg font-bold text-ink-faint">
                {idx + 1}
              </span>
              <div className="flex-1">
                <div className="font-body text-sm font-medium text-ink">
                  {t.competency?.name ?? '—'}
                </div>
                <StatusBadge
                  value={
                    (t.competency?.category ??
                      'HARD_SKILL') as CompetencyCategory
                  }
                  map={CATEGORY_CFG}
                />
              </div>
              <div className="text-right">
                <div className="font-body text-sm text-ink-muted">
                  {t._count.competencyId} utilizadores
                </div>
                <div className="font-body text-xs text-ink-faint">
                  Nível médio: {t.avgLevel}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <OverviewUsersModal
          competencyId={selected.id}
          competencyName={selected.name}
          mode={selected.mode}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
