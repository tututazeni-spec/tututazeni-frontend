// components/career/NewCareerPlanModal.tsx
// Modal "Novo Plano de Carreira" (RH/Gestor/Admin) — Módulo Career,
// secção 4. Posts para POST /career-plans (motor mais rico, com
// auto-geração de metas a partir do gap de skills) em vez do
// self-service POST /career/me/plan.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiQuery, useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useFormValidation } from '@/hooks/useFormValidation';
import { required } from '@/lib/validation';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/users/types';
import { MultiPickField } from '@/components/trainings/plans/MultiPickField';
import type { Role as CareerPlansRole } from './plans/types';
import type { CareerPath } from './types';
import { Checkbox } from '@/components/ui/Checkbox';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

const OBJECTIVE_OTHER = '__other__';

const DEFAULT_OBJECTIVES = [
  'Progredir para uma função de liderança',
  'Tornar-se especialista técnico na área',
  'Mudar de área dentro da empresa',
  'Assumir a gestão de uma equipa',
  'Desenvolver competências para a função actual',
  'Preparar-se para a sucessão de um cargo-chave',
];

const MENTORING_OPTIONS = [
  'Sessões de mentoria quinzenais',
  'Sessões de mentoria mensais',
  'Mentor interno da área',
  'Mentor de outra área',
  'Mentoria em grupo',
  'Shadowing / acompanhamento no posto',
];

const COACHING_OPTIONS = [
  'Coaching individual',
  'Feedback regular do gestor',
  'Plano de desenvolvimento de competências',
  'Revisão trimestral de progresso',
  'Preparação para a função pretendida',
  'Rotação ou projecto de desenvolvimento',
];

export interface NewCareerPlanModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const NEW_CAREER_PLAN_MODAL_STEPS = [
  'Colaborador e objetivo',
  'Cargos e prazo',
  'Mentoria e notas',
] as const;

export function NewCareerPlanModal({
  onClose,
  onSuccess,
}: NewCareerPlanModalProps) {
  const { data: roles = [] } = useApiQuery<CareerPlansRole[]>(
    queryKeys.careerPlans.roles(),
    '/career-plans/roles',
    { staleTime: STALE_TIME.STATIC },
  );
  const { data: paths = [] } = useApiQuery<CareerPath[]>(
    queryKeys.career.paths(),
    '/career/paths',
    {
      staleTime: STALE_TIME.SEMI_STATIC,
    },
  );
  const roleOptions = roles.map((r) => ({
    value: String(r.id),
    label: `${r.name} · nível ${r.level}`,
  }));
  const pathOptions = paths.map((p) => ({
    value: String(p.id),
    label: p.name,
  }));

  const objectiveOptions = [
    ...Array.from(
      new Set([
        ...roles.map((r) => `Tornar-se ${r.name}`),
        ...DEFAULT_OBJECTIVES,
      ]),
    ).map((o) => ({ value: o, label: o })),
    { value: OBJECTIVE_OTHER, label: 'Outro (escrever manualmente)' },
  ];
  const [colaborador, setColaborador] = useState<DirectoryUser | null>(null);
  const positionName = colaborador?.position?.name?.trim() ?? '';
  // Cargo actual vem do colaborador escolhido (não é editável).
  const currentRole = positionName
    ? roles.find(
        (r) => r.name.trim().toLowerCase() === positionName.toLowerCase(),
      )
    : undefined;
  const currentRoleLabel = colaborador
    ? positionName || 'Sem cargo definido'
    : '';
  const [objectiveChoice, setObjectiveChoice] = useState('');
  const [mentor, setMentor] = useState<DirectoryUser | null>(null);
  const [openToMobility, setOpenToMobility] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const {
    values: form,
    setValues: setForm,
    errorMessage: validationError,
    handleSubmit: withValidation,
  } = useFormValidation(
    {
      title: '',
      description: '',
      careerPathId: '',
      targetRoleId: '',
      targetDate: '',
      mentoringNotes: '',
      coachingNotes: '',
    },
    { title: [required()] },
  );

  const create = useApiMutation(
    () =>
      apiClient.post('/career-plans', {
        userId: colaborador?.id,
        title: form.title,
        description: form.description || undefined,
        careerPathId: form.careerPathId ? Number(form.careerPathId) : undefined,
        currentRoleId: currentRole ? Number(currentRole.id) : undefined,
        targetRoleId: form.targetRoleId ? Number(form.targetRoleId) : undefined,
        targetDate: form.targetDate || undefined,
        mentorId: mentor?.id,
        mentoringNotes: form.mentoringNotes || undefined,
        coachingNotes: form.coachingNotes || undefined,
        openToMobility,
      }),
    {
      invalidateKeys: [queryKeys.careerPlans.all],
      onSuccess: () => {
        onSuccess();
        onClose();
      },
      onError: (e) => setSubmitError(e.message),
    },
  );

  const handleSubmit = withValidation(() => {
    if (!colaborador) {
      setSubmitError('Selecciona o colaborador para quem o plano é criado');
      return;
    }
    setSubmitError('');
    create.mutate(undefined);
  });
  const error = validationError || submitError;

  const validateStep = (s: number): string => {
    if (s === 0 && !colaborador) return 'Escolha o colaborador.';
    return '';
  };
  const stepper = useStepper(NEW_CAREER_PLAN_MODAL_STEPS, validateStep);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Novo Plano de Carreira"
        className="max-h-[90vh] max-w-lg overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-4 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            <DepartmentUserPicker
              label="Colaborador *"
              htmlFor="plan-colaborador"
              value={colaborador}
              onChange={setColaborador}
            />

            <FormField label="Objetivo de carreira *" htmlFor="plan-title">
              <div className="space-y-2">
                <Select
                  items={objectiveOptions}
                  value={objectiveChoice}
                  onValueChange={(v) => {
                    setObjectiveChoice(v);
                    setForm((f) => ({
                      ...f,
                      title: v === OBJECTIVE_OTHER ? '' : v,
                    }));
                  }}
                  placeholder="Seleccionar objectivo…"
                  className="w-full"
                />
                {objectiveChoice === OBJECTIVE_OTHER && (
                  <Input
                    id="plan-title"
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    placeholder="Escrever o objectivo (ex.: Tornar-se Tech Lead até 2027)"
                    className="w-full"
                  />
                )}
              </div>
            </FormField>

            <FormField label="Percurso de carreira" htmlFor="plan-path">
              <Select
                items={pathOptions}
                value={form.careerPathId}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, careerPathId: v }))
                }
                placeholder="Seleccionar…"
                className="w-full"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Cargo atual" htmlFor="plan-current-role">
                <Input
                  id="plan-current-role"
                  value={currentRoleLabel}
                  readOnly
                  disabled
                  placeholder="Definido pelo colaborador"
                  className="w-full"
                />
              </FormField>
              <FormField label="Cargo pretendido" htmlFor="plan-target-role">
                <Select
                  items={roleOptions}
                  value={form.targetRoleId}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, targetRoleId: v }))
                  }
                  placeholder="Seleccionar…"
                  className="w-full"
                />
              </FormField>
            </div>

            <FormField label="Prazo" htmlFor="plan-date">
              <Input
                id="plan-date"
                type="date"
                value={form.targetDate}
                onChange={(e) =>
                  setForm((f) => ({ ...f, targetDate: e.target.value }))
                }
                className="w-full"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            <DepartmentUserPicker
              label="Responsável (mentor)"
              htmlFor="plan-mentor"
              value={mentor}
              onChange={setMentor}
            />

            <FormField label="Mentoria" htmlFor="plan-mentoring">
              <MultiPickField
                id="plan-mentoring"
                options={MENTORING_OPTIONS}
                value={form.mentoringNotes}
                onChange={(v) => setForm((f) => ({ ...f, mentoringNotes: v }))}
                allowManual
                manualPlaceholder="Escrever outra forma de mentoria"
              />
            </FormField>

            <FormField
              label="Acompanhamento personalizado"
              htmlFor="plan-coaching"
            >
              <MultiPickField
                id="plan-coaching"
                options={COACHING_OPTIONS}
                value={form.coachingNotes}
                onChange={(v) => setForm((f) => ({ ...f, coachingNotes: v }))}
                allowManual
                manualPlaceholder="Escrever outro tipo de acompanhamento"
              />
            </FormField>

            <label className="flex items-center gap-2 text-sm text-ink-muted">
              <Checkbox
                checked={openToMobility}
                onChange={(e) => setOpenToMobility(e.target.checked)}
              />
              Aberto a mobilidade interna
            </label>

            <FormField label="Observações" htmlFor="plan-description">
              <Textarea
                id="plan-description"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                rows={2}
                className="w-full resize-none"
              />
            </FormField>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button onClick={handleSubmit} loading={create.isPending}>
            Criar Plano
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
