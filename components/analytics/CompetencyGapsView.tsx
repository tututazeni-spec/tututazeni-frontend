// components/analytics/CompetencyGapsView.tsx
// Separador "Competências" — GET /analytics/competency-gaps, mapa de gaps
// à escala da organização inteira (actual vs. desejado). Complementa a
// aba "Lacunas de Competências" de components/analytics/ManagerView.tsx,
// que só cobre a equipa do gestor autenticado. Endpoint já existia sem
// consumidor no frontend.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { useApiQuery } from '@/hooks/useApiQuery';
import { colorAt } from '@/lib/chartColors';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Card, CardBody } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { CATEGORY_CFG } from '@/components/competencies/constants';
import type { CompetencyCategory } from '@/components/competencies/types';
import type { CompetencyGapItem } from './types';
import { EmptyState } from '@/components/ui/EmptyState';

export function CompetencyGapsView() {
  const { data, isLoading } = useApiQuery<CompetencyGapItem[]>(
    queryKeys.analyticsPage.competencyGaps(),
    '/analytics/competency-gaps',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (isLoading || !data) return <Skeleton rows={5} />;

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
        Lacunas de competência — organização inteira (actual vs. desejado)
      </div>
      <CardBody>
        <div className="space-y-3">
          {data.length > 0 && (
            <div className="flex items-center gap-3 border-b border-border pb-2 text-micro font-semibold uppercase tracking-wide text-ink-label">
              <div className="w-64 flex-shrink-0">Competência</div>
              <div className="flex-1">Nível actual</div>
              <div className="w-28 flex-shrink-0">Actual → Desejado</div>
              <div className="w-14 flex-shrink-0">Lacuna</div>
              <div className="w-16 flex-shrink-0">Pessoas</div>
            </div>
          )}
          {data.map((g, idx) => (
            <div key={g.name} className="flex items-center gap-3">
              <div className="w-64 flex-shrink-0">
                <div className="break-words text-xs font-medium text-ink">
                  {g.name}
                </div>
                <div className="break-words text-micro text-ink-faint">
                  {CATEGORY_CFG[g.category as CompetencyCategory]?.label ??
                    g.category}
                </div>
              </div>
              <div className="flex-1">
                <div
                  role="progressbar"
                  aria-valuenow={Math.min(g.avgCurrent * 20, 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 w-full rounded-pill bg-surface-sunken"
                >
                  <BarFill
                    className="h-full rounded-pill transition-[width]"
                    percent={Math.min(g.avgCurrent * 20, 100)}
                    color={colorAt(idx)}
                  />
                </div>
              </div>
              <div className="w-28 flex-shrink-0 text-xs font-bold tabular-nums text-ink">
                {g.avgCurrent} → {g.avgTarget}
              </div>
              <div className="w-14 flex-shrink-0 text-xs font-bold tabular-nums text-ink">
                {g.gap}
              </div>
              <div className="w-16 flex-shrink-0 text-xs tabular-nums text-ink">
                {g.count}
              </div>
            </div>
          ))}
          {data.length === 0 && (
            <EmptyState
              variant="inline"
              title="Sem lacunas de competência identificados"
            />
          )}
        </div>
      </CardBody>
    </Card>
  );
}
