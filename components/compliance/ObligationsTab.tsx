// components/compliance/ObligationsTab.tsx
// Aba 17.1 — Gestão de conformidade: KPIs, filtros, lista paginada e calendário de prazos.

'use client';

import { useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Hourglass,
} from 'lucide-react';
import { useObligations, useObligationStats } from '@/hooks/useCompliance';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate } from '@/lib/format';
import { fetchAllPages, useComplianceExport } from './useComplianceExport';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SearchInput } from '@/components/ui/SearchInput';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { ObligationCalendar } from './ObligationCalendar';
import { ObligationDetailModal } from './ObligationDetailModal';
import { ObligationFormModal } from './ObligationFormModal';
import {
  FREQUENCY_LABEL,
  OBLIGATION_CATEGORY,
  OBLIGATION_STATUS,
} from './constants';
import type { ExportFormat } from '@/lib/tableExport';
import { StatusPill } from './shared';
import type { Obligation, ObligationStatus } from './types';

const PAGE_SIZE = 10;

const FILTERS: { value: ObligationStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'OVERDUE', label: 'Atrasadas' },
  { value: 'PENDING', label: 'Pendentes' },
  { value: 'IN_PROGRESS', label: 'Em curso' },
  { value: 'FULFILLED', label: 'Cumpridas' },
];

const VIEWS = [
  { value: 'list', label: 'Lista' },
  { value: 'calendar', label: 'Calendário' },
] as const;

export interface ObligationsTabProps {
  canManage: boolean;
}

export function ObligationsTab({ canManage }: ObligationsTabProps) {
  const [view, setView] = useState<'list' | 'calendar'>('list');
  const [filter, setFilter] = useState<ObligationStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<{ edit?: Obligation } | null>(null);
  const q = useDebounce(search);

  const { exporting, run: runExport } = useComplianceExport('obligations');
  const exportList = (format: ExportFormat) =>
    runExport(format, async () => {
      const rows = await fetchAllPages<Obligation>('/compliance/obligations', {
        status: filter === 'ALL' ? undefined : filter,
        q: q.trim() || undefined,
      });
      return {
        title: 'Obrigações de conformidade',
        headers: [
          'Obrigação',
          'Categoria',
          'Periodicidade',
          'Prazo',
          'Responsável',
          'Fonte legal',
          'Estado',
        ],
        rows: rows.map((o) => [
          o.title,
          OBLIGATION_CATEGORY[o.category],
          FREQUENCY_LABEL[o.frequency],
          o.dueDate ? formatDate(o.dueDate) : '',
          o.ownerName ?? '',
          o.legalSource ?? '',
          OBLIGATION_STATUS[o.status].label,
        ]),
      };
    });

  const stats = useObligationStats();
  const list = useObligations({
    page,
    limit: PAGE_SIZE,
    status: filter === 'ALL' ? undefined : filter,
    q: q.trim() || undefined,
  });

  return (
    <div className="space-y-5">
      <QueryBoundary
        query={stats}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(s) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              icon={ClipboardCheck}
              label="Obrigações registadas"
              value={s.total}
            />
            <KpiCard
              icon={Hourglass}
              label="Por cumprir"
              value={s.pending + s.inProgress}
              intent="warning"
            />
            <KpiCard
              icon={CalendarClock}
              label="Em atraso"
              value={s.overdue}
              intent={s.overdue > 0 ? 'danger' : 'success'}
            />
            <KpiCard
              icon={CheckCircle2}
              label="Cumpridas"
              value={s.fulfilled}
              intent="success"
            />
          </div>
        )}
      </QueryBoundary>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PeriodPills
          label="Vista"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
        <div className="flex items-center gap-3">
          <ExportMenu loading={exporting} onExport={exportList} />
          {canManage && (
            <Button size="sm" onClick={() => setForm({})}>
              + Nova obrigação
            </Button>
          )}
        </div>
      </div>

      {view === 'calendar' ? (
        <ObligationCalendar onOpen={setDetailId} />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <PeriodPills
              label="Estado da obrigação"
              options={FILTERS}
              value={filter}
              onChange={(v) => {
                setFilter(v);
                setPage(1);
              }}
            />
            <SearchInput
              aria-label="Pesquisar obrigações"
              placeholder="Pesquisar por título"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <QueryBoundary
            query={list}
            errorTitle="Não foi possível carregar as obrigações"
          >
            {({ data, meta }) =>
              data.length === 0 ? (
                <EmptyState
                  icon={ClipboardCheck}
                  title="Sem obrigações"
                  description={
                    filter === 'ALL' && !q.trim()
                      ? 'Ainda não há obrigações registadas. Pode criá-las a partir da Legislação laboral.'
                      : 'Nenhuma obrigação corresponde aos filtros.'
                  }
                  action={
                    canManage
                      ? { label: 'Nova obrigação', onClick: () => setForm({}) }
                      : undefined
                  }
                />
              ) : (
                <>
                  <Table aria-label="Obrigações de conformidade">
                    <TableHead>
                      <tr>
                        <TableHeaderCell>Obrigação</TableHeaderCell>
                        <TableHeaderCell>Categoria</TableHeaderCell>
                        <TableHeaderCell>Prazo</TableHeaderCell>
                        <TableHeaderCell>Responsável</TableHeaderCell>
                        <TableHeaderCell>Evidências</TableHeaderCell>
                        <TableHeaderCell>Estado</TableHeaderCell>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {data.map((o) => (
                        <TableRow
                          key={o.id}
                          className="cursor-pointer"
                          tabIndex={0}
                          onClick={() => setDetailId(o.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') setDetailId(o.id);
                          }}
                        >
                          <TableCell className="font-semibold">
                            {o.title}
                          </TableCell>
                          <TableCell>
                            {OBLIGATION_CATEGORY[o.category]}
                          </TableCell>
                          <TableCell>
                            {o.dueDate ? formatDate(o.dueDate) : '—'}
                          </TableCell>
                          <TableCell>{o.ownerName ?? '—'}</TableCell>
                          <TableCell>{o._count?.evidences ?? 0}</TableCell>
                          <TableCell>
                            <StatusPill
                              map={OBLIGATION_STATUS}
                              value={o.status}
                            />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <Pagination
                    page={meta.page}
                    totalPages={meta.totalPages}
                    onPageChange={setPage}
                  />
                </>
              )
            }
          </QueryBoundary>
        </>
      )}

      {detailId && (
        <ObligationDetailModal
          id={detailId}
          canManage={canManage}
          onClose={() => setDetailId(null)}
          onEdit={(o) => {
            setDetailId(null);
            setForm({ edit: o });
          }}
        />
      )}
      {form && (
        <ObligationFormModal
          obligation={form.edit}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
