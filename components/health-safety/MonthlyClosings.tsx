// components/health-safety/MonthlyClosings.tsx
// Lista dos fechos mensais dos indicadores (10.8): cada mês fechado guarda os valores e não se
// reescreve. Complementa o botão «Fechar mês anterior».
'use client';

import { Lock } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { useSnapshots } from '@/hooks/useHealthSafety';
import { formatDateTime } from '@/lib/format';
import { ListCard, RowItem } from './HsParts';

export function MonthlyClosings() {
  const q = useSnapshots();
  return (
    <section className="space-y-2">
      <h3 className="font-display text-sm font-bold text-ink">
        Fechos mensais
      </h3>
      <QueryBoundary
        query={q}
        errorTitle="Não foi possível carregar os fechos mensais"
      >
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState
              icon={Lock}
              title="Ainda não há meses fechados"
              description="Ao fechar um mês, os valores ficam guardados e deixam de se alterar."
            />
          ) : (
            <ListCard>
              {rows.map((r) => (
                <RowItem
                  key={r.id}
                  title={r.period}
                  subtitle={`Fechado em ${formatDateTime(r.createdAt)}`}
                  right={<Lock size={14} aria-label="Mês fechado" />}
                />
              ))}
            </ListCard>
          )
        }
      </QueryBoundary>
    </section>
  );
}
