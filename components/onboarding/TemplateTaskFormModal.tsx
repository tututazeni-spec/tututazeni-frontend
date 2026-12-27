// components/onboarding/TemplateTaskFormModal.tsx
// Modal único de criação e edição de tarefas de um template de onboarding,
// aberto a partir do TemplateDetailModal ("+ Adicionar tarefa" por fase e
// "Editar" por tarefa). Só ADMIN/RH — mesmo RBAC de @Roles(ADMIN, RH) em
// onboarding.controller.ts (POST /onboarding/templates/tasks e
// PUT /onboarding/templates/tasks/:taskId).
//
// A tarefa completa já vem no detalhe do template (GET /onboarding/
// templates/:id), por isso em modo edição os campos arrancam com o objecto
// `task` recebido — sem novo fetch. Em modo criação, `defaultPhase`
// pré-selecciona a fase do botão premido e `nextSeq` fixa a ordem no fim
// da lista (o campo `seq` do DTO é obrigatório mas não faz sentido expô-lo).
//
// Campos fora do âmbito v1 (dependsOn, courseId, processId) não são
// enviados; ficam nos valores por defeito do backend.

'use client';

import { useFormState } from '@/hooks/useFormState';
import { AlertCircle } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';
import {
  CATEGORY_CFG,
  PHASE_LABELS,
  PHASE_ORDER,
  RESPONSIBLE_LABELS,
  TASK_TYPE_LABELS,
} from './constants';
import type {
  ResponsibleRole,
  TaskCategory,
  TaskPhase,
  TaskType,
  TemplateTask,
} from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

export interface TemplateTaskFormModalProps {
  templateId: number;
  /** null → criar; tarefa → editar. */
  task: TemplateTask | null;
  /** Fase pré-seleccionada ao criar (botão "+ Adicionar tarefa" da fase). */
  defaultPhase: TaskPhase;
  /** seq a atribuir ao criar (fim da lista). */
  nextSeq: number;
  onClose: () => void;
  onSuccess: () => void;
}

const CATEGORY_ITEMS = Object.entries(CATEGORY_CFG).map(([value, cfg]) => ({
  value,
  label: cfg.label,
}));
const TYPE_ITEMS = Object.entries(TASK_TYPE_LABELS).map(([value, label]) => ({
  value,
  label,
}));
const RESPONSIBLE_ITEMS = Object.entries(RESPONSIBLE_LABELS).map(
  ([value, label]) => ({ value, label }),
);
const PHASE_ITEMS = PHASE_ORDER.map((value) => ({
  value,
  label: PHASE_LABELS[value],
}));

interface TemplateTaskFormModalFormValues {
  title: string;
  description: string;
  category: TaskCategory | '';
  type: TaskType;
  phase: TaskPhase;
  responsible: ResponsibleRole;
  dueDayOffset: string;
  xpReward: string;
  requiresApproval: boolean;
  requiresEvidence: boolean;
  isMandatory: boolean;
  submitError: string;
}

const TEMPLATE_TASK_FORM_MODAL_STEPS = [
  'Tarefa',
  'Atribuição e prazo',
] as const;

export function TemplateTaskFormModal({
  templateId,
  task,
  defaultPhase,
  nextSeq,
  onClose,
  onSuccess,
}: TemplateTaskFormModalProps) {
  const editing = task != null;

  const { values: formValues, set: setField } =
    useFormState<TemplateTaskFormModalFormValues>({
      title: task?.title ?? '',
      description: task?.description ?? '',
      category: task?.category ?? '',
      type: task?.type ?? 'TASK',
      phase: task?.phase ?? defaultPhase,
      responsible: task?.responsible ?? 'SELF',
      dueDayOffset: task?.dueDayOffset != null ? String(task.dueDayOffset) : '',
      xpReward: String(task?.xpReward ?? 10),
      requiresApproval: task?.requiresApproval ?? false,
      requiresEvidence: task?.requiresEvidence ?? false,
      isMandatory: task?.isMandatory ?? true,
      submitError: '',
    });
  const {
    title,
    description,
    category,
    type,
    phase,
    responsible,
    dueDayOffset,
    xpReward,
    requiresApproval,
    requiresEvidence,
    isMandatory,
    submitError,
  } = formValues;

  const canSubmit = title.trim().length > 0 && category.length > 0;

  const save = useApiMutation(
    (body: Record<string, unknown>) =>
      editing
        ? apiClient.put(`/onboarding/templates/tasks/${task.id}`, body)
        : apiClient.post('/onboarding/templates/tasks', body),
    {
      invalidateKeys: [
        queryKeys.onboarding.all,
        queryKeys.onboarding.template(templateId),
      ],
      onSuccess: () => {
        onSuccess();
        onClose();
      },
      onError: (e) =>
        setField(
          'submitError',
          e.message || 'Erro ao guardar a tarefa. Tente novamente.',
        ),
    },
  );
  const loading = save.isPending;

  const handleSubmit = () => {
    if (!canSubmit || loading) return;
    setField('submitError', '');
    const xp = Number(xpReward);
    const body: Record<string, unknown> = {
      title: title.trim(),
      description: description.trim(),
      category,
      type,
      phase,
      responsible,
      xpReward: Number.isFinite(xp) && xp >= 0 ? Math.trunc(xp) : 0,
      requiresApproval,
      requiresEvidence,
      isMandatory,
      dueDayOffset:
        dueDayOffset.trim() === '' ? null : Math.trunc(Number(dueDayOffset)),
    };
    if (!editing) {
      body.templateId = templateId;
      body.seq = nextSeq;
    }
    save.mutate(body);
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !title.trim()) return 'Indique o título.';
    return '';
  };
  const stepper = useStepper(TEMPLATE_TASK_FORM_MODAL_STEPS, validateStep);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={editing ? 'Editar tarefa' : 'Nova tarefa'}
        description={
          editing
            ? 'Actualiza a tarefa do template. Aplica-se aos planos criados a partir daqui.'
            : 'Adiciona uma tarefa a esta fase do template.'
        }
        className="max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          {submitError && (
            <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
              <AlertCircle size={16} strokeWidth={1.75} />
              {submitError}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            <FormField label="Título *" htmlFor="tt-title">
              <Input
                id="tt-title"
                value={title}
                onChange={(e) => setField('title', e.target.value)}
                placeholder="Ex.: Entregar documentos de admissão"
                maxLength={200}
                className="w-full"
              />
            </FormField>

            <FormField label="Descrição" htmlFor="tt-description">
              <Textarea
                id="tt-description"
                value={description}
                onChange={(e) => setField('description', e.target.value)}
                rows={3}
                placeholder="Opcional — instruções para quem executa a tarefa."
                className="w-full"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Categoria *" htmlFor="tt-category">
                <Select
                  items={CATEGORY_ITEMS}
                  value={category || undefined}
                  onValueChange={(v) => setField('category', v as TaskCategory)}
                  placeholder="Selecionar categoria"
                  className="w-full"
                />
              </FormField>

              <FormField label="Tipo *" htmlFor="tt-type">
                <Select
                  items={TYPE_ITEMS}
                  value={type}
                  onValueChange={(v) => setField('type', v as TaskType)}
                  className="w-full"
                />
              </FormField>

              <FormField label="Fase *" htmlFor="tt-phase">
                <Select
                  items={PHASE_ITEMS}
                  value={phase}
                  onValueChange={(v) => setField('phase', v as TaskPhase)}
                  className="w-full"
                />
              </FormField>

              <FormField label="Responsável *" htmlFor="tt-responsible">
                <Select
                  items={RESPONSIBLE_ITEMS}
                  value={responsible}
                  onValueChange={(v) =>
                    setField('responsible', v as ResponsibleRole)
                  }
                  className="w-full"
                />
              </FormField>

              <FormField
                label="Dia limite"
                htmlFor="tt-due"
                hint="Dias após o início (opcional)."
              >
                <Input
                  id="tt-due"
                  type="number"
                  min={0}
                  value={dueDayOffset}
                  onChange={(e) => setField('dueDayOffset', e.target.value)}
                  placeholder="Ex.: 5"
                  className="w-full"
                />
              </FormField>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={requiresApproval}
                onClick={() => setField('requiresApproval', (v) => !v)}
                className={cn(
                  'rounded-control border px-3 py-1.5 font-body text-xs transition-colors',
                  requiresApproval
                    ? 'border-[#0F1F3D] bg-[#0F1F3D] text-white hover:bg-[#0F1F3D] hover:text-white'
                    : 'border-[#0F1F3D] bg-white text-[#0F1F3D] hover:bg-white hover:text-[#0F1F3D]',
                )}
              >
                Requer aprovação
              </button>
              <button
                type="button"
                aria-pressed={requiresEvidence}
                onClick={() => setField('requiresEvidence', (v) => !v)}
                className={cn(
                  'rounded-control border px-3 py-1.5 font-body text-xs transition-colors',
                  requiresEvidence
                    ? 'border-[#0F1F3D] bg-[#0F1F3D] text-white hover:bg-[#0F1F3D] hover:text-white'
                    : 'border-[#0F1F3D] bg-white text-[#0F1F3D] hover:bg-white hover:text-[#0F1F3D]',
                )}
              >
                Requer evidência
              </button>
              <button
                type="button"
                aria-pressed={isMandatory}
                onClick={() => setField('isMandatory', (v) => !v)}
                className={cn(
                  'rounded-control border px-3 py-1.5 font-body text-xs transition-colors',
                  isMandatory
                    ? 'border-[#0F1F3D] bg-[#0F1F3D] text-white hover:bg-[#0F1F3D] hover:text-white'
                    : 'border-[#0F1F3D] bg-white text-[#0F1F3D] hover:bg-white hover:text-[#0F1F3D]',
                )}
              >
                Obrigatória
              </button>
            </div>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            loading={loading}
          >
            {editing ? 'Guardar' : 'Adicionar'}
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
