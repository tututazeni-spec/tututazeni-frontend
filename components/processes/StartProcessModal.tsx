// components/processes/StartProcessModal.tsx
// Modal «Novo Processo» (docs/Modulo_Processes.md §19): cria uma instância a
// partir de um modelo publicado. Campos base do §19 + campos específicos do
// modelo (colaborador, entidade de origem, prazo). O backend valida acesso,
// modelo em vigor e pedidos duplicados (409).

'use client';

import { useFormState } from '@/hooks/useFormState';
import { AlertCircle } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { PRIORITY_MAP, moduleLabel } from './constants';
import { UserPicker } from './UserPicker';
import type { InstanceRow, PaginatedProcesses, ProcessPriority } from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

/** Dados específicos exigidos pelo modelo/módulo (GET /processes/:id/start-requirements). */
interface StartRequirements {
  collaborator: boolean;
  entityType: string | null;
}

export interface StartProcessModalProps {
  /** Modelo pré-seleccionado (ex.: a partir do detalhe do modelo). */
  templateId?: number;
  onClose: () => void;
  onCreated: (instanceId: number) => void;
}

export const SOURCE_MODULES = [
  'Users',
  'Departments',
  'Organization',
  'Onboarding',
  'Courses',
  'Trainings',
  'Enrollments',
  'Performance',
  'PDI',
  'Career',
  'Leave',
  'Attendance',
  'Payroll',
  'Documentos',
  'Events',
  'Processes',
];

const PRIORITY_ITEMS = (Object.keys(PRIORITY_MAP) as ProcessPriority[]).map(
  (p) => ({ value: p, label: PRIORITY_MAP[p].label }),
);

interface StartProcessModalFormValues {
  name: string;
  template: string;
  sourceModule: string;
  priority: ProcessPriority;
  description: string;
  targetUserId: string;
  entityType: string;
  entityId: string;
  dueAt: string;
  error: string;
}

const START_PROCESS_MODAL_STEPS = [
  'Processo',
  'Descrição e campos',
  'Origem e prazo',
] as const;

export function StartProcessModal({
  templateId,
  onClose,
  onCreated,
}: StartProcessModalProps) {
  const notify = useToast();
  const role = useCurrentRole();
  // §20: só a gestão inicia em nome de outro colaborador; os restantes, em nome próprio.
  const canPickCollaborator =
    role === 'ADMIN' || role === 'RH' || role === 'GESTOR';

  const { values: formValues, set: setField } =
    useFormState<StartProcessModalFormValues>({
      name: '',
      template: templateId ? String(templateId) : '',
      sourceModule: 'Processes',
      priority: 'NORMAL',
      description: '',
      targetUserId: '',
      entityType: '',
      entityId: '',
      dueAt: '',
      error: '',
    });
  const {
    name,
    template,
    sourceModule,
    priority,
    description,
    targetUserId,
    entityType,
    entityId,
    dueAt,
    error,
  } = formValues;

  const { data: templates } = useApiQuery<PaginatedProcesses>(
    queryKeys.processes.library({ status: 'ACTIVE', limit: 100, picker: true }),
    '/processes',
    {
      params: { status: 'ACTIVE', limit: 100 },
      staleTime: STALE_TIME.SEMI_STATIC,
    },
  );
  const notYetInForce = (t: { effectiveFrom: string | null }) =>
    !!t.effectiveFrom && new Date(t.effectiveFrom) > new Date();
  const templateItems = (templates?.data ?? []).map((t) => ({
    value: String(t.id),
    label: notYetInForce(t)
      ? `${t.title} (${t.code}) — em vigor a partir de ${t.effectiveFrom?.slice(0, 10)}`
      : `${t.title} (${t.code})`,
  }));
  const chosen = templates?.data.find((t) => String(t.id) === template);

  // §19: campos específicos do modelo conforme o módulo de origem escolhido.
  const { data: req } = useApiQuery<StartRequirements>(
    [...queryKeys.processes.all, 'start-requirements', template, sourceModule],
    `/processes/${template}/start-requirements`,
    {
      params: { sourceModule },
      enabled: template !== '',
      staleTime: STALE_TIME.SEMI_STATIC,
    },
  );
  const entityRequired = !!req?.entityType;
  const collaboratorRequired = !!req?.collaborator && canPickCollaborator;

  const create = useApiMutation(
    (body: Record<string, unknown>) =>
      apiClient.post<InstanceRow & { id: number }>(
        `/processes/${template}/start`,
        body,
      ),
    {
      invalidateKeys: [queryKeys.processes.all],
      onSuccess: (inst) => {
        notify({ title: 'Processo iniciado', intent: 'success' });
        onCreated(inst.id);
      },
      onError: (e) =>
        setField('error', e.message || 'Não foi possível iniciar o processo.'),
    },
  );

  const canSubmit =
    !(chosen && notYetInForce(chosen)) &&
    name.trim().length > 0 &&
    template !== '' &&
    sourceModule !== '' &&
    (!entityRequired || entityId.trim() !== '') &&
    (!collaboratorRequired || targetUserId !== '');

  const submit = () => {
    if (!canSubmit || create.isPending) return;
    setField('error', '');
    create.mutate({
      title: name.trim(),
      sourceModule,
      priority,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(targetUserId ? { targetUserId: Number(targetUserId) } : {}),
      ...((entityType.trim() || req?.entityType) && entityId.trim()
        ? {
            sourceEntityType: entityType.trim() || req?.entityType,
            sourceEntityId: entityId.trim(),
          }
        : {}),
      ...(dueAt ? { dueAt: new Date(dueAt + 'T23:59:59').toISOString() } : {}),
    });
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !name.trim()) return 'Indique o nome do processo.';
    return '';
  };
  const stepper = useStepper(START_PROCESS_MODAL_STEPS, validateStep);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Novo processo"
        description="Inicia um processo a partir de um modelo publicado."
        className="max-h-[90vh] max-w-xl overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            <FormField label="Nome do processo *" htmlFor="sp-name">
              <Input
                id="sp-name"
                value={name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="Ex.: Integração de novo colaborador"
                maxLength={200}
              />
            </FormField>

            <FormField label="Modelo de processo *" htmlFor="sp-template">
              <Select
                items={templateItems}
                value={template}
                onValueChange={(v) => setField('template', v)}
                placeholder="Seleccionar modelo"
                className="w-full"
                disabled={!!templateId}
              />
            </FormField>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Módulo de origem *" htmlFor="sp-module">
                <Select
                  items={SOURCE_MODULES.map((m) => ({
                    value: m,
                    label: moduleLabel(m),
                  }))}
                  value={sourceModule}
                  onValueChange={(v) => setField('sourceModule', v)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Prioridade" htmlFor="sp-priority">
                <Select
                  items={PRIORITY_ITEMS}
                  value={priority}
                  onValueChange={(v) =>
                    setField('priority', v as ProcessPriority)
                  }
                  className="w-full"
                />
              </FormField>
            </div>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <FormField label="Descrição e finalidade" htmlFor="sp-desc">
              <Textarea
                id="sp-desc"
                value={description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="Descreva o objectivo e o resultado esperado."
                rows={2}
                className="w-full"
              />
            </FormField>

            {/* Campos específicos do modelo (§19) */}
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            <div className="rounded-card border border-border bg-surface-sunken p-3">
              <p className="mb-3 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
                Dados do pedido{chosen ? ` — ${chosen.title}` : ''}
              </p>
              <div className="space-y-3">
                {canPickCollaborator && (
                  <FormField
                    label={
                      collaboratorRequired ? 'Colaborador *' : 'Colaborador'
                    }
                    htmlFor="sp-target"
                    hint="Por defeito, o próprio solicitante."
                  >
                    <UserPicker
                      value={targetUserId}
                      onChange={(v) => setField('targetUserId', v)}
                    />
                  </FormField>
                )}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FormField
                    label="Entidade de origem"
                    htmlFor="sp-etype"
                    hint="Ex.: Curso, Pedido, Documento."
                  >
                    <Input
                      id="sp-etype"
                      value={entityType}
                      placeholder={req?.entityType ?? undefined}
                      onChange={(e) => setField('entityType', e.target.value)}
                      maxLength={60}
                    />
                  </FormField>
                  <FormField
                    label={
                      entityRequired
                        ? `Identificador de ${req?.entityType?.toLowerCase()} *`
                        : 'Identificador'
                    }
                    htmlFor="sp-eid"
                    hint="Evita processos duplicados para o mesmo pedido."
                  >
                    <Input
                      id="sp-eid"
                      value={entityId}
                      onChange={(e) => setField('entityId', e.target.value)}
                      maxLength={60}
                    />
                  </FormField>
                </div>
                <FormField
                  label="Prazo final"
                  htmlFor="sp-due"
                  hint="Por defeito, o SLA do modelo."
                >
                  <Input
                    id="sp-due"
                    type="date"
                    value={dueAt}
                    onChange={(e) => setField('dueAt', e.target.value)}
                  />
                </FormField>
              </div>
            </div>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            onClick={submit}
            disabled={!canSubmit}
            loading={create.isPending}
          >
            Iniciar processo
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
