// components/executive-reports/DepartmentsPanel.tsx
// Separador "Departamentos & Unidades" (docs/Executive_Reports.md §2, §6.2,
// §6.3): comparação entre departamentos em barras horizontais ordenáveis com
// meta, e composição por vínculo em barras empilhadas. Clicar num
// departamento aplica-o como filtro global e mostra o cartão de detalhe.

'use client';

import { useState } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Skeleton } from '@/components/ui/Skeleton';
import { QueryError } from '@/components/ui/QueryError';
import { EmptyState } from '@/components/ui/EmptyState';
import { Select } from '@/components/ui/Select';
import { Building2 } from 'lucide-react';
import { DepartmentDetailCard } from './DepartmentDetailCard';
import { deptColor } from './deptColor';
import {
  availableMetrics,
  formatMetric,
  type DepartmentMetric,
} from './departmentMetrics';
import { RankedBars } from './charts/RankedBars';
import { StackedBars } from './charts/StackedBars';
import type {
  DepartmentChartsResponse,
  ExecutiveFilters,
} from './dashboardTypes';
import { filtersToParams } from './filtersToParams';
import { CONTRACT_LABEL } from './kpiFormat';

export interface DepartmentsPanelProps {
  filters: ExecutiveFilters;
  onFiltersChange: (next: ExecutiveFilters) => void;
}

export function DepartmentsPanel({
  filters,
  onFiltersChange,
}: DepartmentsPanelProps) {
  const [metric, setMetric] = useState<DepartmentMetric['key']>('headcount');
  const params = filtersToParams(filters);
  const q = useApiQuery<DepartmentChartsResponse>(
    queryKeys.executiveReports.chartsDepartments(params),
    '/executive-reports/charts/departments',
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  if (q.isLoading)
    return (
      <Skeleton
        rows={2}
        wrapperClassName="grid grid-cols-1 gap-5 lg:grid-cols-2"
        itemClassName="h-72 rounded-card bg-surface-sunken"
      />
    );
  if (q.error || !q.data)
    return <QueryError error={q.error} onRetry={() => q.refetch()} />;

  const d = q.data;
  if (d.departments.length === 0)
    return (
      <EmptyState
        icon={Building2}
        title="Sem departamentos para comparar"
        description="Não há colaboradores activos associados a departamentos no âmbito seleccionado."
      />
    );

  const metrics = availableMetrics(d.departments);
  const def = metrics.find((x) => x.key === metric) ?? metrics[0];
  const target =
    (d.targets as Partial<Record<DepartmentMetric['key'], number | null>>)[
      def.key
    ] ?? null;
  const fmt = (v: number) => formatMetric(v, def.unit);
  const selected = d.departments.find((r) => r.id === filters.departmentId);

  return (
    <div className="space-y-5">
      {selected ? (
        <DepartmentDetailCard
          department={selected}
          targets={d.targets}
          onClose={() =>
            onFiltersChange({ ...filters, departmentId: undefined })
          }
        />
      ) : (
        <div className="overflow-hidden rounded-card border border-border bg-surface">
          <h3 className="bg-brand-dark px-5 py-3 font-body font-semibold text-white">
            Comparação entre departamentos
          </h3>
          <div className="p-5">
            <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
              <Select
                className="min-w-[15rem]"
                items={metrics.map((x) => ({ value: x.key, label: x.label }))}
                value={def.key}
                onValueChange={(v) => setMetric(v as DepartmentMetric['key'])}
              />
            </div>
            <RankedBars
              rows={d.departments.map((r) => ({
                id: r.id,
                label: r.name,
                value: r[def.key] ?? null,
              }))}
              format={fmt}
              target={target}
              direction={def.direction}
              rowColor={deptColor}
              onSelect={(row) =>
                onFiltersChange({ ...filters, departmentId: Number(row.id) })
              }
            />
            <p className="mt-3 font-body text-xs text-ink-faint">
              Os {d.departments.length} departamentos com mais colaboradores.
              Clique num departamento para ver o seu detalhe.
            </p>
          </div>
        </div>
      )}

      <div className="overflow-hidden rounded-card border border-border bg-surface">
        <h3 className="bg-brand-dark px-5 py-3 font-body font-semibold text-white">
          Composição por tipo de vínculo
        </h3>
        <div className="p-5">
          {d.composition.categories.length === 0 ? null : (
            <StackedBars
              categories={d.composition.categories}
              categoryColor={(ci) => {
                const idx = d.departments.findIndex(
                  (x) => x.name === d.composition.categories[ci],
                );
                return deptColor(idx >= 0 ? idx : ci);
              }}
              series={d.composition.series.map((s) => ({
                key: s.key,
                label: CONTRACT_LABEL[s.key] ?? s.key,
                values: s.values,
              }))}
            />
          )}
        </div>
      </div>
    </div>
  );
}
