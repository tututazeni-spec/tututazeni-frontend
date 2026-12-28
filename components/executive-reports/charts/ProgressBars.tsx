// components/executive-reports/charts/ProgressBars.tsx
// Realizado vs. meta com identificação do desvio (docs/Executive_Reports.md
// §6.4): barra de progresso com marca da meta, para dentro do NavyReportCard
// (desenho de public/images/planos.jpeg).

import { BarFill } from '@/components/ui/BarFill';

export interface ProgressRow {
  label: string;
  /** Valor realizado, na mesma unidade da meta (ex.: %). */
  actual: number | null;
  target?: number | null;
  /** Texto auxiliar (ex.: "12 de 40"). */
  detail?: string;
  /** Define se "acima da meta" é bom ou mau. */
  direction?: 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER';
  suffix?: string;
}

const GREEN = '#12d97c';
const ROSE = '#f4667f';
const BLUE = '#3aa0ff';

const fmt = (n: number) =>
  n.toLocaleString('pt-PT', { maximumFractionDigits: 1 });

export function ProgressBars({ rows }: { rows: ProgressRow[] }) {
  return (
    <ul className="mt-5 space-y-5 pb-2 sm:pb-24">
      {rows.map((r) => {
        const scale = Math.max(100, r.actual ?? 0, r.target ?? 0);
        const hasTarget = r.target !== null && r.target !== undefined;
        const deviation =
          r.actual !== null && hasTarget
            ? Math.round((r.actual - (r.target as number)) * 10) / 10
            : null;
        const good =
          deviation === null || !r.direction
            ? null
            : r.direction === 'HIGHER_IS_BETTER'
              ? deviation >= 0
              : deviation <= 0;
        const suffix = r.suffix ?? '%';
        const fill =
          good === false ? ROSE : good === null && hasTarget ? BLUE : GREEN;

        return (
          <li
            key={r.label}
            className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:flex-nowrap"
          >
            <div className="w-full min-w-0 sm:flex-1">
              <p className="mb-2 text-sm font-medium text-white sm:text-base">
                {r.label}
              </p>
              <div
                className="relative h-3 rounded-full"
                style={{ background: 'rgba(96,165,250,0.25)' }}
              >
                {r.actual !== null && (
                  <BarFill
                    className="absolute inset-y-0 left-0 rounded-full"
                    color={fill}
                    percent={(r.actual / scale) * 100}
                  />
                )}
                {hasTarget && (
                  <span
                    aria-hidden
                    className="absolute -inset-y-1 w-0.5 bg-white"
                    style={{
                      left: `${((r.target as number) / scale) * 100}%`,
                    }}
                  />
                )}
              </div>
            </div>
            <span className="w-28 shrink-0 border-l border-white/50 py-2 text-center text-xl font-bold sm:text-2xl">
              {r.actual === null ? 'Sem dados' : `${fmt(r.actual)}${suffix}`}
            </span>
            <span className="w-28 shrink-0 border-l border-white/50 py-2 text-center text-base font-semibold">
              {r.detail}
              {hasTarget && `Meta ${fmt(r.target as number)}${suffix}`}
              {deviation !== null && (
                <span
                  className="block text-xs font-medium"
                  style={{
                    color:
                      good === null ? '#c7d4e8' : good ? '#6ee7b7' : '#fda4b4',
                  }}
                >
                  {deviation > 0 ? '+' : ''}
                  {fmt(deviation)}
                  {suffix} desvio
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
