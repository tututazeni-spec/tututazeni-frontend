// components/recruitment/CandidatesTab.tsx
// Aba 2.4 — Gestão de candidatos (ATS): pesquisa, filtros, listagem e perfil.

'use client';

import { useState } from 'react';
import { Filter, Users } from 'lucide-react';
import { useCandidates } from '@/hooks/useRecruitment';
import { useDebounce } from '@/hooks/useDebounce';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SearchInput } from '@/components/ui/SearchInput';
import { Select } from '@/components/ui/Select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { CandidateDetailModal } from './CandidateDetailModal';
import { CandidateFormModal } from './CandidateFormModal';
import { SOURCE_LABEL } from './constants';

const PAGE_SIZE = 10;

// O Radix Select não aceita valor vazio: 'ALL' representa "sem filtro".
const SOURCE_ITEMS = [
  { value: 'ALL', label: 'Todas as origens' },
  ...Object.entries(SOURCE_LABEL).map(([value, label]) => ({ value, label })),
];

export interface CandidatesTabProps {
  canCreate: boolean;
}

export function CandidatesTab({ canCreate }: CandidatesTabProps) {
  const [search, setSearch] = useState('');
  const [skills, setSkills] = useState('');
  const [source, setSource] = useState('');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const q = useDebounce(search);
  const sk = useDebounce(skills);

  const list = useCandidates({
    page,
    limit: PAGE_SIZE,
    q: q.trim() || undefined,
    skills: sk.trim() || undefined,
    source: source || undefined,
  });
  const filtered = Boolean(q.trim() || sk.trim() || source);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            variant="underline"
            aria-label="Pesquisar candidatos"
            className="w-80 max-w-full shrink-0"
            placeholder="Pesquisar por nome ou e-mail"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <SearchInput
            variant="underline"
            aria-label="Filtrar por competências"
            className="w-96 max-w-full shrink-0"
            placeholder="Competências (separadas por vírgula)"
            value={skills}
            onChange={(e) => {
              setSkills(e.target.value);
              setPage(1);
            }}
          />
          <Select
            variant="underline"
            icon={Filter}
            className="w-64 max-w-full shrink-0"
            items={SOURCE_ITEMS}
            value={source || 'ALL'}
            onValueChange={(v) => {
              setSource(v === 'ALL' ? '' : v);
              setPage(1);
            }}
          />
        </div>
        {canCreate && (
          <Button size="sm" onClick={() => setCreating(true)}>
            + Novo candidato
          </Button>
        )}
      </div>

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os candidatos"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              title="Sem candidatos"
              description={
                filtered
                  ? 'Nenhum candidato corresponde aos filtros.'
                  : 'Os candidatos aparecem aqui quando se candidatam ou são registados pelo RH.'
              }
            />
          ) : (
            <>
              <Table aria-label="Candidatos">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Nome</TableHeaderCell>
                    <TableHeaderCell>Contactos</TableHeaderCell>
                    <TableHeaderCell>Competências</TableHeaderCell>
                    <TableHeaderCell>Origem</TableHeaderCell>
                    <TableHeaderCell>Candidaturas</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((c) => (
                    <TableRow
                      key={c.id}
                      className="cursor-pointer hover:bg-transparent"
                      tabIndex={0}
                      onClick={() => setDetailId(c.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setDetailId(c.id);
                      }}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={c.fullName}
                            url={c.photoUrl ?? undefined}
                            className="shrink-0"
                          />
                          <div>
                            <div className="font-semibold">{c.fullName}</div>
                            {c.headline && (
                              <div className="text-xs text-ink-muted">
                                {c.headline}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>{c.email}</div>
                        {c.phone && (
                          <div className="text-xs text-ink-muted">
                            {c.phone}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="max-w-xs">
                          {c.skills.slice(0, 4).join(', ') || '—'}
                          {c.skills.length > 4 && (
                            <span className="text-xs text-ink-muted">
                              {' '}
                              +{c.skills.length - 4}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{SOURCE_LABEL[c.source]}</TableCell>
                      <TableCell>{c._count.applications}</TableCell>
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
        <CandidateDetailModal id={detailId} onClose={() => setDetailId(null)} />
      )}
      {creating && <CandidateFormModal onClose={() => setCreating(false)} />}
    </div>
  );
}
