// components/executive-reports/ExecutiveKpiCard.tsx
// Cartão de KPI executivo (docs §3.1): valor actual, estado, comparação e
// meta. Usa o NavyStatCard partilhado; a cor segue o semáforo do KPI.
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { LucideIcon } from 'lucide-react';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import type { ExecutiveKpi } from './dashboardTypes';
import { STATE_LABEL, STATE_TONE, formatKpiValue } from './kpiFormat';

export interface ExecutiveKpiCardProps {
  kpi: ExecutiveKpi;
  icon: LucideIcon;
  showComparison: boolean;
}

/** Estado · variação face à comparação · meta. */
export function kpiSummary(kpi: ExecutiveKpi, showComparison: boolean): string {
  const parts: string[] =
    kpi.state === 'NO_DATA' ? [] : [STATE_LABEL[kpi.state]];
  if (showComparison && kpi.change !== null) {
    parts.push(
      `${kpi.change > 0 ? '+' : ''}${kpi.change.toLocaleString('pt-PT')}${
        kpi.unit === '%' ? ' p.p.' : ''
      } vs ${formatKpiValue(kpi.previousValue, kpi.unit)}`,
    );
  }
  if (kpi.target !== null) {
    parts.push(`Meta ${formatKpiValue(kpi.target, kpi.unit)}`);
  }
  return parts.join(' · ');
}

export function ExecutiveKpiCard(
  props: ComponentProps<typeof ExecutiveKpiCardBody>,
) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <ExecutiveKpiCardBody {...props} />
    </Lift>
  );
}

function ExecutiveKpiCardBody({
  kpi,
  icon,
  showComparison,
}: ExecutiveKpiCardProps) {
  return (
    <NavyStatCard
      icon={icon}
      tone={STATE_TONE[kpi.state]}
      label={kpi.shortLabel}
      value={kpi.value === null ? '-' : formatKpiValue(kpi.value, kpi.unit)}
      sub={kpiSummary(kpi, showComparison)}
    />
  );
}
