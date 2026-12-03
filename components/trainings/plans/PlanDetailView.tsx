// components/trainings/plans/PlanDetailView.tsx
// Detalhe do Plano de Formação — dados + "acompanhar execução" (planeado vs.
// realizado, docs/trainings-detalhado.md pt.2) + formações associadas.

'use client';

import { SlantedCover } from '@/components/ui/SlantedCover';
import { PlanExportMenu } from './PlanExportMenu';
import { useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  Clock,
  Download,
  Plus,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatKz } from '@/lib/format';
import {
  PLAN_PERIOD_LABEL,
  PLAN_STATUS_CFG,
  PRIORITY_CFG,
  STATUS_CFG,
} from '../constants';
import type { TrainingPlan, TrainingPlanExecution } from '../types';
import { PALETTE } from '@/components/onboarding/TemplateCard';
import { EventBadge } from '@/components/events/EventBadges';
import { Metric } from '@/components/events/EventListCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { AddTrainingToPlanModal } from './AddTrainingToPlanModal';
import { NavyPanel } from './NavyPanel';
import { PLAN_TONE, PRIORITY_TONE } from './planTones';
import { STATUS_TONE, TONE_COLOR } from '../trainingTones';
import { parsePickValue } from './MultiPickField';

interface PlanDetailViewProps {
  planId: number;
  onBack: () => void;
}

export function PlanDetailView({ planId, onBack }: PlanDetailViewProps) {
  const confirm = useConfirm();
  const toast = useToast();
  const [showAddTraining, setShowAddTraining] = useState(false);

  const { data: plan, isLoading } = useApiQuery<TrainingPlan>(
    queryKeys.trainingPlans.detail(planId),
    `/training-plans/${planId}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const { data: execution } = useApiQuery<TrainingPlanExecution>(
    queryKeys.trainingPlans.execution(planId),
    `/training-plans/${planId}/execution`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const invalidateKeys = [queryKeys.trainingPlans.all];
  const toastError = (e: Error) =>
    toast({ title: e.message, intent: 'danger' });

  const removeTraining = useApiMutation(
    (trainingId: number) =>
      apiClient.delete(`/training-plans/${planId}/trainings/${trainingId}`),
    {
      invalidateKeys,
      onSuccess: () =>
        toast({ title: 'Formação desassociada.', intent: 'success' }),
      onError: toastError,
    },
  );

  async function onRemoveTraining(id: number, title: string) {
    const ok = await confirm({
      title: `Desassociar "${title}" deste plano?`,
      confirmLabel: 'Desassociar',
    });
    if (ok) removeTraining.mutate(id);
  }

  if (isLoading || !plan) return <Skeleton rows={4} />;

  const palette = PALETTE[Math.abs(plan.id) % PALETTE.length];
  const statusCfg = PLAN_STATUS_CFG[plan.status];
  const priorityCfg = PRIORITY_CFG[plan.priority];
  const trainings = plan.trainings ?? [];

  const rates = execution
    ? Object.values(execution.executionRate).filter(
        (r): r is number => typeof r === 'number',
      )
    : [];
  const overallRate = rates.length
    ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length)
    : null;

  const detailBlocks = [
    { label: 'Objetivos', items: parsePickValue(plan.objectives ?? '') },
    {
      label: 'Necessidades de formação identificadas',
      items: parsePickValue(plan.identifiedNeeds ?? ''),
    },
    {
      label: 'Prioridades estratégicas',
      items: parsePickValue(plan.strategicPriorities ?? ''),
    },
    { label: 'Público-alvo', items: parsePickValue(plan.targetAudience ?? '') },
  ].filter((b) => b.items.length > 0);

  return (
    <div className="space-y-6">
      <Button intent="ghost" size="sm" onClick={onBack}>
        <ArrowLeft size={14} strokeWidth={1.75} />
        Voltar aos planos
      </Button>

      {/* Cabeçalho — desenho de "workshop de inovação.jpeg": cartão claro com
          etiquetas, ícone + título, dados, responsável e acção; a imagem do
          plano a toda a altura, com recorte inclinado. */}
      <div className="relative overflow-hidden rounded-[24px] border border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
        <SlantedCover
          src={plan.imageUrl}
          from={palette[0]}
          to={palette[2]}
          fallback={<ClipboardList size={48} strokeWidth={1.25} />}
        />

        <div className="relative space-y-5 p-6 sm:min-h-[320px] sm:pr-[44%]">
          <div className="flex flex-wrap items-center gap-2">
            <EventBadge color={TONE_COLOR[PLAN_TONE[plan.status]]}>
              {statusCfg.label}
            </EventBadge>
            <EventBadge color={TONE_COLOR[PRIORITY_TONE[plan.priority]]}>
              {priorityCfg.label}
            </EventBadge>
          </div>

          <div className="flex items-center gap-4">
            <div className="min-w-0">
              <h1 className="break-words font-display text-[28px] font-bold leading-tight text-brand">
                {plan.name}
              </h1>
              <p className="mt-0.5 break-words text-base text-brand-muted">
                {plan.code ?? `Plano ${plan.year}`}
              </p>
            </div>
          </div>

          {plan.description && (
            <p className="font-body text-sm leading-relaxed text-ink-muted">
              {plan.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-y-3 divide-x divide-brand-line">
            <Metric icon={CalendarDays}>
              {plan.year} · {PLAN_PERIOD_LABEL[plan.period] ?? plan.period}
            </Metric>
            <Metric icon={Clock}>
              {plan.startDate?.slice(0, 10) ?? '—'} →{' '}
              {plan.endDate?.slice(0, 10) ?? '—'}
            </Metric>
          </div>
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3 text-[15px] text-brand">
            <span>
              {plan.responsible?.fullName ?? '—'}{' '}
              <span className="text-brand-muted">· Responsável</span>
            </span>
            <span>
              {plan.approver?.fullName ?? '—'}{' '}
              <span className="text-brand-muted">· Aprovador</span>
            </span>
          </div>

          {overallRate != null && (
            <div className="border-t border-brand-line pt-4">
              <div className="mb-1 flex justify-between font-body text-xs text-brand-muted">
                <span>Execução do plano</span>
                <span className="font-body font-semibold text-brand">
                  {overallRate}%
                </span>
              </div>
              <ProgressBar value={overallRate} color="#0F1F3D" />
            </div>
          )}
        </div>

        <div className="absolute right-4 top-4 z-20">
          <PlanExportMenu planId={plan.id}>
            <Button
              type="button"
              intent="secondary"
              size="sm"
              aria-label="Exportar plano"
              title="Exportar"
            >
              <Download size={15} strokeWidth={1.75} />
              Exportar
            </Button>
          </PlanExportMenu>
        </div>
      </div>
      {plan.status === 'REJECTED' && plan.rejectionReason && (
        <p className="rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
          Motivo da rejeição: {plan.rejectionReason}
        </p>
      )}

      {/* Detalhes do plano */}
      {detailBlocks.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {detailBlocks.map((b) => (
            <NavyPanel key={b.label} seed={plan.id} title={b.label}>
              <ul className="space-y-2 font-body text-[15px] font-medium text-brand">
                {b.items.map((it) => (
                  <li key={it} className="break-words">
                    {it}
                  </li>
                ))}
              </ul>
            </NavyPanel>
          ))}
        </div>
      )}

      {/* Execução: planeado vs. realizado */}
      {execution && (
        <NavyPanel seed={plan.id} title="Execução — planeado vs. realizado">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <ExecutionStat
              label="Participantes"
              planned={execution.planned.participants}
              realized={execution.realized.participants}
              rate={execution.executionRate.participants}
            />
            <ExecutionStat
              label="Horas"
              planned={execution.planned.hours}
              realized={execution.realized.hours}
              rate={execution.executionRate.hours}
            />
            <ExecutionStat
              label="Orçamento"
              planned={execution.planned.budget}
              realized={execution.realized.budget}
              rate={execution.executionRate.budget}
              money
            />
            <ExecutionStat
              label="Formações concluídas"
              planned={execution.planned.trainingsCount}
              realized={execution.realized.completedTrainings}
              rate={execution.executionRate.trainings}
            />
          </div>
        </NavyPanel>
      )}

      {/* Formações previstas */}
      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between bg-brand-dark px-4 py-3">
          <span className="font-body text-xs font-medium uppercase tracking-wide text-white">
            Formações previstas
          </span>
          <div className="flex gap-2">
            <PlanExportMenu planId={plan.id}>
              <Button
                type="button"
                intent="ghost"
                size="sm"
                className="!text-white"
              >
                Exportar
              </Button>
            </PlanExportMenu>
            <Button
              size="sm"
              className="border border-white/40 hover:!bg-surface hover:!text-brand"
              onClick={() => setShowAddTraining(true)}
            >
              <Plus size={14} strokeWidth={1.75} />
              Adicionar formação
            </Button>
          </div>
        </div>
        {trainings.length === 0 ? (
          <EmptyState
            className="border-0"
            title="Sem formações associadas"
            description="Associa formações já criadas na Gestão a este plano."
          />
        ) : (
          <div className="divide-y divide-border">
            {trainings.map((t) => (
              <div
                key={t.id}
                className="flex flex-wrap items-center gap-3 px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-ink">
                    {t.title}
                  </div>
                  <div className="text-xs text-ink-faint">
                    {t._count.participants} participantes ·{' '}
                    {t.workloadHours ?? 0}h
                  </div>
                </div>
                <EventBadge color={TONE_COLOR[STATUS_TONE[t.status]]}>
                  {STATUS_CFG[t.status].label}
                </EventBadge>
                <Button
                  intent="danger"
                  size="sm"
                  onClick={() => onRemoveTraining(t.id, t.title)}
                  disabled={
                    removeTraining.isPending &&
                    removeTraining.variables === t.id
                  }
                  loading={
                    removeTraining.isPending &&
                    removeTraining.variables === t.id
                  }
                >
                  Desassociar
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {showAddTraining && (
        <AddTrainingToPlanModal
          planId={planId}
          onClose={() => setShowAddTraining(false)}
        />
      )}
    </div>
  );
}

interface ExecutionStatProps {
  label: string;
  planned: number;
  realized: number;
  rate: number | null;
  money?: boolean;
}

function ExecutionStat({
  label,
  planned,
  realized,
  rate,
  money,
}: ExecutionStatProps) {
  const fmt = (v: number) => (money ? formatKz(v) : v.toLocaleString('pt-PT'));
  return (
    <div>
      <div className="font-body text-[15px] font-medium text-brand-muted">
        {label}
      </div>
      <div className="font-body text-lg font-bold text-brand">
        {fmt(realized)}
        <span className="text-[15px] font-medium text-brand-muted">
          {' '}
          / {fmt(planned)}
        </span>
      </div>
      {rate !== null && (
        <div
          className={`text-xs ${rate >= 100 ? 'text-success-ink' : 'text-brand-muted'}`}
        >
          {rate}% executado
        </div>
      )}
    </div>
  );
}
