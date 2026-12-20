// components/recruitment/ApplicationsTab.tsx
// Aba 2.5 — Gestão de candidaturas: KPIs, quadro Kanban por vaga (arrastar e largar com a
// API nativa do browser) e vista em lista. Só ADMIN/RH movem candidaturas (o backend recusa
// os restantes); para os outros perfis os cartões não são arrastáveis.

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  KanbanSquare,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react';
import {
  useApplicationBoard,
  useApplicationStats,
  useApplications,
  useMoveApplication,
  useVacancies,
} from '@/hooks/useRecruitment';
import { useDebounce } from '@/hooks/useDebounce';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { cn } from '@/lib/cn';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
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
import { ApplicationDetailModal } from './ApplicationDetailModal';
import { VacancyAiPanel } from './VacancyAiPanel';
import {
  APPLICATION_FILTERS,
  APPLICATION_STATUS,
  RECRUITMENT_ADMIN_ROLES,
} from './constants';
import type { ApplicationBoard, ApplicationStatus } from './types';

const PAGE_SIZE = 10;
type View = 'board' | 'list';
const VIEWS: { value: View; label: string }[] = [
  { value: 'board', label: 'Kanban' },
  { value: 'list', label: 'Lista' },
];

function Board({
  board,
  canMove,
  onOpen,
}: {
  board: ApplicationBoard;
  canMove: boolean;
  onOpen: (id: string) => void;
}) {
  const notify = useToast();
  const move = useMoveApplication();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);

  const drop = (stageId: string) => {
    const id = dragId;
    setDragId(null);
    setOverStage(null);
    if (!id) return;
    const from = board.stages.find((s) =>
      s.applications.some((a) => a.id === id),
    );
    if (!from || from.id === stageId) return;
    move.mutate(
      { id, stageId },
      {
        onError: (e) =>
          notify({
            title: e.message || 'Não foi possível mover a candidatura',
            intent: 'danger',
          }),
      },
    );
  };

  return (
    <div
      className="flex gap-4 overflow-x-auto pb-3"
      role="list"
      aria-label="Etapas do processo"
    >
      {board.stages.map((s) => (
        <section
          key={s.id}
          role="listitem"
          aria-label={s.name}
          onDragOver={(e) => {
            if (!canMove || !dragId) return;
            e.preventDefault();
            setOverStage(s.id);
          }}
          onDragLeave={() => setOverStage((cur) => (cur === s.id ? null : cur))}
          onDrop={(e) => {
            e.preventDefault();
            if (canMove) drop(s.id);
          }}
          className={cn(
            'w-64 shrink-0 rounded-card border border-border bg-surface-sunken p-2 transition-colors',
            overStage === s.id && 'border-brand bg-brand-soft',
          )}
        >
          <header className="flex items-center justify-between px-1 pb-2">
            <h3 className="font-body text-sm font-bold text-ink">{s.name}</h3>
            <span className="rounded-pill bg-surface px-2 py-0.5 text-xs font-semibold text-ink-muted">
              {s.applications.length}
            </span>
          </header>
          <ul className="space-y-2">
            {s.applications.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  draggable={canMove}
                  onDragStart={() => setDragId(a.id)}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverStage(null);
                  }}
                  onClick={() => onOpen(a.id)}
                  className={cn(
                    'w-full rounded-card border border-border bg-surface p-3 text-left shadow-sm transition-shadow hover:shadow-md',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    canMove && 'cursor-grab active:cursor-grabbing',
                    dragId === a.id && 'opacity-50',
                  )}
                >
                  <div className="font-body text-sm font-semibold text-ink">
                    {a.candidate.fullName}
                  </div>
                  {a.candidate.headline && (
                    <div className="truncate text-xs text-ink-muted">
                      {a.candidate.headline}
                    </div>
                  )}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {a.score !== null && (
                      <span className="rounded-pill bg-info-subtle px-2 py-0.5 text-xs font-semibold text-info-ink">
                        {Math.round(Number(a.score))} pts
                      </span>
                    )}
                    {a.stalled && (
                      <span
                        title="Parada além do SLA"
                        className="inline-flex items-center gap-1 rounded-pill bg-warning-subtle px-2 py-0.5 text-xs font-semibold text-warning-ink"
                      >
                        <AlertTriangle size={11} aria-hidden /> SLA
                      </span>
                    )}
                    {a.knockoutPassed === false && (
                      <span className="rounded-pill bg-danger-subtle px-2 py-0.5 text-xs font-semibold text-danger-ink">
                        Eliminatória
                      </span>
                    )}
                  </div>
                </button>
              </li>
            ))}
            {s.applications.length === 0 && (
              <li className="px-1 py-3 text-center font-body text-xs text-ink-muted">
                Sem candidaturas
              </li>
            )}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function ApplicationsTab() {
  const canMove = useHasRole(RECRUITMENT_ADMIN_ROLES);
  const [view, setView] = useState<View>('board');
  const [vacancyId, setVacancyId] = useState('');
  const [filter, setFilter] = useState<ApplicationStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const q = useDebounce(search);

  const stats = useApplicationStats();
  const vacancies = useVacancies({ page: 1, limit: 100 });
  const board = useApplicationBoard(view === 'board' ? vacancyId : '');
  const list = useApplications({
    page,
    limit: PAGE_SIZE,
    vacancyId: vacancyId || undefined,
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <KpiCard icon={UserPlus} label="Em curso" value={s.active} />
            <KpiCard
              icon={Clock}
              label="Novas esta semana"
              value={s.newThisWeek}
              intent="info"
            />
            <KpiCard
              icon={AlertTriangle}
              label="Paradas (SLA)"
              value={s.stalled}
              intent="warning"
            />
            <KpiCard
              icon={UserX}
              label="Reprovadas"
              value={s.rejected}
              intent="danger"
            />
            <KpiCard
              icon={UserCheck}
              label="Contratadas"
              value={s.hired}
              intent="success"
            />
          </div>
        )}
      </QueryBoundary>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <PeriodPills
          label="Vista"
          options={VIEWS}
          value={view}
          onChange={setView}
        />
        <div className="flex flex-wrap items-center gap-3">
          <NativeSelect
            variant="underline"
            aria-label="Vaga"
            density="sm"
            value={vacancyId}
            onChange={(e) => {
              setVacancyId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">
              {view === 'board' ? 'Escolha uma vaga' : 'Todas as vagas'}
            </option>
            {(vacancies.data?.data ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.code} · {v.title}
              </option>
            ))}
          </NativeSelect>
          {view === 'list' && (
            <SearchInput
              variant="underline"
              aria-label="Pesquisar candidaturas"
              placeholder="Pesquisar por nome ou e-mail"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          )}
        </div>
      </div>

      {canMove && vacancyId && <VacancyAiPanel vacancyId={vacancyId} />}

      {view === 'board' ? (
        !vacancyId ? (
          <EmptyState
            icon={KanbanSquare}
            title="Escolha uma vaga"
            description="Selecione a vaga para ver o quadro de candidaturas por etapa."
          />
        ) : (
          <QueryBoundary
            query={board}
            errorTitle="Não foi possível carregar o quadro"
          >
            {(b) => <Board board={b} canMove={canMove} onOpen={setDetailId} />}
          </QueryBoundary>
        )
      ) : (
        <>
          <PeriodPills
            label="Estado da candidatura"
            options={APPLICATION_FILTERS}
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setPage(1);
            }}
          />
          <QueryBoundary
            query={list}
            errorTitle="Não foi possível carregar as candidaturas"
          >
            {({ data, meta }) =>
              data.length === 0 ? (
                <EmptyState
                  icon={KanbanSquare}
                  title="Sem candidaturas"
                  description="Nenhuma candidatura corresponde aos filtros."
                />
              ) : (
                <>
                  <Table aria-label="Candidaturas">
                    <TableHead>
                      <tr>
                        <TableHeaderCell>Candidato</TableHeaderCell>
                        <TableHeaderCell>Vaga</TableHeaderCell>
                        <TableHeaderCell>Etapa</TableHeaderCell>
                        <TableHeaderCell>Pontuação</TableHeaderCell>
                        <TableHeaderCell>Candidatou-se</TableHeaderCell>
                        <TableHeaderCell>Estado</TableHeaderCell>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {data.map((a) => {
                        const st = resolveBadge(APPLICATION_STATUS, a.status);
                        return (
                          <TableRow
                            key={a.id}
                            className="cursor-pointer"
                            tabIndex={0}
                            onClick={() => setDetailId(a.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') setDetailId(a.id);
                            }}
                          >
                            <TableCell className="font-semibold">
                              {a.candidate.fullName}
                            </TableCell>
                            <TableCell>
                              {a.vacancy ? a.vacancy.code : 'Espontânea'}
                            </TableCell>
                            <TableCell>{a.stage?.name ?? '—'}</TableCell>
                            <TableCell>
                              {a.score ? Math.round(Number(a.score)) : '—'}
                            </TableCell>
                            <TableCell>{formatDate(a.appliedAt)}</TableCell>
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
        </>
      )}

      {detailId && (
        <ApplicationDetailModal
          id={detailId}
          onClose={() => setDetailId(null)}
        />
      )}
    </div>
  );
}
