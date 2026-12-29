// components/departments/PositionsView.tsx
// Separador "Cargos & Funções" (docs/modulo_departments.md Ponto 6) — cargos
// existentes nos departamentos, agregados entre toda a organização, com
// filtros, indicadores e detalhe por cargo. Distinto do picker simples em
// GET /positions (usado por live-classes/trainings) — consome
// GET /departments/positions.

'use client';

import { useState } from 'react';
import { keepPreviousData } from '@tanstack/react-query';
import {
  Briefcase,
  Building2,
  Filter,
  Layers,
  Plus,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useDebounce } from '@/hooks/useDebounce';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { ADMIN_ROLES } from '@/lib/roles';
import { LEVEL_CFG } from './constants';
import type { PosLevel } from './types';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import type { DepartmentNode, PaginatedPositions, PositionRow } from './types';
import { DepartmentExportMenu, fetchAllRows } from './DepartmentExportMenu';

import { PositionDetailModal } from './PositionDetailModal';
import { PositionFormModal } from './PositionFormModal';
import { BreakdownCard } from './BreakdownCard';

// Paleta para categorias dinâmicas (ex.: famílias profissionais): a cor sai de um
// hash do rótulo, por isso cada família mantém sempre a mesma cor.
const FAMILY_PALETTE = [
  '#2563EB',
  '#16A34A',
  '#7C3AED',
  '#D6963A',
  '#0891B2',
  '#DC2626',
  '#DB2777',
  '#65A30D',
];
function familyBarColor(label: string): string {
  let h = 0;
  for (const ch of label) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return FAMILY_PALETTE[h % FAMILY_PALETTE.length];
}

// Cor da barra por nível hierárquico (chave = rótulo mostrado)
const LEVEL_BAR_COLOR: Record<string, string> = {
  Estagiário: '#94A3B8',
  Júnior: '#16A34A',
  Pleno: '#2563EB',
  Sénior: '#7C3AED',
  'Líder de Equipa': '#D6963A',
  Gestor: '#0891B2',
  Director: '#DC2626',
  Executivo: '#0F1F3D',
};
import { EmptyState } from '@/components/ui/EmptyState';
import { MoreFilters } from '@/components/ui/MoreFilters';

function flattenTree(
  nodes: DepartmentNode[],
  depth = 0,
): Array<{ value: string; label: string }> {
  return nodes.flatMap((n) => [
    { value: String(n.id), label: `${'— '.repeat(depth)}${n.name}` },
    ...flattenTree(n.children ?? [], depth + 1),
  ]);
}

export function PositionsView() {
  const canManage = useHasRole(ADMIN_ROLES);

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [level, setLevel] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const debouncedSearch = useDebounce(search);

  const params = {
    page,
    limit: 20,
    search: debouncedSearch || undefined,
    departmentId: departmentId || undefined,
    level: level || undefined,
    active: activeFilter || undefined,
  };

  const { data: tree } = useApiQuery<DepartmentNode[]>(
    queryKeys.departments.tree(),
    '/departments/tree',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const deptItems = flattenTree(tree ?? []);

  const {
    data,
    isLoading: loading,
    error: queryError,
  } = useApiQuery<PaginatedPositions>(
    queryKeys.departments.positions(params),
    '/departments/positions',
    {
      params,
      staleTime: STALE_TIME.DYNAMIC,
      placeholderData: keepPreviousData,
    },
  );
  const error = queryError?.message ?? null;
  const indicators = data?.indicators;

  return (
    <div>
      {/* Indicadores */}
      {indicators && (
        <div className="mb-5 space-y-3">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            <NavyStatCard
              icon={Briefcase}
              tone="blue"
              label="Total de cargos"
              value={indicators.total}
            />
            <NavyStatCard
              icon={UserCheck}
              tone="green"
              label="Activos"
              value={indicators.active}
            />
            <NavyStatCard
              icon={UserX}
              tone="orange"
              label="Inactivos"
              value={indicators.inactive}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <BreakdownCard
              title="Por família profissional"
              barColor={familyBarColor}
              buckets={indicators.byJobFamily}
            />
            <BreakdownCard
              title="Por nível hierárquico"
              barColor={(label) => LEVEL_BAR_COLOR[label]}
              buckets={indicators.byLevel.map((b) => ({
                label: LEVEL_CFG[b.label as PosLevel]?.label ?? b.label,
                count: b.count,
              }))}
            />
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-[220px] flex-1">
          <SearchInput
            variant="underline"
            placeholder="Pesquisar por cargo, código ou função…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <div className="min-w-[190px]">
          <Select
            variant="underline"
            icon={Building2}
            items={[
              { value: 'ALL', label: 'Todos os departamentos' },
              ...deptItems.map((d) => ({
                value: String(d.value),
                label: d.label,
              })),
            ]}
            value={departmentId || 'ALL'}
            onValueChange={(v) => {
              setDepartmentId(v === 'ALL' ? '' : v);
              setPage(1);
            }}
          />
        </div>
        <div className="min-w-[160px]">
          <Select
            variant="underline"
            icon={Filter}
            items={[
              { value: 'ALL', label: 'Todos os estados' },
              { value: 'true', label: 'Activos' },
              { value: 'false', label: 'Inactivos' },
            ]}
            value={activeFilter || 'ALL'}
            onValueChange={(v) => {
              setActiveFilter(v === 'ALL' ? '' : v);
              setPage(1);
            }}
          />
        </div>
        <MoreFilters values={[level]}>
          <div className="min-w-[160px]">
            <Select
              variant="underline"
              icon={Layers}
              items={[
                { value: 'ALL', label: 'Todos os níveis' },
                ...(Object.keys(LEVEL_CFG) as PosLevel[]).map((lvl) => ({
                  value: lvl,
                  label: LEVEL_CFG[lvl].label,
                })),
              ]}
              value={level || 'ALL'}
              onValueChange={(v) => {
                setLevel(v === 'ALL' ? '' : v);
                setPage(1);
              }}
            />
          </div>
        </MoreFilters>
        <DepartmentExportMenu
          className="ml-auto"
          build={async () => {
            const all = await fetchAllRows<PositionRow>(
              '/departments/positions',
              {
                search: debouncedSearch || undefined,
                departmentId: departmentId || undefined,
                level: level || undefined,
                active: activeFilter || undefined,
              },
            );
            return {
              title: 'Cargos e funções',
              headers: [
                'Cargo',
                'Código',
                'Função',
                'Departamento',
                'Nível',
                'Reporta a',
                'Posições',
                'Ocupadas',
                'Vagas',
                'Estado',
              ],
              rows: all.map((p) => [
                p.name,
                p.code,
                p.jobFunction,
                p.department?.name,
                p.level
                  ? (LEVEL_CFG[p.level as PosLevel]?.label ?? p.level)
                  : '',
                p.reportsTo?.name,
                p.headcountPlanned,
                p.headcountOccupied,
                p.vacancies,
                p.active ? 'Activo' : 'Inactivo',
              ]),
            };
          }}
        />
        {canManage && (
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus size={14} strokeWidth={1.75} />
            Novo cargo
          </Button>
        )}
      </div>

      {/* Tabela */}
      {loading && (
        <Skeleton
          rows={6}
          wrapperClassName="space-y-2"
          itemClassName="h-14 rounded-card bg-surface-sunken"
        />
      )}
      {error && (
        <div className="px-4 py-8 text-center text-sm text-danger">{error}</div>
      )}
      {!loading && !error && (
        <Table
          wrapperClassName="overflow-x-visible"
          className="table-fixed [&_td]:break-words [&_td]:px-1.5 [&_td]:py-2 [&_td]:align-middle [&_td]:text-[11px] [&_th]:px-1.5 [&_th]:py-2 [&_th]:text-[10px] [&_th]:leading-tight [&_th]:[overflow-wrap:anywhere]"
        >
          <TableHead className="bg-brand-dark [&_th]:text-white">
            <TableRow className="hover:bg-transparent">
              <TableHeaderCell className="w-[16%]">Cargo</TableHeaderCell>
              <TableHeaderCell className="w-[16%]">Função</TableHeaderCell>
              <TableHeaderCell className="w-[14%]">
                Departamento
              </TableHeaderCell>
              <TableHeaderCell className="w-[9%]">Nível</TableHeaderCell>
              <TableHeaderCell className="w-[14%]">Reporta a</TableHeaderCell>
              <TableHeaderCell className="w-[8%]">Posições</TableHeaderCell>
              <TableHeaderCell className="w-[9%] whitespace-nowrap">
                Ocupadas
              </TableHeaderCell>
              <TableHeaderCell className="w-[6%]">Vagas</TableHeaderCell>
              <TableHeaderCell className="w-[8%]">Estado</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data?.data.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={9}
                  className="py-12 text-center text-ink-faint"
                >
                  Nenhum cargo encontrado
                </TableCell>
              </TableRow>
            ) : (
              data?.data.map((pos) => (
                <TableRow
                  key={pos.id}
                  className="cursor-pointer hover:bg-transparent"
                  onClick={() => setDetailId(pos.id)}
                >
                  <TableCell>
                    <span className="text-sm font-medium text-black">
                      {pos.name}
                    </span>
                  </TableCell>
                  <TableCell className="text-sm text-black">
                    {pos.jobFunction ?? '—'}
                  </TableCell>
                  <TableCell className="text-sm text-black">
                    {pos.department?.name ?? '—'}
                  </TableCell>
                  <TableCell className="text-sm text-black">
                    {pos.level
                      ? (LEVEL_CFG[pos.level as PosLevel]?.label ?? pos.level)
                      : '—'}
                  </TableCell>
                  <TableCell className="text-sm text-black">
                    {pos.reportsTo?.name ?? '—'}
                  </TableCell>
                  <TableCell className="text-sm text-black">
                    {pos.headcountPlanned}
                  </TableCell>
                  <TableCell className="text-sm text-black">
                    {pos.headcountOccupied}
                  </TableCell>
                  <TableCell className="text-sm text-black">
                    {pos.vacancies}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold text-white ${
                        pos.active ? 'bg-[#22A559]' : 'bg-[#DC2626]'
                      }`}
                    >
                      {pos.active ? 'Activo' : 'Inactivo'}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      {data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs text-ink-faint">
            Página {data.page} de {data.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              intent="secondary"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Anterior
            </Button>
            <Button
              intent="secondary"
              size="sm"
              disabled={page === data.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Próxima
            </Button>
          </div>
        </div>
      )}

      {createOpen && <PositionFormModal onClose={() => setCreateOpen(false)} />}
      {detailId != null && (
        <PositionDetailModal
          positionId={detailId}
          onClose={() => setDetailId(null)}
        />
      )}
    </div>
  );
}
