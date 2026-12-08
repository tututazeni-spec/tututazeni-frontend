// components/departments/BreakdownCard.tsx
// Cartão de indicador "Por …" (lista de categorias com contagem, percentagem e
// barra), partilhado pelas abas Colaboradores e Cargos & Funções.

import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';

export function BreakdownCard({
  title,
  buckets,
}: {
  title: string;
  buckets: Array<{ label: string; count: number }>;
}) {
  const top = [...buckets].sort((a, b) => b.count - a.count).slice(0, 6);
  const total = buckets.reduce((sum, b) => sum + b.count, 0);
  return (
    <Card className="overflow-hidden p-0">
      <div className="bg-brand-dark px-4 py-2 text-xs font-medium uppercase tracking-wide text-white">
        {title}
      </div>
      <div className="p-4">
        {top.length === 0 ? (
          <EmptyState variant="inline" title="Sem dados" />
        ) : (
          <ul className="space-y-3">
            {top.map((b) => {
              const pct = total > 0 ? Math.round((b.count / total) * 100) : 0;
              const unknown = b.label === 'Não informado';
              return (
                <li key={b.label}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span
                      className={`min-w-0 truncate text-sm ${
                        unknown ? 'text-[#7186A8]' : 'font-medium text-brand'
                      }`}
                      title={b.label}
                    >
                      {b.label}
                    </span>
                    <span className="flex-shrink-0 text-sm font-bold tabular-nums text-brand">
                      {b.count}
                      <span className="ml-1.5 text-xs font-medium text-[#7186A8]">
                        {pct}%
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-brand-soft">
                    <div
                      className={`bar-grow h-full rounded-full ${
                        unknown ? 'bg-[#B8C4D9]' : 'bg-brand'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Card>
  );
}
