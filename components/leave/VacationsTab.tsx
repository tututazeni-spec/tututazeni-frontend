// components/leave/VacationsTab.tsx
// Separador "Férias" (docs/Modulo_Leave.md §3) — tabela anual de saldos e
// plano por colaborador (§3.1) e entrada para o modal "Novo pedido de
// férias" (§3.2). O colaborador vê só a sua linha; gestor a equipa; RH/ADMIN
// a organização — o âmbito é aplicado no backend.

'use client';

import { useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Building2,
  ChevronRight,
  Landmark,
  type LucideIcon,
  MapPin,
  Plus,
  Settings,
  Users,
} from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import {
  useDepartmentOptions,
  useUnitOptions,
} from '@/components/competencies/modelFormData';
import { useApiMutation } from '@/hooks/useApiQuery';
import { useDebounce } from '@/hooks/useDebounce';
import { useVacations, type VacationFilters } from '@/hooks/useLeave';
import { apiClient } from '@/lib/apiClient';
import { formatDate } from '@/lib/format';
import { exportTable, type ExportFormat } from '@/lib/tableExport';
import { useToast } from '@/providers/ToastProvider';
import { DEPT_COLORS, PLAN_STATE_CFG } from './constants';
import { NewVacationModal } from './NewVacationModal';
import type { VacationsResponse } from './types';

const ALL = 'ALL';

// Colaborador e Departamento à esquerda; restantes centrados.
const HEADERS: { label: string; center: boolean }[] = [
  { label: 'Colaborador', center: false },
  { label: 'Departamento', center: false },
  { label: 'Unidade', center: true },
  { label: 'Ano', center: true },
  { label: 'Atribuídos', center: true },
  { label: 'Transitados', center: true },
  { label: 'Reservados', center: true },
  { label: 'Gozados', center: true },
  { label: 'Disponível', center: true },
  { label: 'Próximo período', center: true },
  { label: 'Estado do plano', center: true },
];

const HEADER_CELL =
  'px-2 py-3 text-[11px] font-semibold uppercase tracking-wide text-white';
const BODY_CELL = 'px-2 py-2.5 text-xs text-brand-ink';

/* ── Badge de departamento (cor + ícone) ───────────────────── */
interface DeptStyle {
  bg: string;
  text: string;
  icon: LucideIcon;
}

const DEPT_STYLES: Record<string, DeptStyle> = {
  Engenharia: { bg: '#E6F0FF', text: '#1D6BF3', icon: Settings },
  'Recursos Humanos': { bg: '#F1E8FF', text: '#6D2FD6', icon: Users },
  Marketing: { bg: '#DDF5EA', text: '#16995F', icon: BarChart3 },
  Administração: { bg: '#E3ECFD', text: '#2F55C8', icon: Briefcase },
};
const DEPT_FALLBACK_ICON = Building2;

// Cor própria do departamento (fundo cheio, letra branca): a conhecida, ou
// uma da paleta escolhida pelo nome para ser estável entre renders.
function deptColor(name: string): string {
  const known = DEPT_STYLES[name]?.text;
  if (known) return known;
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return DEPT_COLORS[h % DEPT_COLORS.length];
}

// Estado do plano: cor cheia de cada estado, letra branca.
const PLAN_STATE_SOLID: typeof PLAN_STATE_CFG = {
  NOT_STARTED: { label: 'Não iniciado', cls: 'bg-slate-500 text-white' },
  IN_PREPARATION: { label: 'Em preparação', cls: 'bg-info text-white' },
  SUBMITTED: { label: 'Submetido', cls: 'bg-warning text-white' },
  APPROVED: { label: 'Aprovado', cls: 'bg-success text-white' },
};

function DepartmentBadge({ name }: { name: string | undefined }) {
  if (!name) return <span className="text-on-brand-faint">—</span>;
  const Icon = DEPT_STYLES[name]?.icon ?? DEPT_FALLBACK_ICON;
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
      style={{ backgroundColor: deptColor(name), color: '#FFFFFF' }}
    >
      <Icon size={13} strokeWidth={2} />
      {name}
    </span>
  );
}

/* ── Pílula numérica ───────────────────────────────────────── */
function NumberPill({
  value,
  tone,
}: {
  value: number | string;
  tone: 'blue' | 'grey';
}) {
  const cls = tone === 'blue' ? 'text-brand-ink' : 'text-slate-500';
  return (
    <span
      className={`inline-flex min-w-[36px] items-center justify-center text-xs font-medium ${cls}`}
    >
      {value}
    </span>
  );
}

interface VacationsTabProps {
  /** Opcional: chamado ao clicar numa linha (ou na seta). */
  onSelectUser?: (userId: number) => void;
}

export function VacationsTab({ onSelectUser }: VacationsTabProps = {}) {
  const thisYear = new Date().getFullYear();
  const [filters, setFilters] = useState<VacationFilters>({
    year: thisYear,
    unitId: '',
    departmentId: '',
    search: '',
    planState: '',
    page: 1,
  });
  const [showModal, setShowModal] = useState(false);
  const debouncedSearch = useDebounce(filters.search, 300);
  // Por omissão a lista fica vazia: só carrega quando há um filtro activo
  // (o ano sozinho não conta).
  const hasFilter = Boolean(
    debouncedSearch.trim() ||
    filters.unitId ||
    filters.departmentId ||
    filters.planState,
  );
  const {
    data: fetched,
    loading,
    refetch,
  } = useVacations({ ...filters, search: debouncedSearch }, hasFilter);
  const data = hasFilter ? fetched : null;
  const units = useUnitOptions();
  const departments = useDepartmentOptions();
  const notify = useToast();

  // O backend não tem exportação de férias: busca todas as páginas dos filtros
  // activos (máx. 100 por página) e gera o ficheiro no browser.
  const exportPlan = useApiMutation(
    async (format: ExportFormat) => {
      const rows: VacationsResponse['data'] = [];
      let page = 1;
      let totalPages = 1;
      do {
        const r = await apiClient.get<VacationsResponse>('/leave/vacations', {
          params: {
            year: filters.year,
            unitId: filters.unitId || undefined,
            departmentId: filters.departmentId || undefined,
            planState: filters.planState || undefined,
            search: debouncedSearch.trim() || undefined,
            page,
            limit: 100,
          },
        });
        rows.push(...r.data);
        totalPages = r.meta.totalPages;
        page++;
      } while (page <= totalPages && page <= 200);
      await exportTable(format, {
        title: `Plano anual de férias ${filters.year}`,
        filename: `ferias-${filters.year}`,
        headers: [
          'Colaborador',
          'N.º interno',
          'Departamento',
          'Unidade',
          'Ano',
          'Atribuídos',
          'Transitados',
          'Reservados',
          'Gozados',
          'Disponível',
          'Próximo período',
          'Estado do plano',
        ],
        rows: rows.map((r) => [
          r.fullName,
          r.employeeNumber,
          r.department?.name,
          r.unit?.name,
          r.referenceYear,
          r.assignedDays,
          r.carriedOverDays,
          r.reservedDays,
          r.takenDays,
          r.availableDays,
          r.nextPeriod
            ? `${formatDate(r.nextPeriod.startDate)} → ${formatDate(r.nextPeriod.endDate)}`
            : '',
          PLAN_STATE_CFG[r.planState]?.label ?? r.planState,
        ]),
      });
    },
    { onError: (e) => notify({ title: e.message, intent: 'danger' }) },
  );

  const set = (patch: Partial<VacationFilters>) =>
    setFilters((f) => ({ ...f, page: 1, ...patch }));
  const pick = (v: string) => (v === ALL ? '' : v);
  const withAll = (
    items: { value: string; label: string }[],
    label: string,
  ) => [{ value: ALL, label }, ...items];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">
            Plano anual de férias
          </h2>
          <p className="text-xs text-ink-faint">
            Dias reservados = aprovados ainda não gozados. O saldo é debitado
            uma única vez, na aprovação.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <ExportMenu
            formats={['csv', 'pdf']}
            loading={exportPlan.isPending}
            disabled={!hasFilter}
            onExport={(f) => exportPlan.mutate(f)}
          />
          <Button onClick={() => setShowModal(true)}>
            <Plus size={15} strokeWidth={1.75} /> Novo pedido de férias
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden p-4">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <Input
            variant="underline"
            placeholder="Procurar nome ou n.º interno"
            value={filters.search}
            onChange={(e) => set({ search: e.target.value })}
            className="w-full col-span-2 md:col-span-1"
          />
          <Select
            className="w-full"
            value={String(filters.year)}
            onValueChange={(v) => set({ year: Number(v) })}
            items={[thisYear - 1, thisYear, thisYear + 1].map((y) => ({
              value: String(y),
              label: `Ano ${y}`,
            }))}
          />
          <Select
            variant="underline"
            icon={Landmark}
            className="w-full"
            value={filters.unitId || ALL}
            onValueChange={(v) => set({ unitId: pick(v) })}
            items={withAll(units.options, 'Todas as unidades')}
          />
          <Select
            variant="underline"
            icon={Building2}
            className="w-full"
            value={filters.departmentId || ALL}
            onValueChange={(v) => set({ departmentId: pick(v) })}
            items={withAll(departments.options, 'Todos os departamentos')}
          />
          <Select
            variant="underline"
            icon={MapPin}
            className="w-full"
            value={filters.planState || ALL}
            onValueChange={(v) => set({ planState: pick(v) })}
            items={withAll(
              Object.entries(PLAN_STATE_CFG).map(([value, c]) => ({
                value,
                label: c.label,
              })),
              'Todos os estados',
            )}
          />
        </div>
      </Card>

      {!hasFilter ? (
        <EmptyState
          title="Use os filtros para ver colaboradores"
          description="Pesquise por nome ou escolha uma unidade, departamento ou estado para listar o plano de férias."
        />
      ) : loading && !data ? (
        <Skeleton
          rows={6}
          wrapperClassName="space-y-2"
          itemClassName="h-16 bg-surface-sunken rounded-panel"
        />
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          title="Sem colaboradores para os filtros seleccionados"
          description="Ajuste os filtros ou verifique se existem colaboradores no seu âmbito."
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-panel border border-slate-200/70 bg-surface shadow-sm">
            <div>
              <div className="w-full">
                <Table>
                  <TableHead className="bg-brand-dark">
                    <TableRow className="hover:bg-transparent">
                      {HEADERS.map((h) => (
                        <TableHeaderCell
                          key={h.label}
                          className={`${HEADER_CELL} ${
                            h.center ? 'text-center' : 'text-left'
                          }`}
                        >
                          {h.label}
                        </TableHeaderCell>
                      ))}
                      <TableHeaderCell className="w-10 px-2 py-3">
                        <span className="sr-only">Abrir</span>
                      </TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.data.map((r) => (
                      <TableRow
                        key={r.userId}
                        onClick={
                          onSelectUser
                            ? () => onSelectUser(r.userId)
                            : undefined
                        }
                        className={`border-t border-slate-100 transition-colors hover:bg-slate-50/70 ${
                          onSelectUser ? 'cursor-pointer' : ''
                        }`}
                      >
                        <TableCell className={BODY_CELL}>
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              name={r.fullName}
                              url={r.avatarUrl ?? undefined}
                              size="md"
                            />
                            <div className="min-w-0">
                              <p className="font-semibold text-brand-ink">
                                {r.fullName}
                              </p>
                              <p className="text-xs text-ink-faint">
                                {r.employeeNumber ?? '—'}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className={BODY_CELL}>
                          <DepartmentBadge name={r.department?.name} />
                        </TableCell>
                        <TableCell className={`${BODY_CELL} text-center`}>
                          {r.unit?.name ?? (
                            <span className="text-on-brand-faint">—</span>
                          )}
                        </TableCell>
                        <TableCell
                          className={`${BODY_CELL} text-center font-medium`}
                        >
                          {r.referenceYear}
                        </TableCell>
                        <TableCell className={`${BODY_CELL} text-center`}>
                          <NumberPill value={r.assignedDays} tone="blue" />
                        </TableCell>
                        <TableCell className={`${BODY_CELL} text-center`}>
                          <NumberPill value={r.carriedOverDays} tone="grey" />
                        </TableCell>
                        <TableCell className={`${BODY_CELL} text-center`}>
                          <NumberPill value={r.reservedDays} tone="grey" />
                        </TableCell>
                        <TableCell className={`${BODY_CELL} text-center`}>
                          <NumberPill value={r.takenDays} tone="grey" />
                        </TableCell>
                        <TableCell className={`${BODY_CELL} text-center`}>
                          <NumberPill value={r.availableDays} tone="blue" />
                        </TableCell>
                        <TableCell className={`${BODY_CELL} text-center`}>
                          {r.nextPeriod ? (
                            `${formatDate(r.nextPeriod.startDate)} → ${formatDate(r.nextPeriod.endDate)}`
                          ) : (
                            <span className="text-on-brand-faint">—</span>
                          )}
                        </TableCell>
                        <TableCell className={`${BODY_CELL} text-center`}>
                          <div className="flex justify-center">
                            <StatusBadge
                              value={r.planState}
                              map={PLAN_STATE_SOLID}
                              variant="dot"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="px-2 py-2.5">
                          <span
                            aria-hidden
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft text-brand-ink"
                          >
                            <ChevronRight size={18} strokeWidth={2} />
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
          <p className="text-xs text-ink-faint">
            {data.meta.total} colaborador(es). Os saldos mostram a posição
            actual; reservados, gozados e plano respeitam o ano seleccionado.
          </p>
          <Pagination
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={(page) => setFilters((f) => ({ ...f, page }))}
          />
        </>
      )}

      {showModal && (
        <NewVacationModal
          onClose={() => setShowModal(false)}
          onSuccess={() => refetch()}
        />
      )}
    </div>
  );
}
