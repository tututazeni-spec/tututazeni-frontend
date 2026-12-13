// components/departments/BreakdownCard.tsx
// Cartão de indicador "Por …" (lista de categorias com contagem, percentagem e
// barra), partilhado pelas abas Colaboradores e Cargos & Funções.

import { BarFill } from '@/components/ui/BarFill';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';

export function BreakdownCard({
  title,
  buckets,
  barColor,
  tintRows,
  showAll,
}: {
  title: string;
  buckets: Array<{ label: string; count: number }>;
  /** cor opcional por categoria; sem ela todas as barras usam a cor da marca */
  barColor?: (label: string) => string | undefined;
  /** quando verdadeiro, a linha também leva um fundo suave da cor da categoria */
  tintRows?: boolean;
  /** mostra todas as categorias (lista com scroll) em vez das 6 maiores */
  showAll?: boolean;
}) {
  const sorted = [...buckets].sort((a, b) => b.count - a.count);
  const top = showAll ? sorted : sorted.slice(0, 6);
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
          <ul
            className={`space-y-3 ${showAll ? 'max-h-64 overflow-y-auto pr-1' : ''}`}
          >
            {top.map((b) => {
              const pct = total > 0 ? Math.round((b.count / total) * 100) : 0;
              const unknown = b.label === 'Não informado';
              const color = barColor?.(b.label);
              return (
                <li
                  key={b.label}
                  className={tintRows && color ? 'rounded-md px-2 py-1.5' : ''}
                  style={
                    tintRows && color
                      ? { backgroundColor: `${color}1A` }
                      : undefined
                  }
                >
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
                    <BarFill
                      className="h-full rounded-full bg-brand"
                      color={color}
                      percent={pct}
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
