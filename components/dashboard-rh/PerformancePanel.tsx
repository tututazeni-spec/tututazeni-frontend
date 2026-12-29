// components/dashboard-rh/PerformancePanel.tsx
// Painel "Performance" — KPIs, distribuição, score por departamento e
// insights. Dados próprios (useApiQuery) + apresentação. Extraído de
// app/(platform)/dashboard-rh/page.tsx. Na distribuição e no score por departamento
// a cor só distingue as linhas; o valor está sempre em texto.

'use client';

import { AlertTriangle, Award, Star, Users } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Skeleton } from '@/components/ui/Skeleton';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import type { PerformanceData } from './types';

const DEPT_COLORS = [
  '#2B6CC4',
  '#2f9e63',
  '#e67e22',
  '#7c3aed',
  '#0891b2',
  '#c2416b',
];

const DIST_LEVELS = [
  { key: 'exceptional', label: 'Excepcional', color: '#2f9e63' },
  { key: 'above', label: 'Acima', color: '#2B6CC4' },
  { key: 'expected', label: 'Esperado', color: '#d4a017' },
  { key: 'below', label: 'Abaixo', color: '#e67e22' },
  { key: 'critical', label: 'Crítico', color: '#c0392b' },
];

export function PerformancePanel() {
  const { data, isLoading: loading } = useApiQuery<PerformanceData>(
    queryKeys.dashboardRh.performance(),
    '/dashboard-rh/performance',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="grid grid-cols-2 md:grid-cols-4 gap-4"
        itemClassName="h-[155px] rounded-panel bg-surface-sunken"
      />
    );
  const dist = data?.distribution ?? {};
  const distTotal = DIST_LEVELS.reduce((n, l) => n + (dist[l.key] ?? 0), 0);

  return (
    <div className="space-y-5">
      {/* KPIs — cartão estilo Udemy/MasterClass */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <NavyStatCard
          href="/evaluation"
          label="Pontuação Média"
          value={data?.avgScore?.toFixed(1) ?? '–'}
          tone="orange"
          icon={Star}
        />
        <NavyStatCard
          href="/evaluation"
          label="Avaliados"
          value={data?.total ?? 0}
          tone="blue"
          icon={Users}
        />
        <NavyStatCard
          href="/evaluation"
          label="Profissionais de Alto Potencial"
          value={data?.hiPos ?? 0}
          tone="green"
          icon={Award}
        />
        <NavyStatCard
          href="/evaluation"
          label="Em Risco"
          value={data?.atRisk ?? 0}
          tone="red"
          icon={AlertTriangle}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Distribution */}
        <div className="overflow-hidden rounded-card border border-border bg-surface p-5">
          <h4 className="-mx-5 -mt-5 mb-4 bg-brand-dark px-5 py-3 font-body font-semibold text-white">
            Distribuição de Performance
          </h4>
          <ul className="space-y-3">
            {DIST_LEVELS.map((level) => {
              const count = dist[level.key] ?? 0;
              return (
                <li key={level.key}>
                  <div className="mb-1 flex justify-between gap-3 font-body text-sm">
                    <span className="text-ink">{level.label}</span>
                    <span className="font-bold text-ink">{count}</span>
                  </div>
                  <ProgressBar
                    value={distTotal > 0 ? (count / distTotal) * 100 : 0}
                    color={level.color}
                    className="h-2.5"
                  />
                </li>
              );
            })}
          </ul>
        </div>

        {/* By dept */}
        <div className="overflow-hidden rounded-card border border-border bg-surface p-5">
          <h4 className="-mx-5 -mt-5 mb-4 bg-brand-dark px-5 py-3 font-body font-semibold text-white">
            Pontuação por Departamento
          </h4>
          {(data?.byDepartment ?? []).length > 0 ? (
            <ul className="space-y-3">
              {(data?.byDepartment ?? []).slice(0, 6).map((d, i) => (
                <li key={d.department}>
                  <div className="mb-1 flex justify-between gap-3 font-body text-sm">
                    <span className="min-w-0 break-words text-ink">
                      {d.department}
                    </span>
                    <span className="font-bold text-ink">
                      {d.avgScore.toFixed(1)}/5
                    </span>
                  </div>
                  <ProgressBar
                    value={(d.avgScore / 5) * 100}
                    color={DEPT_COLORS[i % DEPT_COLORS.length]}
                    className="h-2.5"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <p className="font-body text-xs text-ink-faint">
              Sem dados suficientes.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
