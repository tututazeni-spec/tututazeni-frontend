// components/departments/ReportsView.tsx
// Separador "Relatórios" (docs/modulo_departments.md Ponto 9). Cobre os
// relatórios suportados por dados já existentes no schema (headcount,
// cargos ocupados/vagas, distribuição, admissões/saídas, rotatividade,
// antiguidade) — ver DepartmentsService.getReports(). Formação, Avaliações,
// Competências, PDI, Férias e Custos exigem dados de outros módulos e ficam
// fora deste âmbito (ver memória do projecto).

'use client';

import { CONTRACT_LABELS } from '@/components/employees/constants';
import { useState } from 'react';
import {
  Briefcase,
  Building2,
  Clock,
  Landmark,
  LogIn,
  LogOut,
  MapPin,
  Users,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useUnits } from './departmentFormData';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import type { DepartmentNode, ReportsData } from './types';
import { DepartmentExportMenu } from './DepartmentExportMenu';

import { EmptyState } from '@/components/ui/EmptyState';

function flattenTree(
  nodes: DepartmentNode[],
  depth = 0,
): Array<{ value: string; label: string }> {
  return nodes.flatMap((n) => [
    { value: String(n.id), label: `${'— '.repeat(depth)}${n.name}` },
    ...flattenTree(n.children ?? [], depth + 1),
  ]);
}

const BAR_COLORS = [
  '#2563EB',
  '#16A34A',
  '#F97316',
  '#9333EA',
  '#DC2626',
  '#0891B2',
  '#CA8A04',
  '#DB2777',
  '#4F46E5',
  '#65A30D',
];

interface BarListProps {
  title: string;
  items: Array<{ label: string; count: number }>;
  suffix?: string;
  /** Cada item com uma cor própria (em vez da cor primária única). */
  multiColor?: boolean;
}

function BarList({
  title,
  items,
  suffix = '',
  multiColor = false,
}: BarListProps) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <Card className="overflow-hidden">
      <div className="bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
        {title}
      </div>
      {items.length === 0 ? (
        <EmptyState variant="inline" title="Sem dados" />
      ) : (
        <div className="space-y-2 p-4">
          {items.slice(0, 10).map((item, i) => (
            <div key={i}>
              <div className="mb-0.5 flex items-start justify-between text-xs">
                <span className="min-w-0 break-words pr-2 text-ink-muted">
                  {item.label}
                </span>
                <span className="flex-shrink-0 text-ink-faint">
                  {item.count}
                  {suffix}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-sunken">
                <div
                  className={`bar-grow h-full rounded-full ${multiColor ? '' : 'bg-primary'}`}
                  style={{
                    width: `${(item.count / max) * 100}%`,
                    ...(multiColor && {
                      backgroundColor: BAR_COLORS[i % BAR_COLORS.length],
                    }),
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

const ACTIVE_ITEMS = [
  { value: 'ALL', label: 'Todos os estados' },
  { value: 'true', label: 'Activos' },
  { value: 'false', label: 'Inactivos' },
];

export function ReportsView() {
  const [departmentId, setDepartmentId] = useState('');
  const [unitId, setUnitId] = useState('');
  const [active, setActive] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const params = {
    departmentId: departmentId || undefined,
    unitId: unitId || undefined,
    active: active || undefined,
    from: from || undefined,
    to: to || undefined,
  };

  const { data: tree } = useApiQuery<DepartmentNode[]>(
    queryKeys.departments.tree(),
    '/departments/tree',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const deptItems = [
    { value: 'ALL', label: 'Todos os departamentos' },
    ...flattenTree(tree ?? []),
  ];
  const { units } = useUnits();
  const unitItems = [
    { value: 'ALL', label: 'Todas as unidades' },
    ...units.map((u) => ({ value: String(u.id), label: u.name })),
  ];

  const { data, isLoading, error } = useApiQuery<ReportsData>(
    queryKeys.departments.reports(params),
    '/departments/reports',
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <DepartmentExportMenu
          disabled={!data}
          build={async () => {
            if (!data) throw new Error('Relatório ainda a carregar');
            const rows: (string | number | null | undefined)[][] = [
              ...data.headcountByDepartment.map((d) => [
                'Departamento',
                d.name,
                d.actual,
                d.expected,
                d.max,
                '',
              ]),
              ...data.headcountByUnit.map((u) => [
                'Unidade',
                u.name,
                u.actual,
                u.expected,
                u.max,
                '',
              ]),
              ...data.headcountByPosition.map((p) => [
                'Cargo',
                p.department ? `${p.name} (${p.department.name})` : p.name,
                p.occupied,
                p.planned,
                '',
                p.vacancies,
              ]),
              [
                'Resumo',
                'Colaboradores (total)',
                data.employeeDistribution.total,
                '',
                '',
                '',
              ],
              [
                'Resumo',
                'Activos',
                data.employeeDistribution.active,
                '',
                '',
                '',
              ],
              [
                'Resumo',
                'Inactivos',
                data.employeeDistribution.inactive,
                '',
                '',
                '',
              ],
              [
                'Resumo',
                'Admissões no período',
                data.admissions.total,
                '',
                '',
                '',
              ],
              ['Resumo', 'Saídas no período', data.exits.total, '', '', ''],
              [
                'Resumo',
                'Taxa de rotatividade (%)',
                data.turnoverRate,
                '',
                '',
                '',
              ],
              [
                'Resumo',
                'Antiguidade média (anos)',
                data.seniority.avgYears,
                '',
                '',
                '',
              ],
            ];
            return {
              title: 'Relatórios de departamentos',
              headers: [
                'Secção',
                'Item',
                'Actual / Ocupadas',
                'Previsto',
                'Máximo',
                'Vagas',
              ],
              rows,
            };
          }}
        />
      </div>

      {/* Filtros */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Select
          variant="underline"
          icon={Building2}
          items={deptItems}
          value={departmentId || 'ALL'}
          onValueChange={(v) => setDepartmentId(v === 'ALL' ? '' : v)}
          className="w-full"
        />
        <Select
          variant="underline"
          icon={Landmark}
          items={unitItems}
          value={unitId || 'ALL'}
          onValueChange={(v) => setUnitId(v === 'ALL' ? '' : v)}
          className="w-full"
        />
        <Select
          variant="underline"
          icon={MapPin}
          items={ACTIVE_ITEMS}
          value={active || 'ALL'}
          onValueChange={(v) => setActive(v === 'ALL' ? '' : v)}
          className="w-full"
        />
        <Input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="w-full"
          aria-label="Admissões/saídas a partir de"
        />
        <Input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="w-full"
          aria-label="Admissões/saídas até"
        />
      </div>

      {isLoading && <Skeleton rows={5} />}
      {error && (
        <div className="px-4 py-8 text-center text-sm text-danger">
          {error.message}
        </div>
      )}

      {!isLoading && !error && data && (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <NavyStatCard
              tab="employees"
              icon={Users}
              tone="blue"
              label="Colaboradores"
              value={data.employeeDistribution.total}
              sub={`${data.employeeDistribution.active} activos · ${data.employeeDistribution.inactive} inactivos`}
            />
            <NavyStatCard
              tab="positions"
              icon={Briefcase}
              tone={
                data.positionsOccupiedVsVacant.vacancies > 0
                  ? 'orange'
                  : 'green'
              }
              label="Cargos ocupados vs. vagas"
              value={`${data.positionsOccupiedVsVacant.occupied}/${data.positionsOccupiedVsVacant.planned}`}
              sub={`${data.positionsOccupiedVsVacant.vacancies} vagas`}
            />
            <NavyStatCard
              tab="historico"
              icon={LogIn}
              tone="green"
              label="Admissões no período"
              value={data.admissions.total}
            />
            <NavyStatCard
              tab="historico"
              icon={LogOut}
              tone={data.exits.total > 0 ? 'red' : 'blue'}
              label="Saídas no período"
              value={data.exits.total}
            />
            <DonutStatCard
              label="Taxa de rotatividade"
              value={data.turnoverRate}
              sub="saídas / efectivo actual"
            />
            <NavyStatCard
              icon={Clock}
              tone="blue"
              label="Antiguidade média"
              value={`${data.seniority.avgYears.toFixed(1)} anos`}
            />
          </div>

          {/* Headcount */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <BarList
              title="Número de colaboradores por departamento (actual)"
              items={data.headcountByDepartment.map((d) => ({
                label: d.name,
                count: d.actual,
              }))}
            />
            <BarList
              title="Número de colaboradores por unidade"
              items={data.headcountByUnit.map((u) => ({
                label: u.name,
                count: u.actual,
              }))}
            />
            <BarList
              title="Cargos ocupados vs. vagas"
              items={data.headcountByPosition
                .filter((p) => p.vacancies > 0)
                .map((p) => ({
                  label: `${p.name}${p.department ? ` (${p.department.name})` : ''}`,
                  count: p.vacancies,
                }))}
              suffix=" vagas"
              multiColor
            />
            <BarList
              title="Distribuição por localização"
              items={data.employeeDistribution.byLocation}
            />
            <BarList
              title="Distribuição por tipo de vínculo"
              items={data.employeeDistribution.byContractType.map((b) => ({
                ...b,
                label:
                  (CONTRACT_LABELS as Record<string, string>)[b.label] ??
                  b.label,
              }))}
            />
            <BarList
              title="Antiguidade (distribuição)"
              items={data.seniority.buckets}
            />
          </div>

          {/* Headcount por departamento: previsto vs. actual */}
          <Card className="overflow-hidden">
            <div className="bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
              Número de colaboradores previsto vs. actual, por departamento
            </div>
            {data.headcountByDepartment.length === 0 ? (
              <EmptyState variant="inline" title="Sem dados" />
            ) : (
              data.headcountByDepartment.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 text-sm last:border-0"
                >
                  <span className="min-w-0 flex-1 break-words text-ink">
                    {d.name}
                  </span>
                  <span className="flex-shrink-0 text-xs text-ink-muted">
                    {d.actual} actual · {d.expected ?? '—'} previsto ·{' '}
                    {d.max ?? '—'} limite
                  </span>
                </div>
              ))
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
