// components/roi-impact/KpiDefinitionModal.tsx
// "Novo KPI" / edição (docs/roi-impact.md §6) — define um KPI na biblioteca
// central (nome/código/categoria/fórmula/fonte/meta); não mede o valor em
// si, só a definição — a medição real fica a cargo de ImpactRecord quando o
// KPI é usado numa análise concreta.

'use client';

import { platformCurrency } from '@/lib/format';
import { useFormState } from '@/hooks/useFormState';
import { AlertCircle } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import { KPI_CATEGORY_LABELS, KPI_FREQUENCY_LABELS } from './utils';
import type { KpiCategory, KpiDefinitionRow, KpiFrequency } from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

const CATEGORY_ITEMS = Object.entries(KPI_CATEGORY_LABELS).map(
  ([value, label]) => ({ value, label }),
);
const FREQUENCY_ITEMS = Object.entries(KPI_FREQUENCY_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export const unitOptions = () => [
  '%',
  platformCurrency(),
  `${platformCurrency()}/hora`,
  'dias',
  'horas',
  'meses',
  'pontos',
  'output/colaborador',
  'acidentes/1000 colaboradores',
  'colaboradores',
  'número',
];

const FORMULA_OPTIONS = [
  '(Saídas voluntárias ÷ Efetivo médio) × 100',
  'Custo de recrutamento + integração + perda de produtividade até substituição',
  'Output total ÷ Nº de colaboradores',
  '(Promoções internas ÷ Vagas preenchidas) × 100',
  'Média de dias entre admissão e produtividade plena',
  '(Formações obrigatórias concluídas ÷ Formações obrigatórias atribuídas) × 100',
  'Custo total da formação ÷ Total de horas de formação',
  '% Promotores − % Detratores',
  '(Dias de ausência ÷ Dias úteis totais) × 100',
  '(Nº de acidentes ÷ Efetivo) × 1000',
  'Valor final − Valor inicial',
  '(Valor final − Valor inicial) ÷ Valor inicial × 100',
  'Soma dos valores do período',
  'Média dos valores do período',
];

const DATA_SOURCE_OPTIONS = [
  'Onboarding',
  'Formações e cursos',
  'Custos e investimento',
  'Assiduidade',
  'Recursos humanos',
  'Processamento salarial',
  'Avaliação de desempenho',
  'Planos de desenvolvimento',
  'Recrutamento',
  'Inquéritos de satisfação',
  'Segurança e saúde no trabalho',
  'Importação manual',
];

/** Lista de opções; mantém um valor já gravado que não conste da lista. */
function toItems(options: string[], current?: string | null) {
  const list =
    current && !options.includes(current) ? [...options, current] : options;
  return list.map((o) => ({ value: o, label: o }));
}

export interface KpiDefinitionModalProps {
  kpi?: KpiDefinitionRow;
  onClose: () => void;
}

interface KpiDefinitionModalFormValues {
  error: string;
  name: string;
  code: string;
  category: KpiCategory;
  description: string;
  unit: string;
  formula: string;
  dataSource: string;
  frequency: KpiFrequency;
  targetValue: string;
  benchmarkNote: string;
  responsible: DirectoryUser | null;
}

const KPI_DEFINITION_MODAL_STEPS = [
  'Identificação',
  'Medição',
  'Fontes e responsável',
] as const;

export function KpiDefinitionModal({ kpi, onClose }: KpiDefinitionModalProps) {
  const notify = useToast();
  const { values: formValues, set: setField } =
    useFormState<KpiDefinitionModalFormValues>({
      error: '',
      name: kpi?.name ?? '',
      code: kpi?.code ?? '',
      category: kpi?.category ?? 'PRODUTIVIDADE',
      description: kpi?.description ?? '',
      unit: kpi?.unit ?? '',
      formula: kpi?.formula ?? '',
      dataSource: kpi?.dataSource ?? '',
      frequency: kpi?.frequency ?? 'MENSAL',
      targetValue: kpi?.targetValue != null ? String(kpi.targetValue) : '',
      benchmarkNote: kpi?.benchmarkNote ?? '',
      responsible: null,
    });
  const {
    error,
    name,
    code,
    category,
    description,
    unit,
    formula,
    dataSource,
    frequency,
    targetValue,
    benchmarkNote,
    responsible,
  } = formValues;

  const save = useApiMutation(
    () => {
      const payload = {
        name: name.trim(),
        code: code.trim(),
        category,
        description: description.trim() || undefined,
        unit: unit.trim(),
        formula: formula.trim() || undefined,
        dataSource: dataSource.trim() || undefined,
        frequency,
        targetValue: targetValue ? Number(targetValue) : undefined,
        benchmarkNote: benchmarkNote.trim() || undefined,
        responsibleId: responsible?.id,
      };
      return kpi
        ? apiClient.patch(`/roi-impact/kpis/${kpi.id}`, payload)
        : apiClient.post('/roi-impact/kpis', payload);
    },
    {
      invalidateKeys: [
        queryKeys.roiImpact.kpis(),
        queryKeys.roiImpact.kpisByCategory(),
      ],
      onSuccess: () => {
        notify({
          title: kpi ? 'KPI actualizado' : 'KPI criado',
          intent: 'success',
        });
        onClose();
      },
      onError: (e) => setField('error', e.message || 'Erro ao guardar o KPI.'),
    },
  );

  const canSave =
    name.trim().length > 0 && code.trim().length > 0 && unit.trim().length > 0;

  const validateStep = (s: number): string => {
    if (s === 0 && !name.trim()) return 'Indique o nome do KPI.';
    return '';
  };
  const stepper = useStepper(KPI_DEFINITION_MODAL_STEPS, validateStep);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={kpi ? 'Editar KPI' : 'Novo KPI'}
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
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
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Nome *" htmlFor="kpi-name">
                <Input
                  id="kpi-name"
                  value={name}
                  onChange={(e) => setField('name', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Código *" htmlFor="kpi-code">
                <Input
                  id="kpi-code"
                  placeholder="ex.: TURNOVER_VOLUNTARIO"
                  value={code}
                  onChange={(e) =>
                    setField('code', e.target.value.toUpperCase())
                  }
                  className="w-full"
                  disabled={!!kpi}
                />
              </FormField>
            </div>

            <FormField label="Descrição" htmlFor="kpi-description">
              <Textarea
                id="kpi-description"
                rows={2}
                value={description}
                onChange={(e) => setField('description', e.target.value)}
                className="w-full"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <div className="grid grid-cols-3 gap-3">
              <FormField label="Categoria *" htmlFor="kpi-category">
                <Select
                  items={CATEGORY_ITEMS}
                  value={category}
                  onValueChange={(v) => setField('category', v as KpiCategory)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Unidade de medida *" htmlFor="kpi-unit">
                <Select
                  items={toItems(unitOptions(), kpi?.unit)}
                  value={unit || undefined}
                  onValueChange={(v) => setField('unit', v)}
                  placeholder="Selecionar unidade"
                  className="w-full"
                />
              </FormField>
              <FormField
                label="Frequência de recolha *"
                htmlFor="kpi-frequency"
              >
                <Select
                  items={FREQUENCY_ITEMS}
                  value={frequency}
                  onValueChange={(v) =>
                    setField('frequency', v as KpiFrequency)
                  }
                  className="w-full"
                />
              </FormField>
            </div>

            <FormField label="Fórmula de cálculo" htmlFor="kpi-formula">
              <Select
                items={toItems(FORMULA_OPTIONS, kpi?.formula)}
                value={formula || undefined}
                onValueChange={(v) => setField('formula', v)}
                placeholder="Selecionar fórmula"
                className="w-full"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Fonte de dados" htmlFor="kpi-source">
                <Select
                  items={toItems(DATA_SOURCE_OPTIONS, kpi?.dataSource)}
                  value={dataSource || undefined}
                  onValueChange={(v) => setField('dataSource', v)}
                  placeholder="Selecionar fonte"
                  className="w-full"
                />
              </FormField>
              <FormField label="Meta/benchmark interno" htmlFor="kpi-target">
                <Input
                  id="kpi-target"
                  type="number"
                  value={targetValue}
                  onChange={(e) => setField('targetValue', e.target.value)}
                  className="w-full"
                />
              </FormField>
            </div>

            <FormField label="Nota de benchmark" htmlFor="kpi-benchmark-note">
              <Input
                id="kpi-benchmark-note"
                value={benchmarkNote}
                onChange={(e) => setField('benchmarkNote', e.target.value)}
                className="w-full"
              />
            </FormField>

            <DepartmentUserPicker
              label="Responsável pela recolha"
              htmlFor="kpi-responsible"
              value={responsible}
              onChange={(v) => setField('responsible', v)}
            />
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            className="flex-1 justify-center"
            onClick={() => save.mutate(undefined)}
            loading={save.isPending}
            disabled={!canSave}
          >
            {kpi ? 'Guardar alterações' : 'Criar KPI'}
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
