// components/onboarding/PlanDetailModal.tsx
// Detalhe de um plano de integração de um colaborador, aberto a partir da
// lista do separador "Planos" e das linhas do Dashboard. Leitura para
// ADMIN/RH/GESTOR (GET /onboarding/:id faz assertCanAccess com esses
// papéis + o dono do plano).
//
// Acções:
//  - "Remover plano" (rodapé) e validar documentos — `canManagePlan`
//    (ADMIN/RH). DELETE /onboarding/:id e PATCH /onboarding/documents/validate.
//  - Por tarefa, com `canManageTasks` (ADMIN/RH/GESTOR):
//      · "Aprovar" / "Rejeitar" — só quando a tarefa exige aprovação e o
//        colaborador já a marcou como feita (requiresApproval + status
//        IN_PROGRESS, que é o estado em que completeTask a deixa).
//        POST /onboarding/tasks/approve { decision }.
//      · "Saltar" — qualquer tarefa por concluir. POST /onboarding/tasks/skip
//        { reason } (motivo obrigatório).
//    Rejeitar (tarefa/documento) e Saltar abrem um painel inline com
//    textarea; Aprovar é directo.
//  - "Pedir avaliação" (Avaliação de Integração, docs/onboarding.md ponto 9)
//    — só com plano COMPLETED e `canManageTasks`. POST
//    /onboarding/:id/trigger-evaluation; despoleta um EvaluationRequest no
//    módulo Evaluation (não cria formulário próprio aqui).

'use client';

import { OnboardingSafetyChecklist } from '@/components/health-safety/OnboardingSafetyChecklist';
import { useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Clock,
  ClipboardCheck,
  FileText,
  ListChecks,
  ShieldCheck,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDate as fmtDate } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import {
  CATEGORY_CFG,
  DOC_LABEL,
  PHASE_LABELS,
  PHASE_ORDER,
  STATUS_CFG,
  TASK_STATUS_CFG,
} from './constants';
import { DocumentLink } from './DocumentLink';

import { SectionTitleBar } from './SectionTitleBar';
import { AssignTeamMemberModal } from './AssignTeamMemberModal';
import { TeamMemberCard, type TeamRole } from './TeamMemberCard';
import type {
  DocStatus,
  OnboardingPlanDetail,
  PlanTaskInstance,
} from './types';
import { Collapse } from '@/components/ui/Collapse';

export interface PlanDetailModalProps {
  planId: number;
  /** ADMIN/RH: mostra a acção "Remover plano". */
  canManagePlan: boolean;
  /** ADMIN/RH/GESTOR: mostra aprovar / rejeitar / saltar por tarefa. */
  canManageTasks?: boolean;
  onClose: () => void;
}

// Estados em que ainda faz sentido saltar uma tarefa.
const SKIPPABLE = new Set(['PENDING', 'IN_PROGRESS', 'BLOCKED']);

type PendingAction = { taskId: number; kind: 'skip' | 'reject' } | null;

export function PlanDetailModal({
  planId,
  canManagePlan,
  canManageTasks = false,
  onClose,
}: PlanDetailModalProps) {
  const confirm = useConfirm();
  const toast = useToast();
  // PATCH /onboarding/:id/team é só ADMIN.
  const { data: me } = useCurrentUser();
  const canAssignTeam = canManagePlan && me?.role?.code === 'ADMIN';
  const [pending, setPending] = useState<PendingAction>(null);
  const [reason, setReason] = useState('');
  // Secções do plano (avaliação, fases, documentos) começam fechadas.
  const [openSections, setOpenSections] = useState<Set<string>>(new Set());
  const toggleSection = (key: string) =>
    setOpenSections((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  // Painel de rejeição de documento (id do documento) + motivo.
  const [docReject, setDocReject] = useState<number | null>(null);
  const [docReason, setDocReason] = useState('');
  const [assigning, setAssigning] = useState<{
    role: TeamRole;
    label: string;
    hasPerson: boolean;
  } | null>(null);

  const { data, isLoading, error } = useApiQuery<OnboardingPlanDetail>(
    queryKeys.onboarding.plan(planId),
    `/onboarding/${planId}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const invalidateKeys = [
    queryKeys.onboarding.all,
    queryKeys.onboarding.plan(planId),
  ];
  const onTaskError = (e: Error) =>
    toast({ title: e.message, intent: 'danger' });
  const afterTaskAction = (title: string) => {
    toast({ title, intent: 'success' });
    setPending(null);
    setReason('');
  };

  const remove = useApiMutation(
    () => apiClient.delete(`/onboarding/${planId}`),
    {
      invalidateKeys,
      onSuccess: () => {
        toast({ title: 'Plano removido.', intent: 'success' });
        onClose();
      },
      onError: onTaskError,
    },
  );

  const approve = useApiMutation(
    (taskInstanceId: number) =>
      apiClient.post('/onboarding/tasks/approve', {
        taskInstanceId,
        decision: 'approve',
      }),
    {
      invalidateKeys,
      onSuccess: () => afterTaskAction('Tarefa aprovada.'),
      onError: onTaskError,
    },
  );

  const reject = useApiMutation(
    (v: { taskInstanceId: number; comment: string }) =>
      apiClient.post('/onboarding/tasks/approve', {
        taskInstanceId: v.taskInstanceId,
        decision: 'reject',
        ...(v.comment.trim() ? { comment: v.comment.trim() } : {}),
      }),
    {
      invalidateKeys,
      onSuccess: () =>
        afterTaskAction('Tarefa rejeitada — volta ao colaborador.'),
      onError: onTaskError,
    },
  );

  const skip = useApiMutation(
    (v: { taskInstanceId: number; reason: string }) =>
      apiClient.post('/onboarding/tasks/skip', {
        taskInstanceId: v.taskInstanceId,
        reason: v.reason.trim(),
      }),
    {
      invalidateKeys,
      onSuccess: () => afterTaskAction('Tarefa saltada.'),
      onError: onTaskError,
    },
  );

  const validateDoc = useApiMutation(
    (v: { documentId: number; status: DocStatus; rejectionReason?: string }) =>
      apiClient.patch('/onboarding/documents/validate', {
        documentId: v.documentId,
        status: v.status,
        ...(v.rejectionReason?.trim()
          ? { rejectionReason: v.rejectionReason.trim() }
          : {}),
      }),
    {
      invalidateKeys,
      onSuccess: (_d, v) => {
        toast({
          title:
            (v as { status: DocStatus }).status === 'APPROVED'
              ? 'Documento aprovado.'
              : 'Documento rejeitado.',
          intent: 'success',
        });
        setDocReject(null);
        setDocReason('');
      },
      onError: onTaskError,
    },
  );

  const triggerEval = useApiMutation(
    () => apiClient.post(`/onboarding/${planId}/trigger-evaluation`, {}),
    {
      invalidateKeys,
      onSuccess: () =>
        toast({ title: 'Avaliação de Integração pedida.', intent: 'success' }),
      onError: onTaskError,
    },
  );

  const busy =
    remove.isPending ||
    approve.isPending ||
    reject.isPending ||
    skip.isPending ||
    validateDoc.isPending ||
    triggerEval.isPending;

  async function onDelete() {
    const ok = await confirm({
      title: `Remover o plano de ${data?.user.fullName ?? 'este colaborador'}?`,
      message:
        'O plano de integração e as suas tarefas são eliminados de forma permanente.',
      confirmLabel: 'Remover',
      destructive: true,
    });
    if (ok) remove.mutate(undefined);
  }

  function confirmPanel(task: PlanTaskInstance) {
    if (!pending || pending.taskId !== task.id) return;
    if (pending.kind === 'skip') {
      if (!reason.trim()) return;
      skip.mutate({ taskInstanceId: task.id, reason });
    } else {
      reject.mutate({ taskInstanceId: task.id, comment: reason });
    }
  }

  const team = data
    ? [
        {
          role: 'manager' as const,
          label: 'Gestor directo',
          person: data.manager,
          icon: User,
        },
        {
          role: 'buddy' as const,
          label: 'Buddy / Mentor',
          person: data.buddy,
          icon: Users,
        },
        {
          role: 'hr' as const,
          label: 'RH responsável',
          person: data.hrResponsible,
          icon: ShieldCheck,
        },
      ]
    : [];

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Plano de integração"
        hideHeading
        navyClose
        className="max-w-[874px] max-h-[90vh] overflow-y-auto"
      >
        {/* Faixa azul ondulada (desenho onboardings.jpg) */}
        <div className="relative -mx-6 -mt-6 overflow-hidden bg-gradient-to-br from-brand via-brand-mid to-brand-dark px-6 pb-16 pt-5 pr-14">
          <div className="flex items-center gap-4">
            <Users
              size={36}
              strokeWidth={1.75}
              className="shrink-0 text-white"
            />
            <div className="min-w-0">
              <div className="break-words font-body text-xl font-extrabold uppercase tracking-wide text-white">
                {data ? data.user.fullName : 'Plano de integração'}
              </div>
              {data && (
                <div className="mt-0.5 font-body text-sm text-on-brand-muted">
                  {data.template.name}
                </div>
              )}
            </div>
          </div>
          <svg
            aria-hidden
            viewBox="0 0 800 60"
            preserveAspectRatio="none"
            className="absolute inset-x-0 bottom-0 h-12 w-full text-surface"
          >
            <path
              d="M0 60 V38 C 200 0, 450 10, 800 44 V60 Z"
              fill="currentColor"
            />
          </svg>
        </div>
        {isLoading ? (
          <div className="mt-5">
            <Skeleton rows={5} />
          </div>
        ) : error || !data ? (
          <div className="mt-5 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
            <AlertCircle size={16} strokeWidth={1.75} />
            Não foi possível carregar o plano.
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {/* Cabeçalho */}
            <div className="-mt-14 flex items-start gap-5 px-1">
              <div className="shrink-0 rounded-full bg-surface p-1.5 shadow-[0_8px_24px_rgba(21,47,89,0.18)]">
                <Avatar
                  name={data.user.fullName}
                  url={data.user.avatarUrl ?? undefined}
                  size="lg"
                  className="!h-24 !w-24 !text-2xl"
                />
              </div>
              <div className="min-w-0 flex-1 pt-14">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-body text-lg font-bold text-brand-dark">
                    {data.user.fullName}
                  </span>
                  <span className="cursor-default rounded px-2 py-0.5 font-body text-xs font-bold text-brand-dark transition-colors hover:bg-brand-dark hover:text-white">
                    {STATUS_CFG[data.status]?.label ?? data.status}
                  </span>
                </div>
                <div className="mt-0.5 font-body text-sm text-ink">
                  {data.user.position?.name ?? '—'}
                  {data.user.department?.name
                    ? ` - ${data.user.department.name}`
                    : ''}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-sm text-brand-dark">
                  <span className="inline-flex items-center gap-1.5">
                    <ListChecks size={16} strokeWidth={1.75} />
                    {data.completedTasks}/{data.totalTasks} tarefas ·{' '}
                    {data.progress}%
                  </span>
                  <span className="inline-flex items-center gap-1.5 border-l border-brand-line pl-4">
                    <CalendarDays size={16} strokeWidth={1.75} />
                    Início {fmtDate(data.startDate)}
                  </span>
                  {data.expectedEndDate && (
                    <span className="inline-flex items-center gap-1.5 border-l border-brand-line pl-4">
                      <Clock size={16} strokeWidth={1.75} />
                      Previsto {fmtDate(data.expectedEndDate)}
                    </span>
                  )}
                </div>
                <div className="mt-2">
                  <ProgressBar value={data.progress} color="#0F1F3D" />
                </div>
              </div>
            </div>

            {/* Equipa de apoio */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {team.map(({ role, label, person, icon }) => (
                <TeamMemberCard
                  compact
                  key={label}
                  label={label}
                  person={person}
                  icon={icon}
                  mailSubject={`Onboarding — ${data.user.fullName}`}
                  onAssign={
                    canAssignTeam
                      ? () => setAssigning({ role, label, hasPerson: !!person })
                      : undefined
                  }
                />
              ))}
            </div>

            {/* Saúde e Segurança — exame de admissão, EPI, políticas e formação (só leitura) */}
            <OnboardingSafetyChecklist userId={data.user.id} />

            {/* Avaliação de Integração — docs/onboarding.md ponto 9. Só faz
                sentido depois do onboarding concluído; despoleta um
                EvaluationRequest no módulo Evaluation em vez de duplicar um
                sistema de avaliação próprio. */}
            {data.status === 'COMPLETED' &&
              (canManageTasks || data.integrationEvalRequestId) && (
                <section>
                  <SectionTitleBar
                    icon={ClipboardCheck}
                    title="Avaliação de Integração"
                    expanded={openSections.has('eval')}
                    onToggle={() => toggleSection('eval')}
                  />
                  <Collapse open={openSections.has('eval')}>
                    <div className="flex items-center justify-between gap-3 rounded-card bg-gradient-to-r from-white via-white to-brand-subtle shadow-[0_2px_10px_rgba(15,31,61,0.10)] p-4">
                      <div className="min-w-0">
                        <div className="font-body text-xs text-ink-faint">
                          {data.integrationEvalRequestId
                            ? 'Já foi pedida — acompanha o resultado no módulo Avaliação.'
                            : 'Avalia se o onboarding foi concluído com sucesso.'}
                        </div>
                      </div>
                      {data.integrationEvalRequestId ? (
                        <Badge dot={false} intent="success">
                          Pedida
                        </Badge>
                      ) : (
                        canManageTasks && (
                          <Button
                            size="sm"
                            intent="ghost"
                            className="text-brand-dark hover:bg-brand-dark hover:text-white"
                            disabled={busy}
                            loading={triggerEval.isPending}
                            onClick={() => triggerEval.mutate(undefined)}
                          >
                            Pedir avaliação
                          </Button>
                        )
                      )}
                    </div>
                  </Collapse>
                </section>
              )}

            {/* Tarefas por fase */}
            {PHASE_ORDER.map((phase) => {
              const phaseTasks = data.byPhase[phase] ?? [];
              if (phaseTasks.length === 0) return null;
              return (
                <section key={phase}>
                  <SectionTitleBar
                    icon={ListChecks}
                    title={PHASE_LABELS[phase]}
                    meta={`${phaseTasks.length} ${phaseTasks.length === 1 ? 'tarefa' : 'tarefas'}`}
                    expanded={openSections.has(`phase-${phase}`)}
                    onToggle={() => toggleSection(`phase-${phase}`)}
                  />
                  <Collapse open={openSections.has(`phase-${phase}`)}>
                    <ul className="space-y-2">
                      {phaseTasks.map((task) => {
                        const stCfg = TASK_STATUS_CFG[task.status];
                        const StIcon = stCfg?.icon;
                        const catCfg = CATEGORY_CFG[task.templateTask.category];
                        const awaitingApproval =
                          task.templateTask.requiresApproval &&
                          task.status === 'IN_PROGRESS';
                        const canSkip = SKIPPABLE.has(task.status);
                        const showActions =
                          canManageTasks && (awaitingApproval || canSkip);
                        const panelOpen = pending?.taskId === task.id;
                        return (
                          <li
                            key={task.id}
                            className="rounded-card bg-gradient-to-r from-white via-white to-brand-subtle shadow-[0_2px_10px_rgba(15,31,61,0.10)] p-3"
                          >
                            <div className="flex items-start gap-3">
                              <span className={`mt-0.5 ${stCfg?.cls ?? ''}`}>
                                {StIcon ? (
                                  <StIcon size={14} strokeWidth={1.75} />
                                ) : (
                                  '•'
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                {catCfg && (
                                  <div className="font-body text-xs font-bold text-brand-dark">
                                    {catCfg.label}
                                  </div>
                                )}
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-body text-sm font-medium text-ink">
                                    {task.templateTask.title}
                                  </span>
                                </div>
                                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-body text-xs text-ink-faint">
                                  {task.dueDate && (
                                    <span className="font-semibold text-ink">
                                      Prazo {fmtDate(task.dueDate)}
                                    </span>
                                  )}
                                  {task.completedAt && (
                                    <span className="text-success-ink">
                                      Concluída {fmtDate(task.completedAt)}
                                    </span>
                                  )}
                                  {task.templateTask.requiresApproval &&
                                    (task.approvedBy ? (
                                      <span className="text-success-ink">
                                        Aprovada por {task.approvedBy.fullName}
                                      </span>
                                    ) : awaitingApproval ? (
                                      <span className="text-warning-ink">
                                        Aguarda aprovação
                                      </span>
                                    ) : (
                                      <span>Requer aprovação</span>
                                    ))}
                                  {task.approvalNote && (
                                    <span>Nota: {task.approvalNote}</span>
                                  )}
                                  {task.skipReason && (
                                    <span>Saltada: {task.skipReason}</span>
                                  )}
                                </div>
                              </div>
                              {showActions && !panelOpen && (
                                <div className="flex shrink-0 flex-wrap justify-end gap-1">
                                  {awaitingApproval && (
                                    <>
                                      <Button
                                        size="sm"
                                        intent="secondary"
                                        disabled={busy}
                                        loading={approve.isPending}
                                        onClick={() => approve.mutate(task.id)}
                                      >
                                        Aprovar
                                      </Button>
                                      <Button
                                        size="sm"
                                        intent="ghost"
                                        disabled={busy}
                                        onClick={() => {
                                          setReason('');
                                          setPending({
                                            taskId: task.id,
                                            kind: 'reject',
                                          });
                                        }}
                                      >
                                        Rejeitar
                                      </Button>
                                    </>
                                  )}
                                  {canSkip && (
                                    <Button
                                      size="sm"
                                      intent="ghost"
                                      className="cursor-pointer hover:bg-transparent hover:text-ink-muted"
                                      disabled={busy}
                                      onClick={() => {
                                        setReason('');
                                        setPending({
                                          taskId: task.id,
                                          kind: 'skip',
                                        });
                                      }}
                                    >
                                      Saltar
                                    </Button>
                                  )}
                                </div>
                              )}
                            </div>

                            {panelOpen && (
                              <div className="mt-3 border-t border-border pt-3">
                                <Textarea
                                  value={reason}
                                  onChange={(e) => setReason(e.target.value)}
                                  rows={2}
                                  className="w-full"
                                  placeholder={
                                    pending?.kind === 'skip'
                                      ? 'Motivo para saltar a tarefa (obrigatório)…'
                                      : 'Comentário para o colaborador (opcional)…'
                                  }
                                />
                                <div className="mt-2 flex justify-end gap-2">
                                  <Button
                                    size="sm"
                                    intent="ghost"
                                    disabled={busy}
                                    onClick={() => {
                                      setPending(null);
                                      setReason('');
                                    }}
                                  >
                                    Cancelar
                                  </Button>
                                  <Button
                                    size="sm"
                                    intent={
                                      pending?.kind === 'skip'
                                        ? 'primary'
                                        : 'danger'
                                    }
                                    loading={skip.isPending || reject.isPending}
                                    disabled={
                                      busy ||
                                      (pending?.kind === 'skip' &&
                                        !reason.trim())
                                    }
                                    onClick={() => confirmPanel(task)}
                                  >
                                    {pending?.kind === 'skip'
                                      ? 'Saltar tarefa'
                                      : 'Rejeitar tarefa'}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </Collapse>
                </section>
              );
            })}

            {/* Documentos */}
            {data.documents.length > 0 && (
              <section>
                <SectionTitleBar
                  icon={FileText}
                  title="Documentos"
                  meta={`${data.documents.length} ${data.documents.length === 1 ? 'documento' : 'documentos'}`}
                  expanded={openSections.has('docs')}
                  onToggle={() => toggleSection('docs')}
                />
                <Collapse open={openSections.has('docs')}>
                  <ul className="space-y-2">
                    {data.documents.map((doc) => {
                      const rejectOpen = docReject === doc.id;
                      return (
                        <li
                          key={doc.id}
                          className="rounded-card bg-gradient-to-r from-white via-white to-brand-subtle shadow-[0_2px_10px_rgba(15,31,61,0.10)] p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-body text-sm font-medium text-ink">
                                  {doc.documentType}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 font-body text-xs text-ink-faint">
                                <DocumentLink
                                  fileUrl={doc.fileUrl}
                                  className="text-primary hover:underline"
                                />
                                {doc.notes && <span>Nota: {doc.notes}</span>}
                                {doc.rejectionReason && (
                                  <span className="text-danger-ink">
                                    Motivo: {doc.rejectionReason}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                              {canManagePlan &&
                                doc.status === 'PENDING' &&
                                !rejectOpen && (
                                  <div className="flex shrink-0 gap-1">
                                    <Button
                                      size="sm"
                                      intent="ghost"
                                      className="text-brand-dark hover:bg-brand-dark hover:text-white"
                                      disabled={busy}
                                      loading={validateDoc.isPending}
                                      onClick={() =>
                                        validateDoc.mutate({
                                          documentId: doc.id,
                                          status: 'APPROVED',
                                        })
                                      }
                                    >
                                      Aprovar documento
                                    </Button>
                                    <Button
                                      size="sm"
                                      intent="ghost"
                                      className="text-brand-dark hover:bg-brand-dark hover:text-white"
                                      disabled={busy}
                                      onClick={() => {
                                        setDocReason('');
                                        setDocReject(doc.id);
                                      }}
                                    >
                                      Rejeitar documento
                                    </Button>
                                  </div>
                                )}
                              <span className="pr-3 font-body text-xs font-bold text-ink">
                                {DOC_LABEL[doc.status]}
                              </span>
                            </div>
                          </div>

                          {rejectOpen && (
                            <div className="mt-3 border-t border-border pt-3">
                              <Textarea
                                value={docReason}
                                onChange={(e) => setDocReason(e.target.value)}
                                rows={2}
                                className="w-full"
                                placeholder="Motivo da rejeição (opcional)…"
                              />
                              <div className="mt-2 flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  intent="ghost"
                                  disabled={busy}
                                  onClick={() => {
                                    setDocReject(null);
                                    setDocReason('');
                                  }}
                                >
                                  Cancelar
                                </Button>
                                <Button
                                  size="sm"
                                  intent="danger"
                                  loading={validateDoc.isPending}
                                  disabled={busy}
                                  onClick={() =>
                                    validateDoc.mutate({
                                      documentId: doc.id,
                                      status: 'REJECTED',
                                      rejectionReason: docReason,
                                    })
                                  }
                                >
                                  Confirmar rejeição
                                </Button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </Collapse>
              </section>
            )}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
          <div>
            {canManagePlan && data && (
              <Button
                intent="danger"
                onClick={onDelete}
                loading={remove.isPending}
                disabled={busy}
                className="rounded-[14px] !px-[14.4px] !py-[7.2px] !text-[11.2px]"
              >
                <Trash2 size={13} strokeWidth={1.75} aria-hidden />
                Remover plano
              </Button>
            )}
          </div>
          <Button
            size="sm"
            intent="ghost"
            className="mr-3 cursor-pointer hover:bg-transparent hover:text-ink-muted"
            onClick={onClose}
          >
            Fechar
          </Button>
        </div>
      </ModalContent>
      {assigning && (
        <AssignTeamMemberModal
          planId={planId}
          role={assigning.role}
          label={assigning.label}
          hasPerson={assigning.hasPerson}
          onClose={() => setAssigning(null)}
        />
      )}
    </Modal>
  );
}
