// components/recruitment/OffersTab.tsx
// Aba 2.10 — Propostas de emprego: listagem por estado e criação.

'use client';

import { useState } from 'react';
import { FileSignature } from 'lucide-react';
import { useOffers } from '@/hooks/useRecruitment';
import { formatDate, formatMoney } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { OfferDetailModal } from './OfferDetailModal';
import { OfferFormModal } from './OfferFormModal';
import { OFFER_STATUS } from './constants';
import type { Offer, OfferStatus } from './types';

const PAGE_SIZE = 10;
const FILTERS: { value: OfferStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'IN_APPROVAL', label: 'Em aprovação' },
  { value: 'SENT', label: 'Enviadas' },
  { value: 'NEGOTIATING', label: 'Em negociação' },
  { value: 'ACCEPTED', label: 'Aceites' },
  { value: 'DECLINED', label: 'Recusadas' },
];

export interface OffersTabProps {
  canManage: boolean;
}

export function OffersTab({ canManage }: OffersTabProps) {
  const [filter, setFilter] = useState<OfferStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<{ edit?: Offer } | null>(null);
  const list = useOffers({
    page,
    limit: PAGE_SIZE,
    status: filter === 'ALL' ? undefined : filter,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PeriodPills
          label="Estado da proposta"
          options={FILTERS}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
        />
        {canManage && (
          <Button size="sm" onClick={() => setForm({})}>
            + Nova proposta
          </Button>
        )}
      </div>

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar as propostas"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={FileSignature}
              title="Sem propostas"
              description="As propostas de emprego criadas aparecem aqui."
              action={
                canManage
                  ? { label: 'Nova proposta', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <>
              <Table aria-label="Propostas de emprego">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Candidato</TableHeaderCell>
                    <TableHeaderCell>Cargo</TableHeaderCell>
                    <TableHeaderCell>Salário</TableHeaderCell>
                    <TableHeaderCell>Validade</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((o) => {
                    const st = resolveBadge(OFFER_STATUS, o.status);
                    return (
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
                          {o.application.candidate.fullName}
                        </TableCell>
                        <TableCell>{o.positionTitle}</TableCell>
                        <TableCell>
                          {formatMoney(Number(o.salary), o.currency)}
                        </TableCell>
                        <TableCell>
                          {o.validUntil ? formatDate(o.validUntil) : '—'}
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
        <OfferDetailModal
          id={detailId}
          onClose={() => setDetailId(null)}
          onEdit={(o) => {
            setDetailId(null);
            setForm({ edit: o });
          }}
        />
      )}
      {form && (
        <OfferFormModal offer={form.edit} onClose={() => setForm(null)} />
      )}
    </div>
  );
}
