// components/recruitment/CandidatesTab.tsx
// Aba 2.4 — Gestão de candidatos (ATS): pesquisa, filtros, listagem e perfil.

'use client';

import { useState } from 'react';
import { Users } from 'lucide-react';
import { useCandidates } from '@/hooks/useRecruitment';
import { useDebounce } from '@/hooks/useDebounce';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Pagination } from '@/components/ui/Pagination';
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
import { CandidateDetailModal } from './CandidateDetailModal';
import { CandidateFormModal } from './CandidateFormModal';
import { SOURCE_LABEL } from './constants';

const PAGE_SIZE = 10;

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
            placeholder="Competências (separadas por vírgula)"
            value={skills}
            onChange={(e) => {
              setSkills(e.target.value);
              setPage(1);
            }}
          />
          <NativeSelect
            variant="underline"
            aria-label="Filtrar por origem"
            density="sm"
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Todas as origens</option>
            {Object.entries(SOURCE_LABEL).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </NativeSelect>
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
              icon={Users}
              title="Sem candidatos"
              description={
                filtered
                  ? 'Nenhum candidato corresponde aos filtros.'
                  : 'Os candidatos aparecem aqui quando se candidatam ou são registados pelo RH.'
              }
              action={
                canCreate
                  ? {
                      label: 'Novo candidato',
                      onClick: () => setCreating(true),
                    }
                  : undefined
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
                      className="cursor-pointer"
                      tabIndex={0}
                      onClick={() => setDetailId(c.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setDetailId(c.id);
                      }}
                    >
                      <TableCell>
                        <div className="font-semibold">{c.fullName}</div>
                        {c.headline && (
                          <div className="text-xs text-ink-muted">
                            {c.headline}
                          </div>
                        )}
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
                        <div className="flex max-w-xs flex-wrap gap-1">
                          {c.skills.slice(0, 4).map((s) => (
                            <span
                              key={s}
                              className="rounded-pill bg-info-subtle px-2 py-0.5 text-xs font-semibold text-info-ink"
                            >
                              {s}
                            </span>
                          ))}
                          {c.skills.length > 4 && (
                            <span className="text-xs text-ink-muted">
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
