// components/compliance/PoliciesTab.tsx
// Aba 17.2 — Gestão de políticas: lista com cobertura de aceites, filtros e modais.

'use client';

import { useState } from 'react';
import { BookOpenCheck } from 'lucide-react';
import { usePolicies } from '@/hooks/useCompliance';
import { useDebounce } from '@/hooks/useDebounce';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import { ProgressBar } from '@/components/ui/ProgressBar';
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
import { PolicyDetailModal } from './PolicyDetailModal';
import { PolicyFormModal } from './PolicyFormModal';
import { POLICY_CATEGORY, POLICY_STATUS } from './constants';
import { StatusPill } from './shared';
import type { PolicyFormSource, PolicyStatus } from './types';

const PAGE_SIZE = 10;

const FILTERS: { value: PolicyStatus | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'PUBLISHED', label: 'Publicadas' },
  { value: 'IN_REVIEW', label: 'Em revisão' },
  { value: 'DRAFT', label: 'Rascunhos' },
  { value: 'ARCHIVED', label: 'Arquivadas' },
];

export interface PoliciesTabProps {
  canManage: boolean;
}

export function PoliciesTab({ canManage }: PoliciesTabProps) {
  const [filter, setFilter] = useState<PolicyStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [form, setForm] = useState<{ edit?: PolicyFormSource } | null>(null);
  const q = useDebounce(search);

  const list = usePolicies({
    page,
    limit: PAGE_SIZE,
    status: filter === 'ALL' ? undefined : filter,
    q: q.trim() || undefined,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PeriodPills
          label="Estado da política"
          options={FILTERS}
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
        />
        <div className="flex items-center gap-3">
          <SearchInput
            aria-label="Pesquisar políticas"
            placeholder="Pesquisar por título"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          {canManage && (
            <Button size="sm" onClick={() => setForm({})}>
              + Nova política
            </Button>
          )}
        </div>
      </div>

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar as políticas"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={BookOpenCheck}
              title="Sem políticas"
              description={
                filter === 'ALL' && !q.trim()
                  ? 'Ainda não há políticas registadas.'
                  : 'Nenhuma política corresponde aos filtros.'
              }
              action={
                canManage
                  ? { label: 'Nova política', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <>
              <Table aria-label="Políticas">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Política</TableHeaderCell>
                    <TableHeaderCell>Categoria</TableHeaderCell>
                    <TableHeaderCell>Versão em vigor</TableHeaderCell>
                    <TableHeaderCell>Aceites</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((p) => (
                    <TableRow
                      key={p.id}
                      className="cursor-pointer"
                      tabIndex={0}
                      onClick={() => setDetailId(p.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setDetailId(p.id);
                      }}
                    >
                      <TableCell className="font-semibold">{p.title}</TableCell>
                      <TableCell>{POLICY_CATEGORY[p.category]}</TableCell>
                      <TableCell>
                        {p.publishedVersion ? `v${p.publishedVersion}` : '—'}
                      </TableCell>
                      <TableCell className="min-w-40">
                        {p.coverage && p.requiresAcceptance ? (
                          <div className="space-y-1">
                            <ProgressBar
                              value={
                                p.coverage.audience
                                  ? Math.round(
                                      (p.coverage.accepted /
                                        p.coverage.audience) *
                                        100,
                                    )
                                  : 0
                              }
                            />
                            <span className="font-body text-xs text-ink-muted">
                              {p.coverage.accepted}/{p.coverage.audience}
                            </span>
                          </div>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell>
                        <StatusPill map={POLICY_STATUS} value={p.status} />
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

      {detailId && (
        <PolicyDetailModal
          id={detailId}
          canManage={canManage}
          onClose={() => setDetailId(null)}
          onEdit={(p) => {
            setDetailId(null);
            setForm({ edit: p });
          }}
        />
      )}
      {form && (
        <PolicyFormModal policy={form.edit} onClose={() => setForm(null)} />
      )}
    </div>
  );
}
