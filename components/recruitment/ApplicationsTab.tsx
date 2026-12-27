// components/recruitment/ApplicationsTab.tsx
// Aba 2.5 — Gestão de candidaturas: KPIs, quadro Kanban por vaga (arrastar e largar com a
// API nativa do browser) e vista em lista. Só ADMIN/RH movem candidaturas (o backend recusa
// os restantes); para os outros perfis os cartões não são arrastáveis.

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Clock,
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
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { cn } from '@/lib/cn';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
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
  const confirm = useConfirm();
  const move = useMoveApplication();
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<string | null>(null);

  const drop = async (stageId: string) => {
    const id = dragId;
    setDragId(null);
    setOverStage(null);
    if (!id) return;
    const from = board.stages.find((s) =>
      s.applications.some((a) => a.id === id),
    );
    if (!from || from.id === stageId) return;
    const to = board.stages.find((s) => s.id === stageId);
    const card = from.applications.find((a) => a.id === id);
    const yes = await confirm({
      title: `Mover para a etapa "${to?.name}"?`,
      message: card?.candidate.fullName,
      confirmLabel: 'Sim',
      cancelLabel: 'Não',
    });
    if (!yes) return;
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
      className="flex items-start gap-3 overflow-x-auto pb-3"
      role="list"
      aria-label="Etapas do processo"
    >
      {board.stages.map((s, i) => {
        // Vazia: cartão escuro (bisel à direita). Com candidaturas: cartão claro (bisel à esquerda).
        const empty = s.applications.length === 0;
        // Um cartão claro a seguir a um escuro encaixa no bisel dele.
        const nested =
          !empty && i > 0 && board.stages[i - 1].applications.length === 0;
        return (
          <section
            key={s.id}
            role="listitem"
            aria-label={s.name}
            onDragOver={(e) => {
              if (!canMove || !dragId) return;
              e.preventDefault();
              setOverStage(s.id);
            }}
            onDragLeave={() =>
              setOverStage((cur) => (cur === s.id ? null : cur))
            }
            onDrop={(e) => {
              e.preventDefault();
              if (canMove) void drop(s.id);
            }}
            className={cn(
              'relative flex min-h-60 w-72 shrink-0 flex-col overflow-hidden rounded-panel shadow-md transition-[filter]',
              empty
                ? 'bg-[#04205c] text-white [clip-path:polygon(0_0,100%_0,calc(100%_-_48px)_100%,0_100%)]'
                : 'bg-[#eef0f4] text-[#0F1F3D] [clip-path:polygon(48px_0,100%_0,100%_100%,0_100%,0_240px)]',
              nested && '-ml-12',
              overStage === s.id && 'brightness-90 saturate-150',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'pointer-events-none absolute inset-0 bg-cover bg-no-repeat',
                empty
                  ? "bg-[linear-gradient(100deg,rgba(4,32,92,0.96)_30%,rgba(4,32,92,0.6)_62%,rgba(4,32,92,0.15)),url('/images/kanban-entrevista.jpg')] bg-center"
                  : "h-40 bg-[linear-gradient(100deg,rgba(238,240,244,0.96)_30%,rgba(238,240,244,0.6)_60%,rgba(238,240,244,0.05)),url('/images/kanban-entrevista.jpg')] bg-[position:center_30%]",
              )}
            />
            {/* risca diagonal do bisel: azul no escuro, verde no claro */}
            <span
              aria-hidden
              className={cn(
                'pointer-events-none absolute z-10',
                empty
                  ? 'inset-y-0 right-0 w-14 bg-[#1565e0] [clip-path:polygon(calc(100%_-_10px)_0,100%_0,8px_100%,0_100%,0_calc(100%_-_2px))]'
                  : 'left-0 top-24 h-36 w-9 bg-[#93d873] [clip-path:polygon(29px_0,100%_0,10px_100%,0_100%)]',
              )}
            />
            <header
              className={cn(
                'relative pt-6',
                empty ? 'pl-6 pr-10' : 'min-h-40 pl-14 pr-4',
              )}
            >
              <h3 className="font-body text-lg font-bold leading-tight">
                {s.name}
              </h3>
              <span
                className={cn(
                  'mt-3 block font-display text-7xl font-bold leading-none',
                  empty && 'pl-10',
                )}
              >
                {s.applications.length}
              </span>
            </header>
            {empty ? (
              <p className="sr-only">Sem candidaturas</p>
            ) : (
              <ul className="relative ml-9 flex-1 divide-y divide-[#0F1F3D]/10 rounded-tl-panel bg-white/90 py-1 shadow-[0_-4px_14px_rgba(15,31,61,0.08)] backdrop-blur">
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
                        'w-full px-5 py-4 text-left transition-colors hover:bg-white',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent',
                        canMove && 'cursor-grab active:cursor-grabbing',
                        dragId === a.id && 'opacity-50',
                      )}
                    >
                      <div className="font-body text-base font-bold text-[#0F1F3D]">
                        {a.candidate.fullName}
                      </div>
                      {a.candidate.headline && (
                        <div className="truncate font-body text-sm text-[#3b4a6b]">
                          {a.candidate.headline}
                        </div>
                      )}
                      {(a.score !== null ||
                        a.stalled ||
                        a.knockoutPassed === false) && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {a.score !== null && (
                            <span className="rounded-pill bg-info px-2 py-0.5 text-xs font-semibold text-white">
                              {Math.round(Number(a.score))} pts
                            </span>
                          )}
                          {a.stalled && (
                            <span
                              title="Parada além do SLA"
                              className="inline-flex items-center gap-1 rounded-pill bg-warning px-2 py-0.5 text-xs font-semibold text-white"
                            >
                              <AlertTriangle size={11} aria-hidden /> SLA
                            </span>
                          )}
                          {a.knockoutPassed === false && (
                            <span className="rounded-pill bg-danger px-2 py-0.5 text-xs font-semibold text-white">
                              Eliminatória
                            </span>
                          )}
                        </div>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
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
          {/* O Radix Select não aceita valor vazio: 'ALL' = sem vaga escolhida. */}
          <Select
            variant="underline"
            icon={Briefcase}
            className="w-80 max-w-full shrink-0"
            items={[
              {
                value: 'ALL',
                label: view === 'board' ? 'Escolha uma vaga' : 'Todas as vagas',
              },
              ...(vacancies.data?.data ?? []).map((v) => ({
                value: v.id,
                label: `${v.code} · ${v.title}`,
              })),
            ]}
            value={vacancyId || 'ALL'}
            onValueChange={(v) => {
              setVacancyId(v === 'ALL' ? '' : v);
              setPage(1);
            }}
          />
          {view === 'list' && (
            <SearchInput
              variant="underline"
              aria-label="Pesquisar candidaturas"
              className="w-80 max-w-full shrink-0"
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
                            className="cursor-pointer hover:bg-transparent"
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
