// components/recruitment/VacanciesTab.tsx
// Aba 2.2 — Gestão de vagas: KPIs, filtros em pílula, listagem paginada e modais.
// «Nova vaga» direta só para ADMIN/RH; os restantes criam a partir de uma requisição
// aprovada (botão «Criar vaga» da aba de requisições → `fromRequisition`).

'use client';

import { useState } from 'react';
import { Briefcase, CalendarClock, Clock, Users } from 'lucide-react';
import { useVacancies, useVacancyStats } from '@/hooks/useRecruitment';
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
import { VacancyDetailModal } from './VacancyDetailModal';
import { VacancyFormModal } from './VacancyFormModal';
import { VACANCY_FILTERS, VACANCY_STATUS, VISIBILITY_LABEL } from './constants';
import type { Requisition, Vacancy, VacancyStatus } from './types';

const PAGE_SIZE = 10;

export interface VacanciesTabProps {
  /** ADMIN/RH: pode criar uma vaga sem requisição. */
  canCreateDirect: boolean;
  /** Requisição aprovada de onde nasce a nova vaga (vinda da outra aba). */
  fromRequisition: Requisition | null;
  onFromRequisitionHandled: () => void;
}

export function VacanciesTab({
  canCreateDirect,
  fromRequisition,
  onFromRequisitionHandled,
}: VacanciesTabProps) {
  const [filter, setFilter] = useState<VacancyStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<{ edit?: Vacancy } | null>(null);
  const q = useDebounce(search);

  const stats = useVacancyStats();
  const list = useVacancies({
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
            <KpiCard icon={Briefcase} label="Vagas abertas" value={s.open} />
            <KpiCard
              icon={Users}
              label="Candidaturas totais"
              value={s.totalApplications}
              intent="success"
            />
            <KpiCard
              icon={Clock}
              label="Dias médios em aberto"
              value={s.avgDaysOpen === null ? '—' : s.avgDaysOpen}
            />
            <KpiCard
              icon={CalendarClock}
              label="A expirar em 7 dias"
              value={s.expiring}
              intent="warning"
            />
          </div>
        )}
      </QueryBoundary>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PeriodPills
          label="Estado da vaga"
          options={VACANCY_FILTERS}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
        />
        <div className="flex items-center gap-3">
          <SearchInput
            variant="underline"
            aria-label="Pesquisar vagas"
            placeholder="Pesquisar por código ou título"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {canCreateDirect && (
            <Button size="sm" onClick={() => setForm({})}>
              + Nova vaga
            </Button>
          )}
        </div>
      </div>

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar as vagas"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="Sem vagas"
              description={
                filter === 'ALL' && !q.trim()
                  ? 'Crie uma vaga a partir de uma requisição aprovada.'
                  : 'Nenhuma vaga corresponde aos filtros.'
              }
              action={
                canCreateDirect
                  ? { label: 'Nova vaga', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <>
              <Table aria-label="Vagas">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Código</TableHeaderCell>
                    <TableHeaderCell>Título</TableHeaderCell>
                    <TableHeaderCell>Visibilidade</TableHeaderCell>
                    <TableHeaderCell>Candidaturas</TableHeaderCell>
                    <TableHeaderCell>Dias em aberto</TableHeaderCell>
                    <TableHeaderCell>Encerramento</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((v) => {
                    const st = resolveBadge(VACANCY_STATUS, v.status);
                    return (
                      <TableRow
                        key={v.id}
                        className="cursor-pointer"
                        tabIndex={0}
                        onClick={() => setDetailId(v.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setDetailId(v.id);
                        }}
                      >
                        <TableCell className="font-semibold">
                          {v.code}
                        </TableCell>
                        <TableCell>{v.title}</TableCell>
                        <TableCell>{VISIBILITY_LABEL[v.visibility]}</TableCell>
                        <TableCell>{v._count.applications}</TableCell>
                        <TableCell>{v.daysOpen}</TableCell>
                        <TableCell>
                          {v.closingDate ? formatDate(v.closingDate) : '—'}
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
        <VacancyDetailModal
          id={detailId}
          onClose={() => setDetailId(null)}
          onEdit={(v) => {
            setDetailId(null);
            setForm({ edit: v });
          }}
        />
      )}
      {form && (
        <VacancyFormModal vacancy={form.edit} onClose={() => setForm(null)} />
      )}
      {fromRequisition && (
        <VacancyFormModal
          fromRequisition={fromRequisition}
          onClose={onFromRequisitionHandled}
        />
      )}
    </div>
  );
}
