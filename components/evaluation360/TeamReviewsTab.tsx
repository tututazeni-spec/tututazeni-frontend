// components/evaluation360/TeamReviewsTab.tsx
// Aba "Equipa": avaliações de desempenho à espera do gestor
// (GET /evaluation360/reviews/pending-manager). Cada submissão publica a
// avaliação e a matriz 9 box recalcula sozinha. RH/ADMIN criam o ciclo de
// desempenho e geram as avaliações pendentes da equipa.

'use client';

import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { SubmitReviewModal } from './SubmitReviewModal';
import { GoalsModal } from './GoalsModal';
import { PerformanceCycleModal } from './PerformanceCycleModal';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { ADMIN_ROLES } from '@/lib/roles';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Select, type SelectItemOption } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/providers/ToastProvider';

interface PendingReview {
  id: number;
  cycleId: number;
  cycleName: string;
  dueDate: string;
  scoreScale: number;
  userId: number;
  userName: string;
  department: string | null;
}

interface PerformanceCycleRow {
  id: number;
  name: string;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-PT');
}

function OpenReviewsBar() {
  const notify = useToast();
  const [cycleId, setCycleId] = useState('');
  const [creating, setCreating] = useState(false);
  const { data: cycles = [] } = useApiQuery<PerformanceCycleRow[]>(
    queryKeys.evaluation360.performanceCycles(),
    '/evaluation360/performance-cycles',
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const items: SelectItemOption[] = cycles.map((c) => ({
    value: String(c.id),
    label: c.name,
  }));

  const open = useApiMutation(
    (id: string) =>
      apiClient.post<{ created: number; alreadyExisting: number }>(
        `/evaluation360/performance-cycles/${id}/open-reviews`,
        {},
      ),
    {
      invalidateKeys: [queryKeys.evaluation360.pendingReviews()],
      onSuccess: (r) =>
        notify({
          title: `${r.created} avaliação(ões) criada(s)`,
          description: r.alreadyExisting
            ? `${r.alreadyExisting} já existiam neste ciclo.`
            : undefined,
          intent: 'success',
        }),
      onError: (e) =>
        notify({
          title: 'Não foi possível gerar',
          description: e.message,
          intent: 'danger',
        }),
    },
  );

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-card border border-border p-4">
      <div className="min-w-56">
        <div className="mb-1 text-xs font-semibold text-ink-muted">
          Ciclo de desempenho
        </div>
        <Select
          variant="underline"
          items={items}
          value={cycleId}
          onValueChange={setCycleId}
          placeholder={items.length ? 'Escolhe um ciclo' : 'Sem ciclos activos'}
        />
      </div>
      <Button
        onClick={() => open.mutate(cycleId)}
        disabled={!cycleId}
        loading={open.isPending}
      >
        Gerar avaliações pendentes
      </Button>
      <Button intent="ghost" onClick={() => setCreating(true)}>
        Novo ciclo
      </Button>
      {creating && (
        <PerformanceCycleModal
          onClose={() => setCreating(false)}
          onCreated={(id) => setCycleId(String(id))}
        />
      )}
    </div>
  );
}

export function TeamReviewsTab() {
  const isAdmin = useHasRole(ADMIN_ROLES);
  const [selected, setSelected] = useState<PendingReview | null>(null);
  const [goalsFor, setGoalsFor] = useState<PendingReview | null>(null);
  const [myGoalsOpen, setMyGoalsOpen] = useState(false);
  const { data: me } = useCurrentUser();
  const { data, isLoading, isError, refetch } = useApiQuery<PendingReview[]>(
    queryKeys.evaluation360.pendingReviews(),
    '/evaluation360/reviews/pending-manager',
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const rows = data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="m-0 text-lg font-bold text-ink">Equipa</h2>
        <p className="m-0 mt-1 text-sm text-ink-muted">
          Avaliações de desempenho à espera da tua nota. Ao submeter, a matriz 9
          box actualiza-se sozinha.
        </p>
      </div>

      <div>
        <Button
          intent="ghost"
          onClick={() => setMyGoalsOpen(true)}
          disabled={!me}
        >
          As minhas metas
        </Button>
      </div>

      {isAdmin && <OpenReviewsBar />}

      {isError ? (
        <AlertCard
          variant="danger"
          title="Não foi possível carregar as avaliações"
          message="Tenta de novo dentro de instantes."
          actionLabel="Tentar de novo"
          onAction={() => void refetch()}
        />
      ) : isLoading ? (
        <Skeleton
          rows={3}
          wrapperClassName="space-y-2"
          itemClassName="h-14 bg-surface-sunken rounded-card"
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Sem avaliações pendentes"
          description="Quando houver colaboradores à espera da tua avaliação, aparecem aqui."
        />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {rows.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-4 rounded-card border border-border p-4"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-ink">
                  {r.userName}
                </div>
                <div className="truncate text-xs text-ink-muted">
                  {r.department ?? 'Sem departamento'} · {r.cycleName} · até{' '}
                  {formatDate(r.dueDate)}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button intent="ghost" onClick={() => setGoalsFor(r)}>
                  Metas
                </Button>
                <Button onClick={() => setSelected(r)}>Avaliar</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {goalsFor && (
        <GoalsModal
          userId={goalsFor.userId}
          userName={goalsFor.userName}
          initialCycleId={goalsFor.cycleId}
          onClose={() => setGoalsFor(null)}
        />
      )}
      {myGoalsOpen && me && (
        <GoalsModal
          userId={Number(me.id)}
          userName={me.fullName}
          readOnly
          onClose={() => setMyGoalsOpen(false)}
        />
      )}

      {selected && (
        <SubmitReviewModal
          reviewId={selected.id}
          userName={selected.userName}
          scoreScale={selected.scoreScale}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
