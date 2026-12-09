// components/live-classes/ReportsView.tsx
// Separador "Relatórios" (docs/aulas-ao-vivo.md secção 13) — aulas
// realizadas/canceladas, horas ministradas, participantes/presenças/
// ausências/atrasos, avaliação média, desempenho por formador, participação
// por departamento/unidade, horas por colaborador. Exportação CSV — mesmo
// padrão de components/trainings/ReportsView.tsx.

'use client';

import { InfoPanel } from '@/components/ui/InfoPanel';
import { NavyBarList } from '@/components/ui/NavyBars';
import { PdfFromCsvButton } from '@/components/ui/PdfFromCsvButton';
import { useState } from 'react';
import {
  Ban,
  Building2,
  CalendarDays,
  Clock,
  Download,
  GraduationCap,
  MapPin,
  type LucideIcon,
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

function RankedList({
  title,
  icon,
  rows,
  empty,
}: {
  title: string;
  icon: LucideIcon;
  rows: { label: string; count: number }[];
  empty: string;
}) {
  return (
    <InfoPanel title={title} icon={icon} compact>
      <NavyBarList
        empty={empty}
        rows={rows.map((r, i) => ({
          key: `${i}-${r.label}`,
          label: r.label,
          value: r.count,
          display: r.count,
        }))}
      />
    </InfoPanel>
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
            <RankedList
              title="Desempenho por formador"
              icon={GraduationCap}
              rows={data.byInstructor.map((i) => ({
                label: i.instructor,
                count: i.completed,
              }))}
              empty="Sem formadores"
            />
            <RankedList
              title="Participação por departamento"
              icon={Building2}
              rows={data.byDepartment.map((d) => ({
                label: d.department,
                count: d.count,
              }))}
              empty="Sem departamentos"
            />
            <RankedList
              title="Participação por unidade"
              icon={MapPin}
              rows={data.byUnit.map((u) => ({
                label: u.unit,
                count: u.count,
              }))}
              empty="Sem unidades"
            />
          </div>

          <RankedList
            title="Horas de formação por colaborador (top 20)"
            icon={Clock}
            rows={data.hoursByCollaborator.map((h) => ({
              label: h.collaborator,
              count: h.hours,
            }))}
            empty="Sem horas registadas"
          />
        </>
      )}
    </div>
  );
}
