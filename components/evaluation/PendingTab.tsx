// components/evaluation/PendingTab.tsx
// Separador "Avaliações Pendentes" (docs/modulo_evaluation.md pt.7).
// Duas vistas, ambas visíveis ao mesmo utilizador quando aplicável:
// - Gestor: fila de avaliações que EU (como avaliador) ainda tenho de
//   preencher para a minha equipa — GET /evaluations/requests?evaluatorId=me,
//   filtrado a não-concluídas no cliente (mesmo endpoint que a aba
//   "Avaliações" usa para gestão, aqui com o âmbito do próprio avaliador).
// - Colaborador: "Minhas avaliações" pendentes (GET /evaluations/pending,
//   já existia), "Avaliações concluídas" e "Feedback recebido" — as duas
//   últimas vêm de GET /evaluations/my-evaluations (findByUser), endpoint
//   que já existia no backend mas nada no frontend chamava.

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  AlarmClock,
  Building2,
  ClipboardList,
  MessageSquare,
} from 'lucide-react';
import { useApiQuery, useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { MGMT_ROLES } from '@/lib/roles';
import { cn } from '@/lib/cn';
import { actionPillClass } from '@/components/ui/Pills';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { NavyBadge } from '@/components/courses/NavyCard';
import { PendingEvaluationCard } from './PendingEvaluationCard';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import {
  EVAL_TYPE_MAP,
  EVAL_TYPE_SOLID_MAP,
  REQUEST_STATUS_MAP,
} from './constants';
import { SubmitEvaluationModal } from './SubmitEvaluationModal';
import { PerformanceDetailModal } from './performance/PerformanceDetailModal';
import type {
  EvalRequest,
  EvaluationRequestRow,
  ReceivedEvaluation,
} from './types';
import { formatDateNumeric } from '@/lib/format';

function ManagerQueue() {
  const { data: me } = useCurrentUser();
  const notify = useToast();
  const [toSubmit, setToSubmit] = useState<EvalRequest | null>(null);

  const params = { evaluatorId: me?.id, limit: 100 };
  const { data, isLoading: loading } = useApiQuery<{
    data: EvaluationRequestRow[];
  }>(queryKeys.evaluation.requests(params), '/evaluations/requests', {
    params,
    staleTime: STALE_TIME.DYNAMIC,
    enabled: !!me?.id,
  });

  const remind = useApiMutation(
    (id: number) => apiClient.post(`/evaluations/requests/${id}/remind`, {}),
    {
      onSuccess: () => notify({ title: 'Lembrete enviado', intent: 'success' }),
      onError: (e) =>
        notify({
          title: e instanceof Error ? e.message : 'Erro ao enviar lembrete',
          intent: 'danger',
        }),
    },
  );

  const rows = (data?.data ?? []).filter((r) => r.status !== 'COMPLETED');

  if (loading)
    return (
      <Skeleton
        rows={3}
        wrapperClassName="space-y-2"
        itemClassName="skeleton-shimmer h-12 rounded-card"
      />
    );

  if (rows.length === 0)
    return (
      <EmptyState
        title="Sem avaliações pendentes para preencher"
        description="Não tens avaliações da tua equipa à espera de resposta."
      />
    );

  return (
    <>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {rows.map((r) => {
          const isOverdue = !!r.dueDate && new Date(r.dueDate) < new Date();
          return (
            <PendingEvaluationCard
              key={r.key}
              seed={r.id}
              title={r.name ?? r.cycle?.name ?? 'Avaliação'}
              kicker={REQUEST_STATUS_MAP[r.status]?.label ?? r.status}
              subtitle={
                [r.evaluated.position?.name, r.evaluated.department?.name]
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
              badges={
                isOverdue ? <NavyBadge tone="danger">ATRASADO</NavyBadge> : null
              }
              metrics={[
                {
                  icon: isOverdue ? AlertTriangle : AlarmClock,
                  text: r.dueDate
                    ? `Prazo: ${formatDateNumeric(r.dueDate)}`
                    : 'Sem prazo',
                  danger: isOverdue,
                },
              ]}
              evaluated={{
                name: r.evaluated.fullName,
                avatarUrl: r.evaluated.avatarUrl,
              }}
              rows={[
                { icon: ClipboardList, text: r.cycle?.name },
                {
                  icon: Building2,
                  text: r.evaluated.department?.name,
                },
              ]}
              progress={Math.round(r.progress)}
              footer={
                <>
                  <Button
                    type="button"
                    intent="onDark"
                    size="md"
                    onClick={() =>
                      setToSubmit({
                        id: r.id,
                        type: r.type,
                        status: r.status,
                        dueDate: r.dueDate ?? undefined,
                        evaluated: {
                          id: r.evaluated.id,
                          fullName: r.evaluated.fullName,
                          avatarUrl: r.evaluated.avatarUrl,
                          position: r.evaluated.position ?? undefined,
                          department: r.evaluated.department ?? undefined,
                        },
                        cycle: r.cycle ?? undefined,
                      })
                    }
                  >
                    {r.status === 'IN_PROGRESS' ? 'Continuar' : 'Avaliar'}
                  </Button>
                  <Button
                    type="button"
                    intent="onDark"
                    size="md"
                    onClick={() => remind.mutate(r.id)}
                  >
                    Lembrar
                  </Button>
                </>
              }
            />
          );
        })}
      </div>

      {toSubmit && (
        <SubmitEvaluationModal
          requestId={toSubmit.id}
          cycleId={toSubmit.cycle?.id}
          evaluatedName={toSubmit.evaluated.fullName}
          evaluatedId={toSubmit.evaluated.id}
          onClose={() => setToSubmit(null)}
        />
      )}
    </>
  );
}

function MyPendingList() {
  const { data: pending = [], isLoading: loading } = useApiQuery<EvalRequest[]>(
    queryKeys.evaluation.pending(),
    '/evaluations/pending',
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const [toSubmit, setToSubmit] = useState<EvalRequest | null>(null);

  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-3"
        itemClassName="skeleton-shimmer h-24 rounded-card"
      />
    );

  if (pending.length === 0)
    return (
      <EmptyState
        title="Sem avaliações pendentes"
        description="Não tens avaliações à espera de resposta."
      />
    );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {pending.map((r) => {
        const isOverdue = !!r.dueDate && new Date(r.dueDate) < new Date();
        return (
          <PendingEvaluationCard
            key={r.id}
            seed={r.id}
            title={r.cycle?.name ?? 'Avaliação'}
            kicker={EVAL_TYPE_MAP[r.type]?.label ?? r.type}
            subtitle={
              [r.evaluated.position?.name, r.evaluated.department?.name]
                .filter(Boolean)
                .join(' · ') || undefined
            }
            badges={
              isOverdue ? <NavyBadge tone="danger">ATRASADO</NavyBadge> : null
            }
            metrics={[
              {
                icon: isOverdue ? AlertTriangle : AlarmClock,
                text: r.dueDate
                  ? `Prazo: ${formatDateNumeric(r.dueDate)}`
                  : 'Sem prazo',
                danger: isOverdue,
              },
            ]}
            evaluated={{
              name: r.evaluated.fullName,
              avatarUrl: r.evaluated.avatarUrl,
            }}
            rows={[
              { icon: ClipboardList, text: r.cycle?.name },
              { icon: Building2, text: r.evaluated.department?.name },
            ]}
            footer={
              <Button
                type="button"
                intent="onDark"
                size="md"
                onClick={() => setToSubmit(r)}
              >
                Avaliar →
              </Button>
            }
          />
        );
      })}

      {toSubmit && (
        <SubmitEvaluationModal
          requestId={toSubmit.id}
          cycleId={toSubmit.cycle?.id}
          evaluatedName={toSubmit.evaluated.fullName}
          evaluatedId={toSubmit.evaluated.id}
          onClose={() => setToSubmit(null)}
        />
      )}
    </div>
  );
}

function MyCompletedAndFeedback() {
  const { data: received = [], isLoading: loading } = useApiQuery<
    ReceivedEvaluation[]
  >(queryKeys.evaluation.myEvaluations(), '/evaluations/my-evaluations', {
    staleTime: STALE_TIME.SEMI_STATIC,
  });
  const [detailEvalId, setDetailEvalId] = useState<number | null>(null);
  const meQ = useCurrentUser();

  if (loading)
    return (
      <Skeleton
        rows={2}
        wrapperClassName="space-y-3"
        itemClassName="skeleton-shimmer h-16 rounded-card"
      />
    );

  if (received.length === 0)
    return (
      <EmptyState
        title="Ainda sem avaliações concluídas"
        description="Quando teres avaliações finalizadas, aparecem aqui com o feedback recebido."
      />
    );

  const feedback = received.filter(
    (r) =>
      r.strengths || r.improvements || r.recommendations || r.generalComment,
  );

  return (
    <div className="space-y-6">
      {detailEvalId !== null && (
        <PerformanceDetailModal
          evaluationId={detailEvalId}
          evaluatedId={meQ.data?.id}
          onClose={() => setDetailEvalId(null)}
        />
      )}
      <div>
        <h4 className="font-body text-sm font-semibold text-ink mb-2">
          Avaliações concluídas
        </h4>
        <Table>
          <TableHead className="bg-brand-dark [&_th]:text-white">
            <TableRow>
              {[
                'Período',
                'Avaliador',
                'Tipo',
                'Resultado',
                'Data',
                'Plano',
              ].map((h) => (
                <TableHeaderCell key={h}>{h}</TableHeaderCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {received.map((r) => (
              <TableRow
                key={r.id}
                className="cursor-pointer text-[#0F1F3D] hover:bg-transparent"
              >
                <TableCell>{r.period}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Avatar
                      name={r.evaluator.fullName}
                      url={r.evaluator.avatarUrl ?? undefined}
                      size="sm"
                    />
                    <span>{r.evaluator.fullName}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <StatusBadge
                    value={r.type}
                    map={EVAL_TYPE_SOLID_MAP}
                    variant="pill"
                  />
                </TableCell>
                <TableCell>{r.overallScore.toFixed(1)}</TableCell>
                <TableCell>{formatDateNumeric(r.createdAt)}</TableCell>
                <TableCell>
                  <button
                    type="button"
                    onClick={() => setDetailEvalId(r.id)}
                    className={cn(actionPillClass, 'px-3 py-1 text-xs')}
                  >
                    Plano de ação
                  </button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {feedback.length > 0 && (
        <div>
          <h4 className="font-body text-sm font-semibold text-ink mb-2">
            <MessageSquare
              size={14}
              strokeWidth={1.75}
              className="inline align-[-2px] mr-1"
            />
            Feedback recebido
          </h4>
          <div className="space-y-3">
            {feedback.map((r) => (
              <Card key={r.id}>
                <CardBody>
                  <div className="flex items-center gap-2 mb-2">
                    <Avatar
                      name={r.evaluator.fullName}
                      url={r.evaluator.avatarUrl ?? undefined}
                      size="sm"
                    />
                    <span className="text-sm font-medium text-ink">
                      {r.evaluator.fullName}
                    </span>
                    <span className="text-xs text-ink-faint">
                      · {formatDateNumeric(r.createdAt)}
                    </span>
                  </div>
                  {r.strengths && (
                    <p className="text-sm text-ink-muted">
                      <span className="font-medium text-success-ink">
                        Pontos fortes:{' '}
                      </span>
                      {r.strengths}
                    </p>
                  )}
                  {r.improvements && (
                    <p className="text-sm text-ink-muted mt-1">
                      <span className="font-medium text-warning-ink">
                        A melhorar:{' '}
                      </span>
                      {r.improvements}
                    </p>
                  )}
                  {r.recommendations && (
                    <p className="text-sm text-ink-muted mt-1">
                      <span className="font-medium text-info-ink">
                        Recomendações:{' '}
                      </span>
                      {r.recommendations}
                    </p>
                  )}
                  {!r.strengths &&
                    !r.improvements &&
                    !r.recommendations &&
                    r.generalComment && (
                      <p className="text-sm text-ink-muted">
                        {r.generalComment}
                      </p>
                    )}
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function PendingTab() {
  const isMgmt = useHasRole(MGMT_ROLES);

  return (
    <div className="space-y-8">
      {isMgmt && (
        <div className="space-y-3">
          <h3 className="font-display font-semibold text-ink">
            Avaliações Pendentes — Para Avaliar
          </h3>
          <ManagerQueue />
        </div>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-ink">
            Minhas Avaliações
          </h3>
        </div>
        <MyPendingList />
      </div>

      <div className="space-y-3">
        <MyCompletedAndFeedback />
      </div>
    </div>
  );
}
