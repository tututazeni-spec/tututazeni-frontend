// components/development-plans/DetailView.tsx
// Vista de detalhe do PDI: header, progresso geral e tabs de
// acções/metas/checkpoints. Extraído de
// app/(platform)/development-plans/page.tsx.

'use client';

import { SlantedCover } from '@/components/ui/SlantedCover';
import { useState } from 'react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  MapPin,
  Paperclip,
  Plus,
  Target,
  TriangleAlert,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { reportError } from '@/lib/errorReporting';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { cn } from '@/lib/cn';
import { EventBadge } from '@/components/events/EventBadges';
import { AlertCard } from '@/components/ui/AlertCard';
import { Avatar } from '@/components/ui/Avatar';
import { PeriodPills } from '@/components/ui/Pills';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { GanttChart, type GanttRow } from '@/components/ui/charts/GanttChart';
import { formatDate as fmtDate } from '@/lib/format';
import {
  ACTION_STATUS,
  FINAL_RESULT_CFG,
  GAP_PRIORITY_CFG,
  NEXT_STEPS_CFG,
  ORIGIN_CFG,
  OVERALL_RESULT_CFG,
  PRIORITY_ON_DARK_CFG,
  STATUS_ON_DARK_CFG,
} from './constants';
import { planPalette } from './PlanCard';
import {
  AddActionModal,
  AddCheckpointModal,
  CompleteCheckpointModal,
  AddGoalModal,
  DecidePlanModal,
} from './PlanItemModals';
import { Metric } from '@/components/events/EventListCard';
import { isOverdue } from './utils';
import type { Action, Plan } from './types';
import { EmptyState } from '@/components/ui/EmptyState';

const MS_PER_DAY = 86_400_000;

// Cada linha do texto (opções escolhidas da lista ou escritas à mão) vira
// uma informação do cartão.
function textLines(text?: string | null): string[] {
  return (text ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

// A descrição das acções vem como um único texto "Objetivo: … Indicador de
// sucesso: … Formação recomendada: …". Separa-o em pares rótulo/valor para
// poder ser lido por linhas; sem rótulos conhecidos devolve null (texto simples).
const DESCRIPTION_LABELS = [
  'Objetivo',
  'Objectivo',
  'Indicador de sucesso',
  'Formação recomendada',
];

function parseActionDescription(
  text: string,
): Array<{ label: string; value: string }> | null {
  const re = new RegExp(`(${DESCRIPTION_LABELS.join('|')})\\s*:\\s*`, 'g');
  const matches = [...text.matchAll(re)];
  if (matches.length === 0) return null;
  const rows: Array<{ label: string; value: string }> = [];
  // Texto livre escrito antes das linhas rotuladas.
  const lead = text.slice(0, matches[0].index ?? 0).trim();
  if (lead) rows.push({ label: 'Descrição', value: lead });
  matches.forEach((m, i) => {
    const start = (m.index ?? 0) + m[0].length;
    const end = matches[i + 1]?.index ?? text.length;
    const value = text.slice(start, end).trim();
    if (value) rows.push({ label: m[1], value });
  });
  return rows.length > 0 ? rows : null;
}

function dayOffset(dateStr: string, referenceStr: string): number {
  return Math.round(
    (new Date(dateStr).getTime() - new Date(referenceStr).getTime()) /
      MS_PER_DAY,
  );
}

// Não há uma data de início por acção (só `dueDate`) — o cronograma usa o
// início do próprio plano como início de todas as barras, mostrando "tempo
// disponível até ao prazo" a partir do arranque do PDI, não uma janela de
// execução real da acção.
function actionsToGanttRows(
  actions: Action[],
  planStartDate: string | null,
): GanttRow[] {
  if (!planStartDate) return [];
  return actions
    .filter((a) => a.dueDate != null)
    .map((a) => {
      const end = Math.max(0, dayOffset(a.dueDate as string, planStartDate));
      let status: GanttRow['status'];
      if (a.status === 'COMPLETED') status = 'done';
      else if (a.status === 'CANCELLED') status = 'pending';
      else if (isOverdue(a.dueDate, a.status)) status = 'overdue';
      else status = 'current';
      return {
        label: a.title,
        start: 0,
        end,
        status,
        detail: `${ACTION_STATUS[a.status].label} · ${a.progress}%`,
      };
    });
}

interface DetailViewProps {
  planId: number;
  onBack: () => void;
}

const TABS = [
  { id: 'goals', label: 'Metas', Icon: Target },
  { id: 'actions', label: 'Acções', Icon: CheckCircle2 },
  { id: 'checkpoints', label: 'Checkpoints', Icon: MapPin },
  { id: 'diagnosis', label: 'Diagnóstico', Icon: FileText },
] as const;

interface DiagnosisRow {
  value: string;
  label: string;
}

interface DiagnosisCardProps {
  palette: readonly string[];
  title: string;
  badge?: React.ReactNode;
  rows: DiagnosisRow[];
}

// Cartão claro do separador Diagnóstico (sem ícones): título azul-marinho,
// etiqueta opcional e linhas com valor + legenda.
function DiagnosisCard({
  palette,
  title,
  badge,
  rows,
}: DiagnosisCardProps) {
  return (
    <section className="overflow-hidden rounded-[24px] border border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
      <div className="flex flex-wrap items-center gap-4 px-6 pt-6">
        <h3 className="min-w-0 flex-1 break-words font-display text-xl font-bold text-black">
          {title}
        </h3>
        {badge}
      </div>
      {rows.length > 0 && (
        <div className="mt-4 divide-y divide-brand-line border-t border-brand-line">
          {rows.map((r, i) => (
            <div key={i} className="flex items-center gap-3 px-6 py-3.5">
              <div className="min-w-0">
                <div className="break-words font-body text-[15px] font-medium text-black">
                  {r.value}
                </div>
                {r.label && (
                  <div className="break-words font-body text-xs text-black">
                    {r.label}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {rows.length === 0 && <div className="pb-6" />}
    </section>
  );
}

export function DetailView({ planId, onBack }: DetailViewProps) {
  const notify = useToast();
  const { data: me } = useCurrentUser();
  const role = useCurrentRole();
  const confirm = useConfirm();
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null);
  const [updatingAction, setUpdatingAction] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<
    'actions' | 'goals' | 'checkpoints' | 'diagnosis'
  >('actions');
  const [completeCp, setCompleteCp] = useState<{
    id: number;
    title: string;
  } | null>(null);
  const [addModal, setAddModal] = useState<
    'action' | 'goal' | 'checkpoint' | null
  >(null);

  const {
    data: plan,
    isLoading: loading,
    refetch,
  } = useApiQuery<Plan>(
    queryKeys.developmentPlans.detail(planId),
    `/development-plans/${planId}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const handleCompleteAction = async (actionId: number, xpReward: number) => {
    setUpdatingAction(actionId);
    try {
      await apiClient.put(`/development-plans/actions/${actionId}`, {
        status: 'COMPLETED',
        progress: 100,
      });
      await refetch();
    } catch (e) {
      reportError(e, {
        source: 'DevelopmentPlanDetailView.handleCompleteAction',
      });
      notify({
        title: e instanceof Error ? e.message : String(e),
        intent: 'danger',
      });
    } finally {
      setUpdatingAction(null);
    }
  };

  const handleSubmit = async () => {
    try {
      await apiClient.patch(`/development-plans/${planId}/submit`, {});
      await refetch();
    } catch (e) {
      reportError(e, { source: 'DevelopmentPlanDetailView.handleSubmit' });
      notify({
        title: e instanceof Error ? e.message : String(e),
        intent: 'danger',
      });
    }
  };

  // Cancelar o PDI (estado CANCELLED); só ADMIN/RH.
  const handleCancel = async () => {
    const ok = await confirm({
      title: 'Cancelar PDI',
      message: `Cancelar "${plan?.name}"? O plano deixa de ser editável.`,
      confirmLabel: 'Cancelar PDI',
      destructive: true,
    });
    if (!ok) return;
    try {
      await apiClient.patch(`/development-plans/${planId}/cancel`, {});
      await refetch();
      notify({ title: 'PDI cancelado', intent: 'success' });
    } catch (e) {
      reportError(e, { source: 'DevelopmentPlanDetailView.handleCancel' });
      notify({
        title: e instanceof Error ? e.message : String(e),
        intent: 'danger',
      });
    }
  };

  if (loading || !plan) return <Skeleton rows={5} />;

  const isAdminRh = role === 'ADMIN' || role === 'RH';
  // O backend só deixa decidir ADMIN/RH ou o gestor designado do plano.
  const canDecide =
    plan.status === 'PENDING_APPROVAL' &&
    (isAdminRh || (role === 'GESTOR' && plan.manager?.id === me?.id));
  const canCancel =
    isAdminRh && (plan.status === 'PENDING_APPROVAL' || plan.status === 'DRAFT');

  // Só em rascunho: depois de submetido/publicado o plano deixa de aceitar itens novos.
  const canAddItems = plan.status === 'DRAFT';
  const pct = plan.actionProgress ?? plan.overallProgress;
  // Mesma cor-base do PDI; cada cartão do diagnóstico avança na paleta.
  const hasDiagnosis =
    !!plan.origin ||
    !!plan.strengths ||
    !!plan.developmentNeeds ||
    !!plan.originJustification ||
    (plan.competencyGaps?.length ?? 0) > 0;
  const palette = planPalette(plan);
  const diagSeed = Math.abs((plan.user?.id ?? 0) * 3 + plan.id);

  return (
    <div>
      <Button intent="ghost" size="sm" onClick={onBack} className="mb-5">
        <ArrowLeft size={14} strokeWidth={1.75} />
        Voltar
      </Button>

      {/* Header — desenho de "workshop de inovação.jpeg": cartão claro com
          etiquetas, ícone + título, dados, gestor e acção; a imagem do PDI
          a toda a altura, com recorte inclinado. */}
      <div className="relative mb-5 overflow-hidden rounded-[24px] border border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
        <SlantedCover
          src="/images/PDIS.jpeg"
          tint={palette[0]}
          imagePosition="30% center"
          from={palette[0]}
          to={palette[2]}
          fallback={<Target size={48} strokeWidth={1.25} />}
        />

        <div className="relative space-y-5 p-6 sm:min-h-[320px] sm:pr-[44%]">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              value={plan.status}
              map={STATUS_ON_DARK_CFG}
              variant="pill"
            />
            <StatusBadge
              value={plan.priority}
              map={PRIORITY_ON_DARK_CFG}
              variant="pill"
            />
            {plan.period && (
              <span className="font-body text-xs font-semibold text-black">
                {plan.period}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <h1 className="break-words font-display text-[28px] font-bold leading-tight text-black">
                {plan.name}
              </h1>
              {plan.user && (
                <p className="mt-0.5 break-words text-base text-black">
                  {plan.user.fullName}
                </p>
              )}
            </div>
          </div>

          <p className="whitespace-pre-line font-body text-sm leading-relaxed text-black">
            {plan.goal}
          </p>

          <div className="flex flex-wrap items-center gap-y-3 divide-x divide-brand-line [&>div]:!text-black">
            <Metric icon={Calendar} iconClassName="text-black">
              Início: {fmtDate(plan.startDate)}
            </Metric>
            <Metric icon={Calendar} iconClassName="text-black">
              Fim: {fmtDate(plan.endDate)}
            </Metric>
            <Metric icon={ClipboardList} iconClassName="text-black">
              {plan._count.actions} Acções
            </Metric>
            <Metric icon={Target} iconClassName="text-black">
              {plan._count.goals} Metas
            </Metric>
          </div>

          <div className="border-t border-brand-line pt-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              {plan.manager ? (
                <span className="inline-flex items-center gap-3 text-[15px] text-black">
                  <Avatar
                    name={plan.manager.fullName}
                    url={plan.manager.avatarUrl ?? undefined}
                    size="sm"
                  />
                  Gestor: {plan.manager.fullName}
                </span>
              ) : (
                <span />
              )}
              <div className="flex flex-wrap items-center gap-2">
                {plan.status === 'DRAFT' && (
                  <Button size="sm" onClick={handleSubmit}>
                    Submeter para aprovação
                    <ArrowRight size={14} strokeWidth={1.75} />
                  </Button>
                )}
                {canDecide && (
                  <>
                    <Button
                      size="sm"
                      intent="success"
                      onClick={() => setDecision('approve')}
                    >
                      Aprovar
                    </Button>
                    <Button
                      size="sm"
                      intent="ghost"
                      className="hover:!bg-danger hover:!text-white"
                      onClick={() => setDecision('reject')}
                    >
                      Rejeitar
                    </Button>
                  </>
                )}
                {canCancel && (
                  <Button
                    size="sm"
                    intent="ghost"
                    className="hover:!bg-[#EA6A12] hover:!text-white"
                    onClick={handleCancel}
                  >
                    Cancelar
                  </Button>
                )}
              </div>
            </div>
            <div className="mt-4">
              <div className="mb-1 flex justify-between font-body text-xs text-black">
                <span>Progresso geral</span>
                <span className="font-body font-semibold text-black">
                  {pct}%
                </span>
              </div>
              <ProgressBar value={pct} color="#0F1F3D" />
            </div>
          </div>
        </div>
      </div>

      {/* Fecho do PDI (secção 19-20) — só depois de concluído */}
      {(plan.finalResult || plan.overallResult || plan.nextSteps) && (
        <Card className="mb-5">
          <CardBody>
            <div className="mb-3 font-body text-sm font-semibold text-ink">
              Avaliação final
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              {plan.finalResult && (
                <span className="rounded-full bg-info-subtle px-2.5 py-1 font-body text-xs text-info-ink">
                  {FINAL_RESULT_CFG[plan.finalResult]}
                </span>
              )}
              {plan.overallResult && (
                <span className="rounded-full bg-success-subtle px-2.5 py-1 font-body text-xs text-success-ink">
                  {OVERALL_RESULT_CFG[plan.overallResult]}
                </span>
              )}
              {plan.nextSteps && (
                <span className="rounded-full bg-surface-sunken px-2.5 py-1 font-body text-xs text-ink-muted">
                  Próximo passo: {NEXT_STEPS_CFG[plan.nextSteps]}
                </span>
              )}
            </div>
            <div className="space-y-1.5 font-body text-sm text-ink-muted">
              {plan.employeeComment && (
                <p>Colaborador: {plan.employeeComment}</p>
              )}
              {plan.managerComment && <p>Gestor: {plan.managerComment}</p>}
              {plan.rhComment && <p>RH: {plan.rhComment}</p>}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Tabs */}
      <PeriodPills
        label="Secções do plano"
        className="mb-5"
        idleClassName="border-brand text-brand"
        options={TABS.map((t) => ({ value: t.id, label: t.label }))}
        value={activeTab}
        onChange={setActiveTab}
      />

      {/* Actions */}
      {activeTab === 'actions' && (
        <div className="space-y-6">
          {canAddItems && (
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setAddModal('action')}>
                <Plus size={14} strokeWidth={1.75} />
                Adicionar acção
              </Button>
            </div>
          )}
          {plan.actions &&
            plan.actions.length > 0 &&
            actionsToGanttRows(plan.actions, plan.startDate).length > 0 && (
              <GanttChart
                rows={actionsToGanttRows(plan.actions, plan.startDate)}
                todayValue={
                  plan.startDate
                    ? Math.max(
                        0,
                        dayOffset(new Date().toISOString(), plan.startDate),
                      )
                    : undefined
                }
                unitLabel="dias desde o início do PDI"
              />
            )}
          <div className="space-y-3">
            {plan.actions?.map((action) => {
              const statusCfg = ACTION_STATUS[action.status];
              const overdue = isOverdue(action.dueDate, action.status);
              return (
                <Card key={action.id}>
                  <CardBody>
                    <div className="flex items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start gap-2">
                          <span
                            className={cn(
                              'mt-0.5 flex shrink-0 items-center',
                              statusCfg.cls,
                            )}
                          >
                            <statusCfg.icon size={18} strokeWidth={1.75} />
                          </span>
                          <span
                            className={cn(
                              'font-body text-base font-semibold leading-snug text-black',
                              action.status === 'COMPLETED' && 'line-through',
                            )}
                          >
                            {action.title}
                          </span>
                          {action.mandatory && (
                            <span className="mt-0.5 shrink-0 rounded-full border border-[#0F1F3D] px-2 py-0.5 font-body text-[11px] font-semibold text-black">
                              Obrigatória
                            </span>
                          )}
                        </div>
                        {action.description &&
                          (() => {
                            const rows = parseActionDescription(
                              action.description,
                            );
                            return rows ? (
                              <dl className="mt-3 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 border-l-2 border-[#0F1F3D]/20 pl-3 font-body text-sm">
                                {rows.map((row) => (
                                  <div key={row.label} className="contents">
                                    <dt className="font-semibold text-[#0F1F3D]">
                                      {row.label}
                                    </dt>
                                    <dd className="text-black">{row.value}</dd>
                                  </div>
                                ))}
                              </dl>
                            ) : (
                              <p className="mt-3 font-body text-sm text-black">
                                {action.description}
                              </p>
                            );
                          })()}
                        <div className="mt-3 flex flex-wrap items-center gap-2 font-body text-xs text-black">
                          {action.goal && (
                            <span className="flex items-center gap-1">
                              <Target size={14} strokeWidth={1.75} />
                              Meta: {action.goal.title}
                            </span>
                          )}
                          {action.workloadHours && (
                            <span className="flex items-center gap-1">
                              <Clock size={14} strokeWidth={1.75} />
                              {action.workloadHours}h
                            </span>
                          )}
                          {action.dueDate && (
                            <span className="flex items-center gap-1">
                              <Calendar size={14} strokeWidth={1.75} />
                              {fmtDate(action.dueDate)}
                            </span>
                          )}
                          {action.evidence && action.evidence.length > 0 && (
                            <span className="flex items-center gap-1">
                              <Paperclip size={14} strokeWidth={1.75} />
                              {action.evidence.length} evidência(s)
                            </span>
                          )}
                        </div>
                        {action.status !== 'COMPLETED' && (
                          <div className="mt-2">
                            <ProgressBar
                              value={action.progress}
                              color="#0F1F3D"
                            />
                          </div>
                        )}
                      </div>
                      {action.status !== 'COMPLETED' &&
                        action.status !== 'CANCELLED' && (
                          <Button
                            size="sm"
                            intent="success"
                            loading={updatingAction === action.id}
                            onClick={() =>
                              handleCompleteAction(action.id, action.xpReward)
                            }
                            className="flex-shrink-0"
                          >
                            Concluir
                          </Button>
                        )}
                    </div>
                    {overdue && (
                      <AlertCard
                        solid
                        compact
                        variant="danger"
                        title="Acção atrasada"
                        message={`O prazo terminou em ${fmtDate(action.dueDate)}`}
                        className="mt-3 w-fit max-w-full !py-1.5 shadow-none"
                      />
                    )}
                  </CardBody>
                </Card>
              );
            })}
            {(!plan.actions || plan.actions.length === 0) && (
              <EmptyState variant="inline" title="Sem acções adicionadas" />
            )}
          </div>
        </div>
      )}

      {/* Goals */}
      {activeTab === 'goals' && (
        <div className="space-y-3">
          {canAddItems && (
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setAddModal('goal')}>
                <Plus size={14} strokeWidth={1.75} />
                Adicionar meta
              </Button>
            </div>
          )}
          {plan.goals?.map((goal) => (
<Card key={goal.id}>
              <CardBody>
                <div className="flex items-start gap-2">
                  <span
                    className={cn(
                      'font-body text-base font-semibold leading-snug text-black',
                      goal.progress >= 100 && 'line-through',
                    )}
                  >
                    {goal.title}
                  </span>
                </div>
                {goal.description && (
                  <p className="mt-3 font-body text-sm text-black">
                    {goal.description}
                  </p>
                )}
                <dl className="mt-3 grid grid-cols-[max-content_1fr] items-center gap-x-4 gap-y-2 border-l-2 border-[#0F1F3D]/20 pl-3 font-body text-sm">
                  {goal.successIndicator && (
                    <>
                      <dt className="font-semibold text-black">
                        Indicadores de sucesso
                      </dt>
                      <dd className="text-black">
                        {goal.successIndicator
                          .split(';')
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .map((s) => (
                            <div key={s}>{s}</div>
                          ))}
                      </dd>
                    </>
                  )}
                  {goal.dueDate && (
                    <>
                      <dt className="font-semibold text-black">Prazo</dt>
                      <dd className="text-black">{fmtDate(goal.dueDate)}</dd>
                    </>
                  )}
                  {(goal.actions?.length ?? 0) > 0 && (
                    <>
                      <dt className="font-semibold text-black">Acções</dt>
                      <dd className="text-black">
                        {goal.actions?.filter((a) => a.status === 'COMPLETED').length}
                        /{goal.actions?.length}{' '}
                        {goal.actions?.length === 1 ? 'concluída' : 'concluídas'}
                      </dd>
                    </>
                  )}
                  {goal.careerGoal && (
                    <>
                      <dt className="font-semibold text-black">
                        Meta de carreira
                      </dt>
                      <dd className="text-black">
                        {goal.careerGoal.title} ({goal.careerGoal.progress}%)
                      </dd>
                    </>
                  )}
                  <dt className="font-semibold text-black">Progresso</dt>
                  <dd className="flex items-center gap-3">
                    <div className="flex-1">
                      <ProgressBar value={goal.progress} color="#0F1F3D" />
                    </div>
                    <span className="w-10 text-right font-semibold text-black">
                      {goal.progress}%
                    </span>
                  </dd>
                </dl>
                {goal.dueDate &&
                  goal.progress < 100 &&
                  isOverdue(
                    goal.dueDate,
                    goal.completedAt ? 'COMPLETED' : 'ACTIVE',
                  ) && (
                    <AlertCard
                      solid
                      compact
                      variant="danger"
                      title="Meta atrasada"
                      message={`O prazo terminou em ${fmtDate(goal.dueDate)}`}
                      className="mt-3 w-fit max-w-full !py-1.5 shadow-none"
                    />
                  )}
              </CardBody>
            </Card>
          ))}
          {(!plan.goals || plan.goals.length === 0) && (
            <EmptyState variant="inline" title="Sem metas adicionadas" />
          )}
        </div>
      )}

      {/* Checkpoints */}
      {activeTab === 'checkpoints' && (
        <div className="space-y-3">
          {canAddItems && (
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setAddModal('checkpoint')}>
                <Plus size={14} strokeWidth={1.75} />
                Agendar checkpoint
              </Button>
            </div>
          )}
          {plan.checkpoints?.map((cp) => {
            const done = cp.status === 'COMPLETED';
            const overdueCp = !done && isOverdue(cp.scheduledAt, 'ACTIVE');
            return (
              <Card key={cp.id}>
                <CardBody>
                  <div className="flex items-start gap-2">
                    <span
                      className={cn(
                        'font-body text-base font-semibold leading-snug text-black',
                        done && 'line-through',
                      )}
                    >
                      {cp.title}
                    </span>
                    {!done && (
                      <Button
                        size="sm"
                        intent="success"
                        className="ml-auto shrink-0"
                        onClick={() =>
                          setCompleteCp({ id: cp.id, title: cp.title })
                        }
                      >
                        Registar realização
                      </Button>
                    )}
                  </div>
                  {cp.description && (
                    <p className="mt-3 font-body text-sm text-black">
                      {cp.description}
                    </p>
                  )}
                  <dl className="mt-3 grid grid-cols-[max-content_1fr] items-center gap-x-4 gap-y-2 border-l-2 border-[#0F1F3D]/20 pl-3 font-body text-sm">
                    {cp.goal && (
                      <>
                        <dt className="font-semibold text-black">Meta</dt>
                        <dd className="text-black">{cp.goal.title}</dd>
                      </>
                    )}
                    <dt className="font-semibold text-black">Data</dt>
                    <dd className="text-black">{fmtDate(cp.scheduledAt)}</dd>
                    {cp.completedAt && (
                      <>
                        <dt className="font-semibold text-black">Realizado em</dt>
                        <dd className="text-black">{fmtDate(cp.completedAt)}</dd>
                      </>
                    )}
                    {cp.selfScore && (
                      <>
                        <dt className="font-semibold text-black">
                          Autoavaliação
                        </dt>
                        <dd className="text-black">{cp.selfScore}/5</dd>
                      </>
                    )}
                    {cp.notes && (
                      <>
                        <dt className="font-semibold text-black">Notas</dt>
                        <dd className="whitespace-pre-line text-black">
                          {cp.notes}
                        </dd>
                      </>
                    )}
                    <dt className="font-semibold text-black">Estado</dt>
                    <dd>
                      <StatusBadge
                        value={done ? 'COMPLETED' : 'PENDING'}
                        map={{
                          COMPLETED: {
                            label: 'Concluído',
                            cls: 'bg-[#12A150] text-white',
                          },
                          PENDING: {
                            label: 'Pendente',
                            cls: 'bg-[#EA6A12] text-white',
                          },
                        }}
                      />
                    </dd>
                  </dl>
                  {overdueCp && (
                    <AlertCard
                      solid
                      compact
                      variant="danger"
                      title="Checkpoint atrasado"
                      message={`A data era ${fmtDate(cp.scheduledAt)}`}
                      className="mt-3 w-fit max-w-full !py-1.5 shadow-none"
                    />
                  )}
                </CardBody>
              </Card>
            );
          })}
          {(!plan.checkpoints || plan.checkpoints.length === 0) && (
            <EmptyState variant="inline" title="Sem checkpoints agendados" />
          )}
        </div>
      )}

      {/* Diagnóstico (origem, pontos fortes/necessidades, competências, carreira)
          — cartões claros, o mesmo desenho do cartão principal do PDI
          (workshop de inovação.jpeg). */}
      {activeTab === 'diagnosis' && (
        <div className="space-y-4">
          {hasDiagnosis && (
            <DiagnosisCard
              palette={palette}
              title="Diagnóstico"
              badge={
                plan.origin ? (
                  <EventBadge color="#1267B8">
                    {ORIGIN_CFG[plan.origin]}
                  </EventBadge>
                ) : undefined
              }
              rows={[
                ...textLines(plan.originJustification).map((l) => ({
                  value: l,
                  label: 'Justificação',
                })),
                ...textLines(plan.strengths).map((l) => ({
                  value: l,
                  label: 'Ponto forte',
                })),
                ...textLines(plan.developmentNeeds).map((l) => ({
                  value: l,
                  label: 'Necessidade de desenvolvimento',
                })),
                ...(plan.competencyGaps ?? []).map((g) => ({
                  value: g.competency?.name ?? `Competência #${g.competencyId}`,
                  label: `Nível ${g.currentLevel ?? '—'} → ${g.targetLevel ?? '—'} · ${GAP_PRIORITY_CFG[g.priority]}`,
                })),
              ]}
            />
          )}
          {plan.careerPlan && (
            <DiagnosisCard
              palette={palette}
              title="Objectivo de carreira associado"
              rows={[
                {
                  value: plan.careerPlan.title,
                  label:
                    plan.careerPlan.currentRole && plan.careerPlan.targetRole
                      ? `${plan.careerPlan.currentRole.name} → ${plan.careerPlan.targetRole.name}`
                      : '',
                },
                ...(plan.careerReadinessPercent != null
                  ? [
                      {
                        value: `${plan.careerReadinessPercent}%`,
                        label: 'Prontidão actual',
                      },
                    ]
                  : []),
              ]}
            />
          )}
          {!hasDiagnosis && !plan.careerPlan && (
            <div className="rounded-card border border-dashed border-border-strong py-6 text-center font-body text-sm text-ink-faint">
              Sem diagnóstico registado.
            </div>
          )}
        </div>
      )}

      {addModal === 'action' && (
        <AddActionModal
          planId={planId}
          goals={plan.goals ?? []}
          onClose={() => setAddModal(null)}
          onSuccess={() => void refetch()}
        />
      )}
      {addModal === 'goal' && (
        <AddGoalModal
          planId={planId}
          showCareerGoals={me?.id === plan.user?.id}
          onClose={() => setAddModal(null)}
          onSuccess={() => void refetch()}
        />
      )}
      {decision && (
        <DecidePlanModal
          planId={planId}
          planName={plan.name}
          decision={decision}
          onClose={() => setDecision(null)}
          onSuccess={() => void refetch()}
        />
      )}
      {completeCp && (
        <CompleteCheckpointModal
          planId={plan.id}
          checkpoint={completeCp}
          onClose={() => setCompleteCp(null)}
          onSuccess={() => void refetch()}
        />
      )}

      {addModal === 'checkpoint' && (
        <AddCheckpointModal
          planId={planId}
          goals={plan.goals ?? []}
          onClose={() => setAddModal(null)}
          onSuccess={() => void refetch()}
        />
      )}
    </div>
  );
}
