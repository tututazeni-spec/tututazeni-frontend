// components/recruitment/RequisitionsTab.tsx
// Aba 2.1 — Requisição de vagas: KPIs, filtros em pílula, listagem paginada e modais.

'use client';

import { useState } from 'react';
import { CheckCircle2, ClipboardList, Hourglass, Timer } from 'lucide-react';
import { useRequisitions, useRequisitionStats } from '@/hooks/useRecruitment';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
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
import { RequisitionDetailModal } from './RequisitionDetailModal';
import { RequisitionFormModal } from './RequisitionFormModal';
import {
  APPROVAL_ROLE_LABEL,
  PRIORITY_CLS,
  PRIORITY_LABEL,
  REQUISITION_FILTERS,
  REQUISITION_STATUS,
} from './constants';
import type { Requisition, RequisitionStatus } from './types';

const PAGE_SIZE = 10;

export interface RequisitionsTabProps {
  canCreate: boolean;
  onCreateVacancy: (r: Requisition) => void;
}

export function RequisitionsTab({
  canCreate,
  onCreateVacancy,
}: RequisitionsTabProps) {
  const [filter, setFilter] = useState<RequisitionStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<{ edit?: Requisition } | null>(null);
  const q = useDebounce(search);

  const stats = useRequisitionStats();
  const list = useRequisitions({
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
              icon={ClipboardList}
              label="Requisições abertas"
              value={s.open}
            />
            <KpiCard
              icon={Hourglass}
              label="Pendentes de aprovação"
              value={s.pendingApproval}
              intent="warning"
            />
            <KpiCard
              icon={CheckCircle2}
              label="Aprovadas no mês"
              value={s.approvedThisMonth}
              intent="success"
            />
            <KpiCard
              icon={Timer}
              label="Tempo médio de aprovação"
              value={
                s.avgApprovalDays === null ? '—' : `${s.avgApprovalDays} d`
              }
            />
          </div>
        )}
      </QueryBoundary>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PeriodPills
          label="Estado da requisição"
          options={REQUISITION_FILTERS}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
        />
        <div className="flex items-center gap-3">
          <SearchInput
            variant="underline"
            aria-label="Pesquisar requisições"
            className="w-80 max-w-full shrink-0"
            placeholder="Pesquisar por código ou título"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {canCreate && (
            <Button size="sm" onClick={() => setForm({})}>
              + Nova requisição
            </Button>
          )}
        </div>
      </div>

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar as requisições"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              title="Sem requisições"
              description={
                filter === 'ALL' && !q.trim()
                  ? 'Ainda não há pedidos de contratação.'
                  : 'Nenhuma requisição corresponde aos filtros.'
              }
            />
          ) : (
            <>
              <Table aria-label="Requisições de vagas">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Código</TableHeaderCell>
                    <TableHeaderCell>Título</TableHeaderCell>
                    <TableHeaderCell>Vagas</TableHeaderCell>
                    <TableHeaderCell>Prioridade</TableHeaderCell>
                    <TableHeaderCell>Data limite</TableHeaderCell>
                    <TableHeaderCell>Fase da aprovação</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((r) => {
                    const st = resolveBadge(REQUISITION_STATUS, r.status);
                    const current = r.approvals.find(
                      (a) => a.step === r.currentStep && a.status === 'PENDING',
                    );
                    return (
                      <TableRow
                        key={r.id}
                        className="cursor-pointer hover:bg-transparent"
                        tabIndex={0}
                        onClick={() => setDetailId(r.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setDetailId(r.id);
                        }}
                      >
                        <TableCell className="font-semibold">
                          {r.code}
                        </TableCell>
                        <TableCell>{r.title}</TableCell>
                        <TableCell>{r.headcount}</TableCell>
                        <TableCell>
                          <span
                            className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${PRIORITY_CLS[r.priority]}`}
                          >
                            {PRIORITY_LABEL[r.priority]}
                          </span>
                        </TableCell>
                        <TableCell>
                          {r.deadline ? formatDate(r.deadline) : '—'}
                        </TableCell>
                        <TableCell>
                          {current ? (
                            <span className="rounded-pill bg-info px-2.5 py-0.5 text-xs font-semibold text-white">
                              {APPROVAL_ROLE_LABEL[current.role]}
                            </span>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                        <TableCell>
                          <span
                            className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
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

      {detailId && (
        <RequisitionDetailModal
          id={detailId}
          onClose={() => setDetailId(null)}
          onEdit={(r) => {
            setDetailId(null);
            setForm({ edit: r });
          }}
          onCreateVacancy={(r) => {
            setDetailId(null);
            onCreateVacancy(r);
          }}
        />
      )}
      {form && (
        <RequisitionFormModal
          requisition={form.edit}
          onClose={() => setForm(null)}
        />
      )}
    </div>
  );
}
