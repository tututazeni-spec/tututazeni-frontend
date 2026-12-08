// components/work-declaration/StatCard.tsx
// Cartão de KPI do dashboard de declarações. Extraído de
// app/(platform)/work-declaration/page.tsx. Wrapper fino sobre o KpiCard
// da fundação de design (components/ui/KpiCard) — `accent` (classe
// Tailwind crua) passa a `intent` (KpiCardProps['intent']), `icon`
// (React.ReactNode já instanciado) passa a `icon` (LucideIcon — o
// KpiCard instancia o ícone internamente).

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import type { LucideIcon } from 'lucide-react';
import { KpiCard, type KpiCardProps } from '@/components/ui/KpiCard';

interface StatCardProps {
  label: string;
  value: number;
  icon: LucideIcon;
  intent: KpiCardProps['intent'];
}

export function StatCard(props: ComponentProps<typeof StatCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <StatCardBody {...props} />
    </Lift>
  );
}

function StatCardBody({ label, value, icon, intent }: StatCardProps) {
  return <KpiCard icon={icon} label={label} value={value} intent={intent} />;
}
