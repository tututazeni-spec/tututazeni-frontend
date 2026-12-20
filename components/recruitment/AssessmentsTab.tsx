// components/recruitment/AssessmentsTab.tsx
// Aba 2.8 — Testes de recrutamento: biblioteca (criar, ativar, arquivar, duplicar, nova
// versão). O envio aos candidatos e a correção fazem-se no detalhe da candidatura.

'use client';

import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useAssessmentAction, useAssessments } from '@/hooks/useRecruitment';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/providers/ToastProvider';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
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
import { AssessmentFormModal } from './AssessmentFormModal';
import { ASSESSMENT_STATUS, ASSESSMENT_TYPE_LABEL } from './constants';

const PAGE_SIZE = 10;

export interface AssessmentsTabProps {
  canManage: boolean;
}

export function AssessmentsTab({ canManage }: AssessmentsTabProps) {
  const notify = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState<{ id?: string } | null>(null);
  const q = useDebounce(search);
  const list = useAssessments({
    page,
    limit: PAGE_SIZE,
    q: q.trim() || undefined,
  });
  const act = useAssessmentAction();

  const run = (
    id: string,
    action: 'activate' | 'archive' | 'new-version' | 'duplicate',
    ok: string,
  ) =>
    act.mutate(
      { id, action },
      {
        onSuccess: () => notify({ title: ok, intent: 'success' }),
        onError: (e) =>
          notify({
            title: e.message || 'Não foi possível concluir a ação',
            intent: 'danger',
          }),
      },
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SearchInput
          variant="underline"
          aria-label="Pesquisar testes"
          placeholder="Pesquisar por título"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        {canManage && (
          <Button size="sm" onClick={() => setForm({})}>
            + Novo teste
          </Button>
        )}
      </div>

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os testes"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title="Sem testes"
              description="Crie testes técnicos, comportamentais ou de aptidão para enviar aos candidatos."
              action={
                canManage
                  ? { label: 'Novo teste', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <>
              <Table aria-label="Biblioteca de testes">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Título</TableHeaderCell>
                    <TableHeaderCell>Tipo</TableHeaderCell>
                    <TableHeaderCell>Versão</TableHeaderCell>
                    <TableHeaderCell>Tempo / nota mínima</TableHeaderCell>
                    <TableHeaderCell>Convites</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                    {canManage && <TableHeaderCell>Ações</TableHeaderCell>}
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((a) => {
                    const st = resolveBadge(ASSESSMENT_STATUS, a.status);
                    return (
                      <TableRow key={a.id}>
                        <TableCell className="font-semibold">
                          {a.title}
                        </TableCell>
                        <TableCell>{ASSESSMENT_TYPE_LABEL[a.type]}</TableCell>
                        <TableCell>v{a.version}</TableCell>
                        <TableCell>
                          {a.timeLimitMinutes
                            ? `${a.timeLimitMinutes} min`
                            : '—'}{' '}
                          / {a.passScore != null ? a.passScore : '—'}
                        </TableCell>
                        <TableCell>{a._count.invites}</TableCell>
                        <TableCell>
                          <span
                            className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </TableCell>
                        {canManage && (
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {a.status === 'DRAFT' && (
                                <>
                                  <Button
                                    size="xs"
                                    intent="secondary"
                                    onClick={() => setForm({ id: a.id })}
                                  >
                                    Editar
                                  </Button>
                                  <Button
                                    size="xs"
                                    onClick={() =>
                                      run(a.id, 'activate', 'Teste ativado')
                                    }
                                  >
                                    Ativar
                                  </Button>
                                </>
                              )}
                              {a.status === 'ACTIVE' && (
                                <Button
                                  size="xs"
                                  intent="secondary"
                                  onClick={() =>
                                    run(
                                      a.id,
                                      'new-version',
                                      'Nova versão criada em rascunho',
                                    )
                                  }
                                >
                                  Nova versão
                                </Button>
                              )}
                              <Button
                                size="xs"
                                intent="ghost"
                                onClick={() =>
                                  run(a.id, 'duplicate', 'Teste duplicado')
                                }
                              >
                                Duplicar
                              </Button>
                              {a.status !== 'ARCHIVED' && (
                                <Button
                                  size="xs"
                                  intent="ghostDanger"
                                  onClick={() =>
                                    run(a.id, 'archive', 'Teste arquivado')
                                  }
                                >
                                  Arquivar
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        )}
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

      {form && (
        <AssessmentFormModal id={form.id} onClose={() => setForm(null)} />
      )}
    </div>
  );
}
