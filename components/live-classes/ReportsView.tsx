// components/live-classes/ReportsView.tsx
// Separador "Relatórios" (docs/aulas-ao-vivo.md secção 13) — aulas
// realizadas/canceladas, horas ministradas, participantes/presenças/
// ausências/atrasos, avaliação média, desempenho por formador, participação
// por departamento/unidade, horas por colaborador. Exportação CSV — mesmo
// padrão de components/trainings/ReportsView.tsx.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { PdfFromCsvButton } from '@/components/ui/PdfFromCsvButton';
import { useState } from 'react';
import {
  Ban,
  CalendarDays,
  Clock,
  Download,
  Star,
  TimerReset,
  UserCheck,
  UserX,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Card } from '@/components/ui/Card';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { buttonVariants } from '@/components/ui/Button';
import type { LiveClassesReport } from './types';

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_ITEMS = [
  { value: 'ALL', label: 'Todos os anos' },
  ...Array.from({ length: 5 }, (_, i) => {
    const y = CURRENT_YEAR - i;
    return { value: String(y), label: String(y) };
  }),
];

// Cabeçalho dos cartões de ranking: #0F1F3D a 60%.
const REPORT_CARD_HEADER =
  'bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white';

function RankedList({
  rows,
  empty,
}: {
  rows: { label: string; count: number }[];
  empty: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="px-4 py-6 text-center font-body text-sm text-ink-faint">
        {empty}
      </p>
    );
  }
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <div className="space-y-2 p-4">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3">
          <span
            className="w-32 shrink-0 truncate font-body text-xs text-ink-muted"
            title={r.label}
          >
            {r.label}
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken">
            <BarFill
              className="h-full rounded-full bg-primary"
              percent={Math.round((r.count / max) * 100)}
            />
          </div>
          <span className="w-8 text-right font-mono text-xs text-ink-faint">
            {r.count}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ReportsView() {
  const [year, setYear] = useState('ALL');

  const params: Record<string, string | number | undefined> = {};
  if (year !== 'ALL') params.year = year;

  const { data, isLoading } = useApiQuery<LiveClassesReport>(
    queryKeys.liveClasses.reports(params),
    '/live-classes/reports/overview',
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  const exportQuery = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v != null) as [string, string][],
  ).toString();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Select
          variant="underline"
          icon={CalendarDays}
          items={YEAR_ITEMS}
          value={year}
          onValueChange={setYear}
          className="w-40"
        />
        <a
          href={`/api/live-classes/reports/export${exportQuery ? `?${exportQuery}` : ''}`}
          className={buttonVariants({ intent: 'ghost', size: 'sm' })}
        >
          <Download size={14} strokeWidth={1.75} />
          Exportar CSV
        </a>
        <PdfFromCsvButton
          path={`/live-classes/reports/export${exportQuery ? `?${exportQuery}` : ''}`}
          title="Relatório de aulas ao vivo"
        />
      </div>

      {isLoading || !data ? (
        <Skeleton
          rows={4}
          wrapperClassName="grid grid-cols-2 gap-4 md:grid-cols-4"
          itemClassName="skeleton-shimmer h-[155px] rounded-panel"
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <NavyStatCard
              tab="list"
              icon={CalendarDays}
              tone="blue"
              label="Aulas"
              value={data.totals.classes}
            />
            <NavyStatCard
              tab="list"
              icon={CheckCircle2}
              tone="green"
              label="Realizadas"
              value={data.totals.completed}
            />
            <NavyStatCard
              tab="list"
              icon={Ban}
              tone="red"
              label="Canceladas"
              value={data.totals.cancelled}
            />
            <NavyStatCard
              tab="list"
              icon={Clock}
              tone="orange"
              label="Horas ministradas"
              value={data.totals.hoursDelivered}
            />
          </div>

          <div>
            <h3 className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
              Participantes e presença
            </h3>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <NavyStatCard
                tab="attendance"
                icon={Users}
                tone="blue"
                label="Participantes"
                value={data.attendance.participants}
              />
              <NavyStatCard
                tab="attendance"
                icon={UserCheck}
                tone="green"
                label="Presenças"
                value={data.attendance.present}
              />
              <NavyStatCard
                tab="attendance"
                icon={UserX}
                tone="red"
                label="Ausências"
                value={data.attendance.absent}
              />
              <NavyStatCard
                tab="attendance"
                icon={TimerReset}
                tone="orange"
                label="Atrasos"
                value={data.attendance.late}
              />
              <SpeedometerStatCard
                label="Taxa de presença"
                value={data.attendance.attendanceRate}
                bands={RATE_BANDS}
                display={`${Math.round(data.attendance.attendanceRate)}%`}
              />
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
              Avaliação
            </h3>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <NavyStatCard
                tab="evaluations"
                icon={Star}
                tone="orange"
                label="Avaliação média"
                value={
                  data.avgEvaluation != null ? `${data.avgEvaluation} / 5` : '—'
                }
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="overflow-hidden p-0">
              <div className={REPORT_CARD_HEADER}>Desempenho por formador</div>
              <RankedList
                rows={data.byInstructor.map((i) => ({
                  label: i.instructor,
                  count: i.completed,
                }))}
                empty="Sem formadores"
              />
            </Card>
            <Card className="overflow-hidden p-0">
              <div className={REPORT_CARD_HEADER}>
                Participação por departamento
              </div>
              <RankedList
                rows={data.byDepartment.map((d) => ({
                  label: d.department,
                  count: d.count,
                }))}
                empty="Sem departamentos"
              />
            </Card>
            <Card className="overflow-hidden p-0">
              <div className={REPORT_CARD_HEADER}>Participação por unidade</div>
              <RankedList
                rows={data.byUnit.map((u) => ({
                  label: u.unit,
                  count: u.count,
                }))}
                empty="Sem unidades"
              />
            </Card>
          </div>

          <Card className="overflow-hidden p-0">
            <div className={REPORT_CARD_HEADER}>
              Horas de formação por colaborador (top 20)
            </div>
            <RankedList
              rows={data.hoursByCollaborator.map((h) => ({
                label: h.collaborator,
                count: h.hours,
              }))}
              empty="Sem horas registadas"
            />
          </Card>
        </>
      )}
    </div>
  );
}
