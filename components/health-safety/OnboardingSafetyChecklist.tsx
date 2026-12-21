// components/health-safety/OnboardingSafetyChecklist.tsx
// O que a SST exige a um colaborador novo (exame de admissão, EPI, políticas a aceitar e formação),
// mostrado no plano de integração do Onboarding sem duplicar dados. Só leitura; cada linha diz em
// que aba de Saúde e Segurança se resolve. Não mostra nada se não houver itens ou sem permissão.
'use client';

import Link from 'next/link';
import { HeartPulse } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useHsOnboardingChecklist } from '@/hooks/useHealthSafety';
import { RowItem, ListCard } from './HsParts';
import type { ChecklistState } from './types';

const STATE: Record<
  ChecklistState,
  { label: string; intent: 'success' | 'info' | 'warning' }
> = {
  DONE: { label: 'Concluído', intent: 'success' },
  SCHEDULED: { label: 'Agendado', intent: 'info' },
  PENDING: { label: 'Por fazer', intent: 'warning' },
};

export function OnboardingSafetyChecklist({ userId }: { userId: number }) {
  const q = useHsOnboardingChecklist(userId);
  const items = Array.isArray(q.data) ? q.data : [];
  if (q.isLoading || q.isError || items.length === 0) return null;
  const done = items.filter((i) => i.state === 'DONE').length;
  return (
    <section className="space-y-2" aria-label="Saúde e Segurança na integração">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold text-ink">
          <HeartPulse size={16} aria-hidden /> Saúde e Segurança
        </h3>
        <span className="font-body text-xs text-ink-muted">
          {done}/{items.length} concluídos ·{' '}
          <Link href="/health-safety" className="underline">
            abrir módulo
          </Link>
        </span>
      </div>
      <ListCard>
        {items.map((i) => (
          <RowItem
            key={`${i.kind}-${i.title}`}
            title={i.title}
            right={
              <Badge intent={STATE[i.state].intent}>
                {STATE[i.state].label}
              </Badge>
            }
          />
        ))}
      </ListCard>
    </section>
  );
}
