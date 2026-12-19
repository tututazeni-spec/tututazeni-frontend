// components/labour-relations/ComingSoonTab.tsx
// Aba ainda por implementar (entregas por fases, docs/relacoes-laborais-disciplinar.md §4).
'use client';

import { Hammer } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';

export interface ComingSoonTabProps {
  title: string;
}

export function ComingSoonTab({ title }: ComingSoonTabProps) {
  return (
    <EmptyState
      icon={Hammer}
      title={`${title} — em preparação`}
      description="Esta aba será disponibilizada numa próxima fase do módulo."
    />
  );
}
