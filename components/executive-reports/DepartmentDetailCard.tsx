// components/executive-reports/DepartmentDetailCard.tsx
// Detalhe de um departamento, com o mesmo desenho dos cartões dos
// Indicadores Estratégicos.

import { Button } from '@/components/ui/Button';
import {
  availableMetrics,
  formatMetric,
  type DepartmentMetric,
} from './departmentMetrics';
import { NavyReportCard } from './NavyReportCard';
import { NavyStat } from './NavyStat';
import type { DepartmentChartsResponse, DepartmentRow } from './dashboardTypes';

const COLUMNS = 5;

export interface DepartmentDetailCardProps {
  department: DepartmentRow;
  targets: DepartmentChartsResponse['targets'];
  onClose: () => void;
}

export function DepartmentDetailCard({
  department,
  targets,
  onClose,
}: DepartmentDetailCardProps) {
  const metrics = availableMetrics([department]);
  const rows: DepartmentMetric[][] = [];
  for (let i = 0; i < metrics.length; i += COLUMNS)
    rows.push(metrics.slice(i, i + COLUMNS));

  const targetOf = (key: DepartmentMetric['key']) =>
    (targets as Partial<Record<DepartmentMetric['key'], number | null>>)[key] ??
    null;

  const toneOf = (m: DepartmentMetric) => {
    const value = department[m.key];
    const target = targetOf(m.key);
    if (value == null || target === null || !m.direction) return undefined;
    const ok =
      m.direction === 'HIGHER_IS_BETTER' ? value >= target : value <= target;
    return ok ? 'good' : 'bad';
  };

  const goals = metrics
    .filter((m) => targetOf(m.key) !== null)
    .map(
      (m) => `${m.label} ${formatMetric(targetOf(m.key) as number, m.unit)}`,
    );

  return (
    <NavyReportCard title={department.name}>
      <p className="mt-5 text-xs leading-6 text-white">
        Indicadores do departamento no período seleccionado.
      </p>

      {rows.map((row) => (
        <dl
          key={row[0].key}
          className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-5 md:gap-x-0 md:divide-x md:divide-white/60"
        >
          {row.map((m, i) => {
            const value = department[m.key];
            return (
              <NavyStat
                key={m.key}
                label={m.label}
                value={
                  value == null ? 'Sem dados' : formatMetric(value, m.unit)
                }
                tone={toneOf(m)}
                first={i === 0}
              />
            );
          })}
        </dl>
      ))}

      <div
        className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t pt-3 sm:pr-16"
        style={{ borderColor: 'rgba(96,165,250,0.65)' }}
      >
        <div className="flex min-w-0 gap-3">
          <span
            aria-hidden
            className="w-1 shrink-0 rounded-full"
            style={{ background: '#12e07f' }}
          />
          <p className="min-w-0 break-words text-xs text-white">
            <span className="font-bold">Metas: </span>
            {goals.length > 0 ? goals.join(' · ') : 'sem metas definidas'}
          </p>
        </div>
        <Button intent="onDark" size="sm" onClick={onClose}>
          Voltar à comparação
        </Button>
      </div>
    </NavyReportCard>
  );
}
