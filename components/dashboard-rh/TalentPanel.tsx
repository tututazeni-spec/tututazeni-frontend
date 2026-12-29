// components/dashboard-rh/TalentPanel.tsx
// Painel "Talento" — pipeline de sucessão, high potentials e posições em
// risco. Dados próprios (useApiQuery) + apresentação. Extraído de
// app/(platform)/dashboard-rh/page.tsx. Migrado para a fundação de design
// — mesmo padrão de components/dashboard/OrgDashboard.tsx; badge de
// prontidão via components/ui/Badge.
//
// Conteúdo das três secções organizado em abas: Planos de Sucessão,
// Profissionais de Alto Potencial, Posições em Risco.

'use client';

import { useState } from 'react';
import { AlertTriangle, Star, Users } from 'lucide-react';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { PeriodPills } from '@/components/ui/Pills';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import type { TalentData } from './types';
import { EmptyState } from '@/components/ui/EmptyState';

type TabKey = 'succession' | 'hipo' | 'risk';

// Nomes em português dos níveis de cargo (enum PositionLevel).
const POSITION_LEVEL_LABEL: Record<string, string> = {
  INTERN: 'Estagiário',
  JUNIOR: 'Júnior',
  MID: 'Pleno',
  SENIOR: 'Sénior',
  LEAD: 'Líder',
  MANAGER: 'Gestor',
  DIRECTOR: 'Director',
  EXECUTIVE: 'Executivo',
};

export function TalentPanel() {
  const { data, isLoading: loading } = useApiQuery<TalentData>(
    queryKeys.dashboardRh.talent(),
    '/dashboard-rh/talent-pipeline',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const [tab, setTab] = useState<TabKey>('succession');

  if (loading)
    return (
      <Skeleton
        rows={3}
        wrapperClassName="grid grid-cols-2 md:grid-cols-4 gap-4"
        itemClassName="h-[155px] rounded-panel bg-surface-sunken"
      />
    );

  const successionPlans = data?.successionPlans ?? [];
  const hiPoList = data?.hiPoList ?? [];
  const positionsAtRisk = data?.positionsAtRisk ?? [];

  const tabs: Array<{ key: TabKey; label: string; count: number }> = [
    {
      key: 'succession',
      label: 'Planos de Sucessão',
      count: successionPlans.length,
    },
    {
      key: 'hipo',
      label: 'Alto Potencial',
      count: data?.hiPoCount ?? hiPoList.length,
    },
    {
      key: 'risk',
      label: 'Posições em Risco',
      count: positionsAtRisk.length,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <SpeedometerStatCard
          label="Posições Cobertas"
          value={data?.coverageRate ?? 0}
          bands={RATE_BANDS}
          display={`${Math.round(data?.coverageRate ?? 0)}%`}
        />
        <NavyStatCard
          href="/career?tab=succession"
          icon={Users}
          label="Planos de Sucessão"
          value={successionPlans.length}
          tone="blue"
        />
        <NavyStatCard
          href="/development-plans?tab=ninebox"
          icon={Star}
          label="Profissionais de Alto Potencial"
          value={data?.hiPoCount ?? hiPoList.length}
          tone="orange"
        />
        <NavyStatCard
          href="/career?tab=succession"
          icon={AlertTriangle}
          label="Posições em Risco"
          value={positionsAtRisk.length}
          tone="red"
        />
      </div>

      {/* Tab bar */}
      <PeriodPills
        label="Talento"
        value={tab}
        onChange={setTab}
        options={tabs.map((t) => ({
          value: t.key,
          label: `${t.label} (${t.count})`,
        }))}
      />

      {/* Succession plans */}
      {tab === 'succession' && (
        <div className="overflow-hidden rounded-card border border-border bg-surface p-5">
          <h4 className="-mx-5 -mt-5 mb-3 bg-brand-dark px-5 py-3 font-body font-semibold text-white">
            Planos de Sucessão
          </h4>
          {successionPlans.length === 0 ? (
            <EmptyState
              variant="inline"
              title="Sem planos de sucessão registados"
            />
          ) : (
            <div className="space-y-2">
              {successionPlans.slice(0, 8).map((p, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 border-b border-border py-2 last:border-0"
                >
                  <Avatar
                    name={p.candidate?.fullName ?? '?'}
                    url={p.candidate?.avatarUrl}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-sm font-medium text-ink">
                      {p.candidate?.fullName}
                    </p>
                    <p className="font-body text-micro text-ink-faint">
                      → {p.position?.name}
                    </p>
                  </div>
                  {p.readiness && <Badge intent="info">{p.readiness}</Badge>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* High potentials */}
      {tab === 'hipo' && (
        <div className="overflow-hidden rounded-card border border-border bg-surface p-5">
          <h4 className="-mx-5 -mt-5 mb-3 bg-brand-dark px-5 py-3 font-body font-semibold text-white">
            Profissionais de Alto Potencial
          </h4>
          {hiPoList.length === 0 ? (
            <EmptyState
              variant="inline"
              title="Sem colaboradores identificados como alto potencial"
            />
          ) : (
            <div className="space-y-2">
              {hiPoList.slice(0, 8).map((h, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 border-b border-border py-2 last:border-0"
                >
                  <Avatar name={h.fullName ?? '?'} url={h.avatarUrl} />
                  <div className="min-w-0 flex-1">
                    <p className="font-body text-sm font-medium text-ink">
                      {h.fullName}
                    </p>
                    <p className="font-body text-micro text-ink-faint">
                      {h.position?.name ?? h.department}
                    </p>
                  </div>
                  <Badge intent="warning">
                    <Star
                      size={11}
                      strokeWidth={2}
                      className="mr-1 inline align-[-1px]"
                    />
                    Alto Potencial
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Positions at risk */}
      {tab === 'risk' && (
        <div className="overflow-hidden rounded-card border border-border bg-surface p-5">
          <h4 className="-mx-5 -mt-5 mb-3 bg-brand-dark px-5 py-3 font-body font-semibold text-white">
            Posições em Risco
          </h4>
          {positionsAtRisk.length === 0 ? (
            <EmptyState
              variant="inline"
              title="Sem posições em risco no momento"
            />
          ) : (
            <div className="space-y-2">
              {positionsAtRisk.map((p, i) => (
                <p
                  key={i}
                  className="border-b border-border py-2 font-body text-sm text-ink last:border-0"
                >
                  {p.name}
                  {p.level &&
                    ` (Nível ${POSITION_LEVEL_LABEL[p.level] ?? p.level})`}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
