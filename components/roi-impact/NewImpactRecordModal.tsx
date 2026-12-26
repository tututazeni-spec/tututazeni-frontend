// components/roi-impact/NewImpactRecordModal.tsx
// "Novo Registo de Impacto" (docs/roi-impact.md §3) — liga uma iniciativa a
// um indicador de negócio real. Um único formulário (o spec não pede um
// wizard aqui, ao contrário de "Nova Análise de ROI" em §2). A iniciativa
// nunca é copiada — só initiativeType+initiativeId, resolvidos pelo backend.

'use client';

import { useMemo } from 'react';
import { useFormState } from '@/hooks/useFormState';
import { AlertCircle } from 'lucide-react';
import { useApiQuery, useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import {
  INITIATIVE_TYPE_LABELS,
  IMPACT_CATEGORY_LABELS,
  IMPACT_SUBJECT_TYPE_LABELS,
  DATA_SOURCES,
} from './utils';
import type {
  ImpactCategory,
  KpiDefinitionRow,
  ImpactSubjectType,
  InitiativeOption,
  RoiInitiativeType,
} from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

const SUBJECT_TYPE_ITEMS = Object.entries(IMPACT_SUBJECT_TYPE_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);
const INITIATIVE_TYPE_ITEMS = Object.entries(INITIATIVE_TYPE_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);
const CATEGORY_ITEMS = Object.entries(IMPACT_CATEGORY_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);

// O Select (Radix) não aceita value '' — sentinela para "sem fonte".
const NO_SOURCE = '__none__';
const DATA_SOURCE_ITEMS = [
  { value: NO_SOURCE, label: '— Sem fonte —' },
  ...DATA_SOURCES.map((v) => ({ value: v, label: v })),
];

export interface NewImpactRecordModalProps {
  onClose: () => void;
}

interface NewImpactRecordModalFormValues {
  error: string;
  subjectType: ImpactSubjectType;
  userSubject: DirectoryUser | null;
  team: string;
  subjectDepartmentId: string;
  initiativeType: RoiInitiativeType;
  initiativeId: string;
  category: ImpactCategory;
  indicatorName: string;
  valueBefore: string;
  valueAfter: string;
  observationPeriodStart: string;
  observationPeriodEnd: string;
  attributionPercent: string;
  dataSource: string;
}

const NEW_IMPACT_RECORD_MODAL_STEPS = [
  'Sujeito',
  'Iniciativa e indicador',
  'Medição',
] as const;

export function NewImpactRecordModal({ onClose }: NewImpactRecordModalProps) {
  const notify = useToast();
  const { values: formValues, set: setField } =
    useFormState<NewImpactRecordModalFormValues>({
      error: '',
      subjectType: 'DEPARTAMENTO',
      userSubject: null,
      team: '',
      subjectDepartmentId: '',
      initiativeType: 'FORMACAO',
      initiativeId: '',
      category: 'SATISFACAO_CLIENTE',
      indicatorName: '',
      valueBefore: '',
      valueAfter: '',
      observationPeriodStart: '',
      observationPeriodEnd: '',
      attributionPercent: '',
      dataSource: '',
    });
  const {
    error,
    subjectType,
    userSubject,
    team,
    subjectDepartmentId,
    initiativeType,
    initiativeId,
    category,
    indicatorName,
    valueBefore,
    valueAfter,
    observationPeriodStart,
    observationPeriodEnd,
    attributionPercent,
    dataSource,
  } = formValues;

  const { data: kpiData } = useApiQuery<{ kpis: KpiDefinitionRow[] }>(
    queryKeys.roiImpact.kpis(),
    '/roi-impact/kpis',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const indicatorItems = useMemo(
    () =>
      (kpiData?.kpis ?? [])
        .filter((k) => k.status === 'ACTIVO')
        .map((k) => ({
          value: k.name,
          label: k.unit ? `${k.name} (${k.unit})` : k.name,
        })),
    [kpiData],
  );

  const { data: deptTree } = useApiQuery<
    { id: number; name: string; children?: unknown[] }[]
  >(queryKeys.departments.tree(), '/departments/tree', {
    staleTime: STALE_TIME.SEMI_STATIC,
  });
  const departments = useMemo(() => {
    const flat: { id: number; name: string }[] = [];
    const walk = (nodes: typeof deptTree) => {
      for (const n of nodes ?? []) {
        flat.push({ id: n.id, name: n.name });
        walk(n.children as typeof deptTree);
      }
    };
    walk(deptTree);
    return flat;
  }, [deptTree]);

  const { data: initiativeOptions } = useApiQuery<InitiativeOption[]>(
    queryKeys.roiImpact.initiativeOptions(initiativeType),
    '/roi-impact/analyses/initiative-options',
    { params: { type: initiativeType }, staleTime: STALE_TIME.SEMI_STATIC },
  );

  const create = useApiMutation(
    () =>
      apiClient.post('/roi-impact/impact-records', {
        subjectType,
        userId: subjectType === 'COLABORADOR' ? userSubject?.id : undefined,
        team: subjectType === 'EQUIPA' ? team.trim() || undefined : undefined,
        departmentId:
          subjectType === 'DEPARTAMENTO'
            ? Number(subjectDepartmentId)
            : undefined,
        initiativeType,
        initiativeId: initiativeId ? Number(initiativeId) : undefined,
        category,
        indicatorName: indicatorName.trim(),
        valueBefore: valueBefore ? Number(valueBefore) : undefined,
        valueAfter: valueAfter ? Number(valueAfter) : undefined,
        observationPeriodStart: observationPeriodStart || undefined,
        observationPeriodEnd: observationPeriodEnd || undefined,
        attributionPercent: attributionPercent
          ? Number(attributionPercent)
          : undefined,
        dataSource: dataSource.trim() || undefined,
      }),
    {
      invalidateKeys: [
        queryKeys.roiImpact.impactRecords(),
        queryKeys.roiImpact.impactByCategory(),
      ],
      onSuccess: () => {
        notify({ title: 'Registo de impacto guardado', intent: 'success' });
        onClose();
      },
      onError: (e) =>
        setField('error', e.message || 'Erro ao guardar o registo de impacto.'),
    },
  );

  const missing: string[] = [];
  if (!indicatorName.trim()) missing.push('indicador');
  if (subjectType === 'COLABORADOR' && !userSubject)
    missing.push('colaborador');
  if (subjectType === 'EQUIPA' && !team.trim()) missing.push('equipa');
  if (subjectType === 'DEPARTAMENTO' && !subjectDepartmentId)
    missing.push('departamento');
  const canSave = missing.length === 0;

  const stepper = useStepper(NEW_IMPACT_RECORD_MODAL_STEPS);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Novo Registo de Impacto"
        description="Liga uma iniciativa a um indicador de negócio real (docs/roi-impact.md §3)"
        className="max-h-[90vh] max-w-2xl overflow-y-auto overflow-x-hidden"
      >
        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
            <AlertCircle size={16} strokeWidth={1.75} />
            {error}
          </div>
        )}

        <ModalSteps stepper={stepper} />
        <div className="space-y-4">
          <StepPanel stepper={stepper} index={0}>
            <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
              <FormField label="Sujeito do impacto" htmlFor="ir-subject-type">
                <Select
                  items={SUBJECT_TYPE_ITEMS}
                  value={subjectType}
                  onValueChange={(v) =>
                    setField('subjectType', v as ImpactSubjectType)
                  }
                  className="w-full"
                />
              </FormField>
              <FormField label="Categoria de impacto" htmlFor="ir-category">
                <Select
                  items={CATEGORY_ITEMS}
                  value={category}
                  onValueChange={(v) =>
                    setField('category', v as ImpactCategory)
                  }
                  className="w-full"
                />
              </FormField>
            </div>

            {subjectType === 'COLABORADOR' && (
              <DepartmentUserPicker
                label="Colaborador *"
                htmlFor="ir-user"
                value={userSubject}
                onChange={(v) => setField('userSubject', v)}
              />
            )}
            {subjectType === 'EQUIPA' && (
              <FormField label="Equipa *" htmlFor="ir-team">
                <Input
                  id="ir-team"
                  value={team}
                  onChange={(e) => setField('team', e.target.value)}
                  className="w-full"
                />
              </FormField>
            )}
            {subjectType === 'DEPARTAMENTO' && (
              <FormField label="Departamento *" htmlFor="ir-dept">
                <Select
                  items={departments.map((d) => ({
                    value: String(d.id),
                    label: d.name,
                  }))}
                  value={subjectDepartmentId}
                  onValueChange={(v) => setField('subjectDepartmentId', v)}
                  placeholder="Selecionar…"
                  className="w-full"
                />
              </FormField>
            )}
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
              <FormField label="Tipo de iniciativa" htmlFor="ir-init-type">
                <Select
                  items={INITIATIVE_TYPE_ITEMS}
                  value={initiativeType}
                  onValueChange={(v) => {
                    setField('initiativeType', v as RoiInitiativeType);
                    setField('initiativeId', '');
                  }}
                  className="w-full"
                />
              </FormField>
              <FormField label="Iniciativa" htmlFor="ir-init">
                <Select
                  items={(initiativeOptions ?? []).map((o) => ({
                    value: String(o.id),
                    label: o.label,
                  }))}
                  value={initiativeId}
                  onValueChange={(v) => setField('initiativeId', v)}
                  placeholder="Selecionar…"
                  className="w-full"
                />
              </FormField>
            </div>

            <FormField
              label="Indicador de negócio afetado *"
              htmlFor="ir-indicator"
            >
              <Select
                items={indicatorItems}
                value={indicatorName}
                onValueChange={(v) => setField('indicatorName', v)}
                placeholder="Selecionar um KPI…"
                className="w-full"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
              <FormField label="Valor antes" htmlFor="ir-before">
                <Input
                  id="ir-before"
                  type="number"
                  value={valueBefore}
                  onChange={(e) => setField('valueBefore', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Valor depois" htmlFor="ir-after">
                <Input
                  id="ir-after"
                  type="number"
                  value={valueAfter}
                  onChange={(e) => setField('valueAfter', e.target.value)}
                  className="w-full"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
              <FormField
                label="Período de observação — início"
                htmlFor="ir-obs-start"
              >
                <Input
                  id="ir-obs-start"
                  type="date"
                  value={observationPeriodStart}
                  onChange={(e) =>
                    setField('observationPeriodStart', e.target.value)
                  }
                  className="w-full"
                />
              </FormField>
              <FormField
                label="Período de observação — fim"
                htmlFor="ir-obs-end"
              >
                <Input
                  id="ir-obs-end"
                  type="date"
                  value={observationPeriodEnd}
                  onChange={(e) =>
                    setField('observationPeriodEnd', e.target.value)
                  }
                  className="w-full"
                />
              </FormField>
            </div>

            <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
              <FormField
                label="Grau de atribuição — % atribuível"
                htmlFor="ir-attribution"
              >
                <Input
                  id="ir-attribution"
                  type="number"
                  min={0}
                  max={100}
                  value={attributionPercent}
                  onChange={(e) =>
                    setField('attributionPercent', e.target.value)
                  }
                  className="w-full"
                />
              </FormField>
              <FormField label="Fonte do dado" htmlFor="ir-source">
                <Select
                  items={DATA_SOURCE_ITEMS}
                  value={dataSource}
                  onValueChange={(v) =>
                    setField('dataSource', v === NO_SOURCE ? '' : v)
                  }
                  placeholder="Selecionar…"
                  className="w-full"
                />
              </FormField>
            </div>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            className="flex-1 justify-center"
            onClick={() => create.mutate(undefined)}
            loading={create.isPending}
            disabled={!canSave}
          >
            Guardar registo
          </Button>
        </StepFooter>
        {!canSave && (
          <p className="mt-2 text-xs text-ink-faint">
            Falta preencher: {missing.join(', ')}
          </p>
        )}
      </ModalContent>
    </Modal>
  );
}
