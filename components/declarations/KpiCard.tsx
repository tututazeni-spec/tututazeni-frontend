// components/declarations/KpiCard.tsx
// Cartão de KPI dos separadores administrativos (Gerir Pedidos/Compliance).
// Wrapper fino sobre o KpiCard da fundação de design (components/ui/KpiCard)
// — `color` (paleta Tailwind crua) passa a `intent` (KpiCardProps['intent']).
// Extraído de app/(platform)/declarations/page.tsx.
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { LucideIcon } from 'lucide-react';
import {
  KpiCard as FoundationKpiCard,
  type KpiCardProps as FoundationKpiCardProps,
} from '@/components/ui/KpiCard';

export interface KpiCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  intent?: FoundationKpiCardProps['intent'];
  sub?: string;
}

export function KpiCard(props: ComponentProps<typeof KpiCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <KpiCardBody {...props} />
    </Lift>
  );
}

function KpiCardBody({
  label,
  value,
  icon,
  intent = 'primary',
  sub,
}: KpiCardProps) {
  return (
    <FoundationKpiCard
      icon={icon}
      label={label}
      value={value}
      intent={intent}
      sub={sub}
    />
  );
}
