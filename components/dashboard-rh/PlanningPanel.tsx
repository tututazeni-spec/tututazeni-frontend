// components/dashboard-rh/PlanningPanel.tsx
// Painel «Planeamento» do Dashboard RH: KPIs principais do módulo 12 (Planeamento da Força de
// Trabalho). Só agregados; os dados vêm de GET /workforce-planning/overview e cada cartão abre o
// módulo. Sem acesso ao módulo, o painel mostra um aviso em vez de falhar.
'use client';

import { Briefcase, Crown, Target, Users, Wallet } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { Skeleton } from '@/components/ui/Skeleton';
import { compact, int, pct } from '@/components/workforce-planning/format';
import { useWfpOverview } from '@/hooks/useWorkforcePlanning';

export function PlanningPanel() {
  const { data, isLoading, isError } = useWfpOverview();

  if (isLoading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="grid grid-cols-2 md:grid-cols-4 gap-4"
        itemClassName="h-[155px] rounded-panel bg-surface-sunken"
      />
    );
  if (isError || !data)
    return (
      <EmptyState
        icon={Users}
        title="Planeamento indisponível"
        description="Não foi possível carregar os indicadores ou não tem acesso ao módulo."
      />
    );

  const href = '/workforce-planning';
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <NavyStatCard
        href={href}
        icon={Users}
        label="Headcount atual"
        value={data.headcount ? int(data.headcount.headcount) : '—'}
        sub={
          data.headcount
            ? `Ocupação ${pct(data.headcount.occupancyPct)}`
            : undefined
        }
        tone="blue"
      />
      <NavyStatCard
        href={href}
        icon={Briefcase}
        label="Necessidades abertas"
        value={data.needs ? int(data.needs.open) : '—'}
        sub={data.needs ? `${int(data.needs.approved)} aprovadas` : undefined}
        tone="orange"
      />
      <NavyStatCard
        href={href}
        icon={Target}
        label="Competências críticas mapeadas"
        value={data.skills ? int(data.skills.criticalMapped) : '—'}
        tone="red"
      />
      <NavyStatCard
        href={href}
        icon={Crown}
        label="Posições críticas com sucessor pronto"
        value={
          data.succession ? pct(data.succession.withReadySuccessorPct) : '—'
        }
        tone="green"
      />
      {data.budget && (
        <NavyStatCard
          href={href}
          icon={Wallet}
          label={`Orçamento de RH ${data.budget.fiscalYear}`}
          value={compact(data.budget.total)}
          sub="Versão vigente"
          tone="blue"
        />
      )}
    </div>
  );
}
