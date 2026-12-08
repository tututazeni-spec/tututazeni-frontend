// components/trainings/ReportsView.tsx
// Separador "Relatórios" (docs/trainings-detalhado.md pt.10) — serve
// Academia, RH e Administração: execução do plano, participantes, horas,
// formações por categoria/modalidade/formador, custos, satisfação/NPS,
// eficácia, competências desenvolvidas, certificados. Filtros (ano/
// modalidade) + exportação CSV, mesmo padrão de filtros de CalendarView.tsx.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { PdfFromCsvButton } from '@/components/ui/PdfFromCsvButton';
import { useState } from 'react';
import {
  Award,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  Lightbulb,
  List,
  Megaphone,
  Star,
  ThumbsUp,
  UserCheck,
  UserMinus,
  Users,
  UserX,
  XCircle,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatKz } from '@/lib/format';
import { Card } from '@/components/ui/Card';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import { ThermometerStatCard } from '@/components/ui/charts/ThermometerStatCard';
import { KpiCard } from '@/components/ui/KpiCard';
import { WalletStat } from '@/components/roi-impact/WalletStat';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { buttonVariants } from '@/components/ui/Button';
import { TYPE_CFG } from './constants';
import type { TrainingReport } from './types';

const CURRENT_YEAR = new Date().getFullYear();
const YEAR_ITEMS = [
  { value: 'ALL', label: 'Todos os anos' },
  ...Array.from({ length: 5 }, (_, i) => {
    const y = CURRENT_YEAR - i;
    return { value: String(y), label: String(y) };
  }),
];

const MODALITY_ITEMS = [
  { value: 'ALL', label: 'Todas as modalidades' },
  ...Object.entries(TYPE_CFG).map(([value, cfg]) => ({
    value,
    label: cfg.label,
  })),
];

const BAR_COLORS = [
  '#0F1F3D',
  '#1877F2',
  '#16A34A',
  '#E99A16',
  '#EF4657',
  '#7C3AED',
  '#0E9AA7',
  '#DB2777',
];

function RankedList({
  rows,
  empty,
  colorOffset,
}: {
  rows: { label: string; count: number }[];
  empty: string;
  /** Se definido, cada barra tem a sua cor (rodada por este desvio em cada card). */
  colorOffset?: number;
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
      {rows.map((r, idx) => (
        <div key={r.label} className="flex items-center gap-3">
          <span
            className={`w-32 shrink-0 truncate font-body text-xs ${
              colorOffset === undefined ? 'text-ink-muted' : 'text-black'
            }`}
            title={r.label}
          >
            {r.label}
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-sunken">
            <BarFill
              className={`h-full rounded-full ${
                colorOffset === undefined ? 'bg-primary' : ''
              }`}
              percent={Math.round((r.count / max) * 100)}
              style={{
                ...(colorOffset !== undefined && {
                  backgroundColor:
                    BAR_COLORS[(idx + colorOffset) % BAR_COLORS.length],
                }),
              }}
            />
          </div>
          <span
            className={`w-8 text-right font-body text-xs ${
              colorOffset === undefined
                ? 'font-mono text-ink-faint'
                : 'text-black'
            }`}
          >
            {r.count}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ReportsView() {
  const [year, setYear] = useState('ALL');
  const [modality, setModality] = useState('ALL');

  const params: Record<string, string | number | undefined> = {};
  if (year !== 'ALL') params.year = year;
  if (modality !== 'ALL') params.modality = modality;

  const { data, isLoading } = useApiQuery<TrainingReport>(
    queryKeys.trainings.reports(params),
    '/trainings/reports/overview',
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  const exportQuery = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v != null) as [string, string][],
  ).toString();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Select
            variant="underline"
            icon={CalendarDays}
            items={YEAR_ITEMS}
            value={year}
            onValueChange={setYear}
            className="w-40"
          />
          <Select
            variant="underline"
            icon={List}
            items={MODALITY_ITEMS}
            value={modality}
            onValueChange={setModality}
            className="w-48"
          />
        </div>
        <a
          href={`/api/trainings/reports/export${exportQuery ? `?${exportQuery}` : ''}`}
          className={buttonVariants({ intent: 'ghost', size: 'sm' })}
        >
          <Download size={14} strokeWidth={1.75} />
          Exportar CSV
        </a>
        <PdfFromCsvButton
          path={`/trainings/reports/export${exportQuery ? `?${exportQuery}` : ''}`}
          title="Relatório de formações"
        />
      </div>

      {isLoading || !data ? (
        <Skeleton
          rows={3}
          wrapperClassName="space-y-3"
          itemClassName="skeleton-shimmer h-24 rounded-card"
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <KpiCard
              tab="plans"
              icon={GraduationCap}
              label="Formações"
              value={data.totals.trainings}
              intent="primary"
            />
            <KpiCard
              tab="plans"
              icon={CalendarClock}
              label="Planeadas"
              value={data.totals.planned}
              intent="info"
            />
            <KpiCard
              tab="plans"
              icon={Megaphone}
              label="Publicadas"
              value={data.totals.published}
              intent="info"
            />
            <KpiCard
              tab="plans"
              icon={CheckCircle2}
              label="Concluídas"
              value={data.totals.completed}
              intent="success"
            />
            <KpiCard
              tab="plans"
              icon={XCircle}
              label="Canceladas"
              value={data.totals.cancelled}
              intent="danger"
            />
          </div>

          <div>
            <h3 className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
              Participantes
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <KpiCard
                icon={Users}
                label="Inscritos"
                value={data.participants.enrolled}
                intent="primary"
              />
              <KpiCard
                icon={UserCheck}
                label="Concluíram"
                value={data.participants.completed}
                intent="success"
              />
              <KpiCard
                icon={UserMinus}
                label="Não concluíram"
                value={data.participants.notCompleted}
                intent="warning"
              />
              <KpiCard
                icon={UserX}
                label="Cancelados"
                value={data.participants.cancelled}
                intent="danger"
              />
              <SpeedometerStatCard
                label="Taxa de participação"
                value={data.participants.participationRate}
                bands={RATE_BANDS}
                display={`${Math.round(data.participants.participationRate)}%`}
              />
              <SpeedometerStatCard
                label="Taxa de conclusão"
                value={data.participants.completionRate}
                bands={RATE_BANDS}
                display={`${Math.round(data.participants.completionRate)}%`}
              />
              <KpiCard
                icon={Clock}
                label="Horas de formação"
                value={data.hours.total}
              />
              <SpeedometerStatCard
                label="Execução do plano"
                value={data.planExecution.rate}
                bands={RATE_BANDS}
                display={`${Math.round(data.planExecution.rate)}%`}
              />
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
              Custos
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <WalletStat
                zoom
                tight
                plainValue
                image="/images/carteira.png"
                money="bills"
                tone="blue"
                label="Custo total"
                value={formatKz(data.costs.total)}
              />
              <WalletStat
                zoom
                tight
                plainValue
                image="/images/carteira.png"
                money="bills"
                tone="blue"
                label="Custo/participante"
                value={formatKz(data.costs.perParticipant)}
              />
              <WalletStat
                zoom
                tight
                plainValue
                image="/images/carteira-vermelha.png"
                money="coins"
                tone="red"
                label="Custo/hora"
                value={formatKz(data.costs.perHour)}
              />
              <ThermometerStatCard
                label="Execução orçamental"
                value={data.costs.budgetExecutionRate}
                bands={RATE_BANDS}
                display={`${Math.round(data.costs.budgetExecutionRate)}%`}
              />
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
              Satisfação e eficácia
            </h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <KpiCard
                icon={Star}
                label="Satisfação média"
                value={
                  data.satisfaction.avgRating != null
                    ? `${data.satisfaction.avgRating} / 5`
                    : '—'
                }
                intent="accent"
              />
              <KpiCard
                icon={ThumbsUp}
                label="NPS"
                value={
                  data.satisfaction.nps != null ? data.satisfaction.nps : '—'
                }
                intent="warning"
              />
              <DonutStatCard
                label="Taxa de aprovação"
                value={data.efficacy.approvalRate}
              />
              <KpiCard
                icon={Lightbulb}
                label="Competências desenvolvidas"
                value={data.competenciesDeveloped}
              />
              <KpiCard
                tab="certificates"
                icon={Award}
                label="Certificados emitidos"
                value={data.certificatesIssued}
                intent="primary"
              />
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="overflow-hidden p-0">
              <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
                Por categoria
              </div>
              <RankedList
                rows={data.byCategory.map((c) => ({
                  label: c.category,
                  count: c.count,
                }))}
                empty="Sem categorias"
                colorOffset={0}
              />
            </Card>
            <Card className="overflow-hidden p-0">
              <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
                Por modalidade
              </div>
              <RankedList
                rows={data.byModality.map((m) => ({
                  label:
                    TYPE_CFG[m.modality as keyof typeof TYPE_CFG]?.label ??
                    m.modality,
                  count: m.count,
                }))}
                empty="Sem modalidades"
                colorOffset={3}
              />
            </Card>
            <Card className="overflow-hidden p-0">
              <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
                Por formador
              </div>
              <RankedList
                rows={data.byInstructor.map((i) => ({
                  label: i.instructor,
                  count: i.count,
                }))}
                empty="Sem formadores"
                colorOffset={5}
              />
            </Card>
          </div>

          <Card className="overflow-hidden p-0">
            <div className="border-b border-border bg-brand-dark px-4 py-3 font-body text-xs font-medium uppercase tracking-wide text-white">
              Horas por departamento
            </div>
            <RankedList
              rows={data.hours.byDepartment.map((d) => ({
                label: d.department,
                count: d.hours,
              }))}
              empty="Sem horas registadas"
            />
          </Card>
        </>
      )}
    </div>
  );
}
