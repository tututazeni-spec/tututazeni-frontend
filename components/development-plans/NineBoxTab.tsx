// components/development-plans/NineBoxTab.tsx
// Separador "Matriz 9 Box" — Performance x Potencial (0-100) calculados no
// backend a partir das avaliações de desempenho aprovadas (ver
// src/evaluation360/nine-box-engine.ts). Cartões clicáveis (drill-down),
// filtros de período e departamento, percentagem e variação por cartão e
// aviso para quem ficou fora das 9 categorias por dados insuficientes.
// Dados via hooks/useNineBoxMatrix.ts.

'use client';

import { useMemo, useState } from 'react';
import {
  useNineBoxConfig,
  useNineBoxMatrix,
  useSaveNineBoxSnapshot,
} from '@/hooks/useNineBoxMatrix';
import { useHasRole } from '@/hooks/useCurrentRole';
import type { NineBoxFilters } from '@/hooks/useNineBoxMatrix';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDateTime } from '@/lib/format';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { NineBoxConfigModal } from './NineBoxConfigModal';
import { NineBoxEmployeeRow } from './NineBoxEmployeeRow';
import { NineBoxGrid } from './NineBoxGrid';
import type { NineBoxCardData } from './types';

const LATEST = 'LATEST';
const CUSTOM = 'CUSTOM';
const ALL_DEPARTMENTS = 'ALL';
const INSUFFICIENT = 'INSUFFICIENT';
const DEPT_PARAMS = { limit: 200 };

// Valor do filtro de período → parâmetros da API.
//   LATEST | cycle:<id> | year:<aaaa> | sem:<aaaa>-<1|2>
function periodFilters(value: string): NineBoxFilters {
  if (value.startsWith('cycle:')) return { cycleId: Number(value.slice(6)) };
  if (value.startsWith('year:')) return { year: Number(value.slice(5)) };
  if (value.startsWith('sem:')) {
    const [year, semester] = value.slice(4).split('-').map(Number);
    return { year, semester };
  }
  return {};
}

export function NineBoxTab() {
  const [period, setPeriod] = useState(LATEST);
  const [department, setDepartment] = useState(ALL_DEPARTMENTS);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [drill, setDrill] = useState<string | null>(null);
  const [configOpen, setConfigOpen] = useState(false);

  const filters: NineBoxFilters = {
    ...(period === CUSTOM
      ? { ...(from ? { from } : {}), ...(to ? { to } : {}) }
      : periodFilters(period)),
    ...(department !== ALL_DEPARTMENTS
      ? { departmentId: Number(department) }
      : {}),
  };

  const {
    canSeeNineBox,
    periods,
    matrix,
    loading,
    error,
    employees,
    employeesLoading,
  } = useNineBoxMatrix(filters, drill);

  const isAdmin = useHasRole(['ADMIN']);
  const configQuery = useNineBoxConfig(canSeeNineBox);
  const saveSnapshot = useSaveNineBoxSnapshot();

  const departmentsQuery = useApiQuery<{
    data: { id: number; name: string }[];
  }>(queryKeys.departments.list(DEPT_PARAMS), '/departments', {
    params: DEPT_PARAMS,
    enabled: canSeeNineBox,
    staleTime: STALE_TIME.SEMI_STATIC,
  });

  const periodItems = useMemo(() => {
    const years = [
      ...new Set(periods.map((p) => new Date(p.endDate).getUTCFullYear())),
    ].sort((a, b) => b - a);
    return [
      { value: LATEST, label: 'Ciclo mais recente' },
      ...periods.map((p) => ({ value: `cycle:${p.id}`, label: p.name })),
      { value: CUSTOM, label: 'Período personalizado' },
      ...years.flatMap((y) => [
        { value: `year:${y}`, label: `Ano ${y}` },
        { value: `sem:${y}-1`, label: `${y} · 1.º semestre` },
        { value: `sem:${y}-2`, label: `${y} · 2.º semestre` },
      ]),
    ];
  }, [periods]);

  const departmentItems = useMemo(
    () => [
      { value: ALL_DEPARTMENTS, label: 'Todos os departamentos' },
      ...(departmentsQuery.data?.data ?? []).map((d) => ({
        value: String(d.id),
        label: d.name,
      })),
    ],
    [departmentsQuery.data],
  );

  if (!canSeeNineBox) {
    return (
      <div className="rounded-card border border-border bg-surface p-6 text-sm text-ink-muted">
        Sem permissão para ver a matriz 9 Box.
      </div>
    );
  }

  const drillCard: NineBoxCardData | undefined = matrix?.cards.find(
    (c) => c.box === drill,
  );
  const drillTitle =
    drill === INSUFFICIENT
      ? 'Dados insuficientes'
      : (drillCard?.label ?? 'Colaboradores');
  const classified = matrix?.totals.classified ?? 0;
  const insufficient = matrix?.totals.insufficient ?? 0;

  return (
    <div className="relative overflow-hidden rounded-[22px] bg-[#071433] p-6 text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      {/* Fundo azul-marinho (matriz.png) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433]"
      />
      <div className="relative flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-stretch gap-4">
            <span
              aria-hidden="true"
              className="w-1 rounded-full bg-[#34D14F]"
            />
            <div>
              <h2 className="m-0 font-body text-3xl font-extrabold">
                Matriz 9 Box
              </h2>
              <p className="m-0 mt-1 font-body text-base text-white/75">
                Performance vs Potencial
              </p>
            </div>
          </div>
          <span className="rounded-full border-2 border-[#1D6FE8]/70 px-5 py-2 font-body text-sm font-semibold">
            {classified} colaboradores
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            variant="dark"
            items={periodItems}
            value={period}
            label="Período"
            onValueChange={setPeriod}
          />
          <Select
            variant="dark"
            items={departmentItems}
            value={department}
            label="Departamento"
            onValueChange={setDepartment}
          />
        </div>

        {period === CUSTOM && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1 font-body text-xs text-white/80">
              De
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(e) => setFrom(e.target.value)}
                className="rounded-control border border-white/30 bg-white/10 px-3 py-2 text-sm text-white [color-scheme:dark] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              />
            </label>
            <label className="flex flex-col gap-1 font-body text-xs text-white/80">
              Até
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(e) => setTo(e.target.value)}
                className="rounded-control border border-white/30 bg-white/10 px-3 py-2 text-sm text-white [color-scheme:dark] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              />
            </label>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            intent="onDark"
            size="sm"
            loading={saveSnapshot.isPending}
            onClick={() => saveSnapshot.mutate(filters)}
          >
            Guardar no histórico
          </Button>
          {isAdmin && configQuery.data && (
            <Button
              intent="onDarkGhost"
              size="sm"
              onClick={() => setConfigOpen(true)}
            >
              Configurar pesos e limites
            </Button>
          )}
          {matrix && (
            <span className="font-body text-xs text-white/70">
              Pesos:{' '}
              {matrix.config.version === 0
                ? 'predefinidos'
                : `versão ${matrix.config.version}`}
              {' · '}Baixo &lt; {matrix.thresholds.mid} · Médio{' '}
              {matrix.thresholds.mid}–{matrix.thresholds.high - 1} · Alto ≥{' '}
              {matrix.thresholds.high}
            </span>
          )}
        </div>

        {matrix && matrix.period.cycleNames.length > 0 && (
          <p className="m-0 font-body text-xs text-white/70">
            Período: {matrix.period.cycleNames.join(', ')}
            {matrix.period.previousCycleName
              ? ` · variação face a ${matrix.period.previousCycleName}`
              : ''}
            {matrix.lastUpdated
              ? ` · última actualização ${formatDateTime(matrix.lastUpdated)}`
              : ''}
          </p>
        )}

        {insufficient > 0 && matrix && (
          <AlertCard
            variant="warning"
            title="Há colaboradores fora da matriz"
            message={`${insufficient} ${
              insufficient === 1
                ? 'colaborador não tem'
                : 'colaboradores não têm'
            } dados suficientes para ser classificados. Ver quem são e porquê.`}
            detail={matrix.insufficientByReason
              .map((r) => `${r.label}: ${r.count}`)
              .join(' · ')}
            actionLabel="Ver colaboradores"
            onAction={() => setDrill(INSUFFICIENT)}
          />
        )}

        {loading && !matrix ? (
          <Skeleton
            rows={1}
            wrapperClassName="space-y-4"
            itemClassName="skeleton-shimmer h-80 rounded-card"
          />
        ) : error ? (
          <AlertCard
            variant="danger"
            title="Não foi possível carregar a matriz"
            message="Tenta novamente dentro de instantes."
          />
        ) : matrix && matrix.period.cycleIds.length === 0 ? (
          <EmptyState
            title="Sem ciclos de avaliação neste período"
            description="Escolhe outro período ou aguarda o início de um ciclo de avaliação de desempenho."
          />
        ) : matrix && classified === 0 ? (
          <EmptyState
            title="Ainda não há colaboradores classificados"
            description="A matriz só usa avaliações de desempenho aprovadas, com dados de potencial."
          />
        ) : matrix ? (
          <ErrorBoundary source="development-plans.NineBoxGrid">
            <NineBoxGrid
              cards={matrix.cards}
              thresholds={matrix.thresholds}
              onSelect={setDrill}
            />
          </ErrorBoundary>
        ) : null}
      </div>

      {isAdmin && configQuery.data && (
        <NineBoxConfigModal
          key={configQuery.data.version}
          open={configOpen}
          onClose={() => setConfigOpen(false)}
          config={configQuery.data}
        />
      )}

      <Modal
        open={drill !== null}
        onOpenChange={(open) => {
          if (!open) setDrill(null);
        }}
      >
        <ModalContent
          navyHeader
          title={drillTitle}
          description={
            drill === INSUFFICIENT
              ? 'Fora das 9 categorias, com a razão de cada um.'
              : undefined
          }
          className="max-w-xl text-ink"
        >
          {employeesLoading ? (
            <Skeleton rows={4} />
          ) : employees.length === 0 ? (
            <p className="m-0 font-body text-sm text-ink-muted">
              Nenhum colaborador nesta categoria.
            </p>
          ) : (
            <ul className="m-0 flex max-h-96 list-none flex-col divide-y divide-border overflow-y-auto p-0">
              {employees.map((e) => (
                <NineBoxEmployeeRow key={e.userId} employee={e} />
              ))}
            </ul>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
}
