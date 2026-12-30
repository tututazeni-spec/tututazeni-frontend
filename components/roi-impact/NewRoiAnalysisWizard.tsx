// components/roi-impact/NewRoiAnalysisWizard.tsx
// "Nova Análise de ROI" — assistente de 5 etapas (docs/roi-impact.md §2:
// Identificação → Custos → Benefícios esperados → Metodologia → Resultado).
// Mesmo padrão de components/evaluation/NewEvaluationWizard.tsx.
//
// A iniciativa (Curso/Formação/Percurso/PDI/Mentoria/Evento) nunca é copiada
// para aqui — só se guarda `initiativeType`+`initiativeId`; o backend
// resolve o nome/participantes em runtime a partir da tabela de origem.

'use client';

import { useEffect, useMemo, useState } from 'react';
import { useFormState } from '@/hooks/useFormState';
import { useWizardFlow } from '@/hooks/useWizardFlow';
import {
  AlertCircle,
  BarChart3,
  Clock,
  Info,
  Lightbulb,
  TrendingUp,
  TriangleAlert,
  Wallet,
} from 'lucide-react';
import { NavyPanel, NavyPanelRow } from './NavyPanel';
import { CostItemsField } from './CostItemsField';
import { computeBenefit } from './benefitValue';
import { BENEFIT_UNITS, UNIT_OTHER, unitForMethod } from './unitValues';
import { MoneyInput } from '@/components/recruitment/MoneyInput';
import { formatAmount, platformCurrency } from '@/lib/format';
import { COST_GROUPS, EMPTY_COST_ITEMS, sumItems } from './costItems';
import type { CostItem } from './costItems';
import { useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useToast } from '@/providers/ToastProvider';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import { fmt$, roiCurrency } from './utils';
import {
  INITIATIVE_TYPE_LABELS,
  BENEFIT_TYPE_LABELS,
  CONFIDENCE_LABELS,
  ANALYSIS_STATUS_LABELS,
  DATA_SOURCES,
} from './utils';
import type {
  InitiativeOption,
  RoiInitiativeType,
  RoiBenefitType,
  RoiConfigData,
  KpiDefinitionRow,
  RoiEvaluationModelRow,
  CostCategory,
} from './types';
import { Checkbox } from '@/components/ui/Checkbox';
import { NumberedStepper } from '@/components/ui/NumberedStepper';

const STEPS = [
  { id: 'identification', label: 'Identificação' },
  { id: 'costs', label: 'Custos' },
  { id: 'benefits', label: 'Benefícios esperados' },
  { id: 'methodology', label: 'Metodologia' },
  { id: 'result', label: 'Resultado' },
] as const;

const INITIATIVE_TYPE_ITEMS = Object.entries(INITIATIVE_TYPE_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);
const BENEFIT_TYPE_ITEMS = Object.entries(BENEFIT_TYPE_LABELS).map(
  ([value, label]) => ({
    value,
    label,
  }),
);
const DEFAULT_MEASUREMENT_PERIODS = [30, 60, 90, 180];

// O Select (Radix) não aceita itens com value '' — o "deixar em branco" usa
// este sentinela e é convertido de/para '' à entrada e saída do estado.
const BLANK = '__blank__';
const BLANK_LABEL = '— Deixar em branco —';
const blankItem = { value: BLANK, label: BLANK_LABEL };

const CONVERSION_METHODS = [
  'Horas poupadas × custo por hora',
  'Redução de custos operacionais',
  'Aumento de receita atribuível',
  'Redução de erros / retrabalho × custo unitário',
  'Redução de rotatividade × custo de substituição',
  'Redução de incidentes / acidentes × custo médio',
  'Valor de mercado / benchmark do setor',
  'Estimativa validada por gestor ou especialista',
];

const BENEFIT_MODE_ITEMS = [
  { value: 'auto', label: 'Calcular automaticamente' },
  { value: 'manual', label: 'Escrever manualmente' },
];

const BENEFIT_UNIT_ITEMS = [
  ...BENEFIT_UNITS,
  { value: UNIT_OTHER, label: 'Outro (escrever o valor)' },
];

const PHILLIPS_MODEL_NAME = 'Phillips ROI';

const assumptionExamples = () => [
  'Os participantes mantêm a função durante todo o período de medição.',
  `O custo por hora médio é de X ${platformCurrency()}, segundo a tabela salarial vigente.`,
  '30% da melhoria observada é atribuída à formação (restante a outros fatores).',
  'A produtividade medida antes da iniciativa mantém-se estável sem intervenção.',
  'O benefício estimado foi validado pela Direção Financeira.',
];

const toItems = (list: string[]) => list.map((v) => ({ value: v, label: v }));

interface ComputeResult {
  computedCost: number | null;
  computedBenefit: number | null;
  roiPercent: number | null;
  bcr: number | null;
  paybackMonths: number | null;
  confidenceLevel: string | null;
  status: string;
}

interface NewRoiAnalysisFormValues {
  name: string;
  initiativeType: RoiInitiativeType;
  initiativeId: string;
  departmentId: string;
  unit: string;
  responsible: DirectoryUser | null;
  referencePeriodStart: string;
  referencePeriodEnd: string;
  measurementPeriodDays: string;
  costItems: Record<CostCategory, CostItem[]>;
  benefitType: RoiBenefitType;
  benefitIndicator: string;
  benefitBaselineValue: string;
  benefitExpectedValue: string;
  benefitConversionNote: string;
  benefitValidator: DirectoryUser | null;
  evaluationModelUsed: string;
  isolationFactor: string;
  dataSource: string;
  hasControlGroup: boolean;
  assumptions: string;
  monetaryBenefitOverride: string;
  /** Vazio = ainda não escolhido (automático se houver antes/depois). */
  benefitMode: '' | 'auto' | 'manual';
  /** Vazio = unidade sugerida pela forma de conversão. */
  benefitUnit: string;
  /** `null` = usar o valor definido nas Configurações. */
  benefitUnitValue: string | null;
  observations: string;
}

const INITIAL_VALUES: NewRoiAnalysisFormValues = {
  name: '',
  initiativeType: 'CURSO',
  initiativeId: '',
  departmentId: '',
  unit: '',
  responsible: null,
  referencePeriodStart: '',
  referencePeriodEnd: '',
  measurementPeriodDays: '90',
  costItems: EMPTY_COST_ITEMS,
  benefitType: 'PRODUTIVIDADE',
  benefitIndicator: '',
  benefitBaselineValue: '',
  benefitExpectedValue: '',
  benefitConversionNote: '',
  benefitValidator: null,
  evaluationModelUsed: '',
  isolationFactor: '',
  dataSource: '',
  hasControlGroup: false,
  assumptions: '',
  monetaryBenefitOverride: '',
  benefitMode: '',
  benefitUnit: '',
  benefitUnitValue: null,
  observations: '',
};

export interface NewRoiAnalysisWizardProps {
  onClose: () => void;
}

export function NewRoiAnalysisWizard({ onClose }: NewRoiAnalysisWizardProps) {
  const notify = useToast();
  const qc = useQueryClient();
  const { step, busy, error, next, back, goTo, begin, end, fail } =
    useWizardFlow();
  const { values: form, set } =
    useFormState<NewRoiAnalysisFormValues>(INITIAL_VALUES);
  const {
    name,
    initiativeType,
    initiativeId,
    departmentId,
    unit,
    responsible,
    referencePeriodStart,
    referencePeriodEnd,
    measurementPeriodDays,
    costItems,
    benefitType,
    benefitIndicator,
    benefitBaselineValue,
    benefitExpectedValue,
    benefitConversionNote,
    benefitValidator,
    evaluationModelUsed,
    isolationFactor,
    dataSource,
    hasControlGroup,
    assumptions,
    monetaryBenefitOverride,
    benefitMode,
    benefitUnit,
    benefitUnitValue,
    observations,
  } = form;
  const [analysisId, setAnalysisId] = useState<number | null>(null);

  const [result, setResult] = useState<ComputeResult | null>(null);

  const { data: deptTree } = useApiQuery<
    {
      id: number;
      name: string;
      unit?: { id: number; name: string } | null;
      children?: unknown[];
    }[]
  >(queryKeys.departments.tree(), '/departments/tree', {
    staleTime: STALE_TIME.SEMI_STATIC,
  });
  const departments = useMemo(() => {
    const flat: {
      id: number;
      name: string;
      unit: { id: number; name: string } | null;
    }[] = [];
    const walk = (nodes: typeof deptTree) => {
      for (const n of nodes ?? []) {
        flat.push({ id: n.id, name: n.name, unit: n.unit ?? null });
        walk(n.children as typeof deptTree);
      }
    };
    walk(deptTree);
    return flat;
  }, [deptTree]);

  // Unidade: só a unidade associada ao departamento escolhido.
  const unitItems = useMemo(() => {
    const u = departments.find((d) => String(d.id) === departmentId)?.unit;
    return u ? [blankItem, { value: u.name, label: u.name }] : [];
  }, [departments, departmentId]);

  const { data: kpiData } = useApiQuery<{ kpis: KpiDefinitionRow[] }>(
    queryKeys.roiImpact.kpis(),
    '/roi-impact/kpis',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const indicatorItems = useMemo(
    () => [
      blankItem,
      ...(kpiData?.kpis ?? [])
        .filter((k) => k.status === 'ACTIVO')
        .map((k) => ({
          value: k.name,
          label: k.unit ? `${k.name} (${k.unit})` : k.name,
        })),
    ],
    [kpiData],
  );

  const { data: evalModels } = useApiQuery<RoiEvaluationModelRow[]>(
    queryKeys.roiImpact.evaluationModels(),
    '/roi-impact/evaluation-models',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const modelItems = useMemo(() => {
    const names = (evalModels ?? [])
      .filter((m) => m.status === 'ACTIVO')
      .map((m) => m.name);
    if (!names.includes(PHILLIPS_MODEL_NAME)) names.push(PHILLIPS_MODEL_NAME);
    return [blankItem, ...toItems(names)];
  }, [evalModels]);

  const { data: initiativeOptions } = useApiQuery<InitiativeOption[]>(
    queryKeys.roiImpact.initiativeOptions(initiativeType),
    '/roi-impact/analyses/initiative-options',
    { params: { type: initiativeType }, staleTime: STALE_TIME.SEMI_STATIC },
  );

  // docs/roi-impact.md §11 "Configurações" — defaults do RH para esta
  // metodologia (fator de isolamento por tipo de iniciativa, períodos de
  // medição); nunca sobrepõe um valor que o utilizador já tenha editado.
  const { data: roiConfig } = useApiQuery<RoiConfigData>(
    queryKeys.roiImpact.config(),
    '/roi-impact/config',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const measurementPeriodItems = useMemo(
    () =>
      (roiConfig?.defaultMeasurementPeriods?.length
        ? roiConfig.defaultMeasurementPeriods
        : DEFAULT_MEASUREMENT_PERIODS
      ).map((d) => ({ value: String(d), label: `${d} dias` })),
    [roiConfig],
  );
  useEffect(() => {
    if (isolationFactor !== '') return;
    const preset = roiConfig?.defaultIsolationFactors?.[initiativeType];
    if (preset != null) set('isolationFactor', String(preset));
  }, [initiativeType, roiConfig, isolationFactor, set]);

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const isolationError =
    isolationFactor !== '' &&
    !(Number(isolationFactor) >= 0 && Number(isolationFactor) <= 1)
      ? 'O fator de isolamento deve estar entre 0 e 1 (ex.: 0,3 para 30%).'
      : undefined;
  const unitKind = benefitUnit || unitForMethod(benefitConversionNote);
  const presetUnitValue = roiConfig?.benefitUnitValues?.[unitKind];
  const unitValue =
    benefitUnitValue ??
    (presetUnitValue != null ? String(Math.round(presetUnitValue)) : '');
  const computed = computeBenefit({
    baseline: benefitBaselineValue,
    expected: benefitExpectedValue,
    unitValue,
    isolationFactor,
    conversionMethod: benefitConversionNote,
  });
  const mode = benefitMode || (computed ? 'auto' : 'manual');
  const benefitValue =
    mode === 'auto'
      ? (computed?.value ?? undefined)
      : monetaryBenefitOverride
        ? Number(monetaryBenefitOverride)
        : undefined;
  // No cálculo automático, a conta fica registada nas observações.
  const formula =
    mode === 'auto' && computed?.value != null
      ? `${computed.difference} × ${formatAmount(Number(unitValue))} × ${computed.factor} = ${formatAmount(computed.value)}`
      : null;

  const stepIssues: string[] = (() => {
    if (current.id === 'methodology' && isolationError) return [isolationError];
    if (current.id === 'identification') {
      const missing: string[] = [];
      if (!name.trim()) missing.push('nome');
      if (!initiativeId) missing.push('iniciativa');
      return missing.length ? [`Falta preencher: ${missing.join(', ')}`] : [];
    }
    return [];
  })();
  const canAdvance = stepIssues.length === 0;

  async function saveIdentification(): Promise<number> {
    const payload = {
      name: name.trim(),
      initiativeType,
      initiativeId: initiativeId ? Number(initiativeId) : undefined,
      departmentId: departmentId ? Number(departmentId) : undefined,
      unit: unit.trim() || undefined,
      responsibleId: responsible?.id,
      referencePeriodStart: referencePeriodStart || undefined,
      referencePeriodEnd: referencePeriodEnd || undefined,
      measurementPeriodDays: Number(measurementPeriodDays),
    };
    if (analysisId == null) {
      const created = await apiClient.post<{ id: number }>(
        '/roi-impact/analyses',
        payload,
      );
      setAnalysisId(created.id);
      return created.id;
    }
    await apiClient.patch(`/roi-impact/analyses/${analysisId}`, payload);
    return analysisId;
  }

  async function saveCosts(id: number) {
    const totals = Object.fromEntries(
      COST_GROUPS.map((g) => [g.field, sumItems(costItems[g.category])]),
    );
    await apiClient.patch(`/roi-impact/analyses/${id}`, {
      ...totals,
      costItems: COST_GROUPS.flatMap((g) =>
        costItems[g.category].map((i) => ({
          category: g.category,
          label: i.label,
          amount: Number(i.amount),
        })),
      ),
    });
  }

  async function saveBenefits(id: number) {
    await apiClient.patch(`/roi-impact/analyses/${id}`, {
      benefitType,
      benefitIndicator: benefitIndicator.trim() || undefined,
      benefitBaselineValue: benefitBaselineValue
        ? Number(benefitBaselineValue)
        : undefined,
      benefitExpectedValue: benefitExpectedValue
        ? Number(benefitExpectedValue)
        : undefined,
      benefitConversionNote: benefitConversionNote.trim() || undefined,
      benefitValidatorId: benefitValidator?.id,
    });
  }

  async function saveMethodology(id: number) {
    await apiClient.patch(`/roi-impact/analyses/${id}`, {
      evaluationModelUsed: evaluationModelUsed.trim() || undefined,
      isolationFactor: isolationFactor ? Number(isolationFactor) : undefined,
      dataSource: dataSource.trim() || undefined,
      hasControlGroup,
      assumptions: assumptions.trim() || undefined,
    });
  }

  const advance = async () => {
    if (!canAdvance || busy) return;
    begin();
    try {
      if (current.id === 'identification') {
        const id = await saveIdentification();
        next();
        void id;
      } else if (current.id === 'costs') {
        await saveCosts(analysisId!);
        next();
      } else if (current.id === 'benefits') {
        await saveBenefits(analysisId!);
        next();
      } else if (current.id === 'methodology') {
        await saveMethodology(analysisId!);
        next();
      } else {
        qc.invalidateQueries({ queryKey: queryKeys.roiImpact.analyses() });
        qc.invalidateQueries({ queryKey: queryKeys.roiImpact.executive() });
        notify({ title: 'Análise de ROI guardada', intent: 'success' });
        onClose();
      }
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Erro ao guardar a análise.');
    } finally {
      end();
    }
  };

  const compute = async () => {
    if (analysisId == null) return;
    begin();
    try {
      const computed = await apiClient.post<ComputeResult>(
        `/roi-impact/analyses/${analysisId}/compute`,
        {
          monetaryBenefitOverride: benefitValue,
          observations:
            [observations.trim(), formula && `Cálculo do benefício: ${formula}`]
              .filter(Boolean)
              .join('\n')
              .slice(0, 1000) || undefined,
        },
      );
      setResult(computed);
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Erro ao calcular o resultado.');
    } finally {
      end();
    }
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Nova Análise de ROI"
        description={`Etapa ${step + 1} de ${STEPS.length} — ${current.label}`}
        className="max-h-[90vh] max-w-2xl overflow-y-auto overflow-x-hidden"
      >
        <NumberedStepper
          ariaLabel="Etapas"
          steps={STEPS.map((s) => s.label)}
          current={step}
          onSelect={(i) => !busy && i < step && goTo(i)}
        />

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
            <AlertCircle size={16} strokeWidth={1.75} />
            {error}
          </div>
        )}

        {current.id === 'identification' && (
          <div className="space-y-4">
            <FormField label="Nome da análise *" htmlFor="ra-name">
              <Input
                id="ra-name"
                value={name}
                onChange={(e) => set('name', e.target.value)}
                className="w-full"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
              <FormField label="Tipo de iniciativa" htmlFor="ra-type">
                <Select
                  items={INITIATIVE_TYPE_ITEMS}
                  value={initiativeType}
                  onValueChange={(v) => {
                    set('initiativeType', v as RoiInitiativeType);
                    set('initiativeId', '');
                  }}
                  className="w-full"
                />
              </FormField>
              <FormField label="Iniciativa associada *" htmlFor="ra-initiative">
                <Select
                  items={(initiativeOptions ?? []).map((o) => ({
                    value: String(o.id),
                    label: o.label,
                  }))}
                  value={initiativeId}
                  onValueChange={(v) => set('initiativeId', v)}
                  placeholder="Selecionar…"
                  className="w-full"
                />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
              <FormField label="Departamento" htmlFor="ra-dept">
                <Select
                  items={departments.map((d) => ({
                    value: String(d.id),
                    label: d.name,
                  }))}
                  value={departmentId}
                  onValueChange={(v) => {
                    set('departmentId', v);
                    // Cada departamento tem no máximo uma unidade — pré-seleciona-a.
                    set(
                      'unit',
                      departments.find((d) => String(d.id) === v)?.unit?.name ??
                        '',
                    );
                  }}
                  placeholder="Selecionar…"
                  className="w-full"
                />
              </FormField>
              <FormField label="Unidade" htmlFor="ra-unit">
                <Select
                  items={unitItems}
                  value={unit}
                  onValueChange={(v) => set('unit', v === BLANK ? '' : v)}
                  placeholder={
                    departmentId
                      ? 'Departamento sem unidade'
                      : 'Escolha primeiro o departamento'
                  }
                  disabled={unitItems.length === 0}
                  className="w-full"
                />
              </FormField>
            </div>
            <DepartmentUserPicker
              label="Responsável"
              htmlFor="ra-responsible"
              value={responsible}
              onChange={(v) => set('responsible', v)}
            />
            <div className="grid grid-cols-3 gap-3 [&>*]:min-w-0">
              <FormField
                label="Período de referência — início"
                htmlFor="ra-ref-start"
              >
                <Input
                  id="ra-ref-start"
                  type="date"
                  value={referencePeriodStart}
                  onChange={(e) => set('referencePeriodStart', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField
                label="Período de referência — fim"
                htmlFor="ra-ref-end"
              >
                <Input
                  id="ra-ref-end"
                  type="date"
                  value={referencePeriodEnd}
                  onChange={(e) => set('referencePeriodEnd', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Medição pós-iniciativa" htmlFor="ra-measure">
                <Select
                  items={measurementPeriodItems}
                  value={measurementPeriodDays}
                  onValueChange={(v) => set('measurementPeriodDays', v)}
                  className="w-full"
                />
              </FormField>
            </div>
          </div>
        )}

        {current.id === 'costs' && (
          <div className="space-y-4">
            <p className="text-xs text-ink-faint">
              Escolha os itens de cada tipo de custo (ou escreva-os) e indique o
              valor de cada um. O total é somado automaticamente.
            </p>
            {COST_GROUPS.map((g) => (
              <CostItemsField
                key={g.category}
                id={`ra-cost-${g.category.toLowerCase()}`}
                label={g.label}
                suggestions={g.suggestions}
                value={costItems[g.category]}
                onChange={(items) =>
                  set('costItems', { ...costItems, [g.category]: items })
                }
              />
            ))}
          </div>
        )}

        {current.id === 'benefits' && (
          <div className="space-y-4">
            <FormField label="Tipo de benefício" htmlFor="ra-benefit-type">
              <Select
                items={BENEFIT_TYPE_ITEMS}
                value={benefitType}
                onValueChange={(v) => set('benefitType', v as RoiBenefitType)}
                className="w-full"
              />
            </FormField>
            <FormField
              label="Indicador associado"
              htmlFor="ra-benefit-indicator"
            >
              <Select
                items={indicatorItems}
                value={benefitIndicator}
                onValueChange={(v) =>
                  set('benefitIndicator', v === BLANK ? '' : v)
                }
                placeholder="Selecionar um KPI…"
                className="w-full"
              />
            </FormField>
            <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
              <FormField
                label="Valor de referência (antes)"
                htmlFor="ra-benefit-before"
              >
                <Input
                  id="ra-benefit-before"
                  type="number"
                  value={benefitBaselineValue}
                  onChange={(e) => set('benefitBaselineValue', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField
                label="Valor esperado (depois)"
                htmlFor="ra-benefit-after"
              >
                <Input
                  id="ra-benefit-after"
                  type="number"
                  value={benefitExpectedValue}
                  onChange={(e) => set('benefitExpectedValue', e.target.value)}
                  className="w-full"
                />
              </FormField>
            </div>
            <FormField
              label="Forma de conversão em valor monetário"
              htmlFor="ra-benefit-note"
            >
              <Select
                items={[blankItem, ...toItems(CONVERSION_METHODS)]}
                value={benefitConversionNote}
                onValueChange={(v) =>
                  set('benefitConversionNote', v === BLANK ? '' : v)
                }
                placeholder="Selecionar…"
                className="w-full"
              />
            </FormField>
            <DepartmentUserPicker
              label="Responsável pela validação"
              htmlFor="ra-benefit-validator"
              value={benefitValidator}
              onChange={(v) => set('benefitValidator', v)}
            />
          </div>
        )}

        {current.id === 'methodology' && (
          <div className="space-y-4">
            <FormField label="Modelo de avaliação utilizado" htmlFor="ra-model">
              <Select
                items={modelItems}
                value={evaluationModelUsed}
                onValueChange={(v) =>
                  set('evaluationModelUsed', v === BLANK ? '' : v)
                }
                placeholder="Selecionar…"
                className="w-full"
              />
            </FormField>
            <FormField
              label="Fator de isolamento (0–1)"
              htmlFor="ra-isolation"
              error={isolationError}
            >
              <Input
                id="ra-isolation"
                type="number"
                min={0}
                max={1}
                step={0.05}
                value={isolationFactor}
                onChange={(e) => set('isolationFactor', e.target.value)}
                className="w-full"
              />
            </FormField>
            <FormField label="Fonte de dados" htmlFor="ra-source">
              <Select
                items={[blankItem, ...toItems(DATA_SOURCES)]}
                value={dataSource}
                onValueChange={(v) => set('dataSource', v === BLANK ? '' : v)}
                placeholder="Selecionar…"
                className="w-full"
              />
            </FormField>
            <label className="flex items-center gap-2 text-sm text-ink">
              <Checkbox
                checked={hasControlGroup}
                onChange={(e) => set('hasControlGroup', e.target.checked)}
              />
              Existe grupo de controlo
            </label>
            <FormField label="Premissas assumidas" htmlFor="ra-assumptions">
              <Textarea
                id="ra-assumptions"
                rows={2}
                value={assumptions}
                onChange={(e) => set('assumptions', e.target.value)}
                className="w-full"
              />
            </FormField>
            <div className="rounded-card bg-surface-sunken p-3 text-xs text-ink-faint">
              <p className="mb-1 font-medium text-ink-muted">
                Exemplos do que preencher:
              </p>
              <ul className="list-disc space-y-0.5 pl-4">
                {assumptionExamples().map((ex) => (
                  <li key={ex}>{ex}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {current.id === 'result' && (
          <div className="space-y-4">
            <FormField
              label="Como obter o benefício monetário"
              htmlFor="ra-benefit-mode"
            >
              <Select
                items={BENEFIT_MODE_ITEMS}
                value={mode}
                onValueChange={(v) =>
                  set('benefitMode', v as 'auto' | 'manual')
                }
                className="w-full"
              />
            </FormField>
            {mode === 'manual' ? (
              <FormField
                label="Benefício monetário validado"
                htmlFor="ra-benefit-override"
              >
                <MoneyInput
                  id="ra-benefit-override"
                  value={monetaryBenefitOverride}
                  onChange={(v) => set('monetaryBenefitOverride', v)}
                />
              </FormField>
            ) : !computed ? (
              <p className="font-body text-sm text-warning-ink">
                Para calcular, preencha o valor de referência (antes) e o valor
                esperado (depois) na etapa Benefícios esperados.
              </p>
            ) : computed.difference <= 0 ? (
              <p className="font-body text-sm text-warning-ink">
                A diferença entre antes e depois não representa um ganho. Reveja
                os valores ou escreva o benefício manualmente.
              </p>
            ) : (
              <>
                <FormField label="Unidade do indicador" htmlFor="ra-unit-kind">
                  <Select
                    items={BENEFIT_UNIT_ITEMS}
                    value={unitKind}
                    onValueChange={(v) => {
                      set('benefitUnit', v);
                      set('benefitUnitValue', null);
                    }}
                    className="w-full"
                  />
                </FormField>
                <FormField
                  label="Valor de cada unidade do indicador"
                  htmlFor="ra-benefit-unit"
                  hint={`Diferença de ${computed.difference} × valor da unidade × fator de isolamento ${computed.factor}`}
                >
                  <MoneyInput
                    id="ra-benefit-unit"
                    value={unitValue}
                    onChange={(v) => set('benefitUnitValue', v)}
                  />
                </FormField>
                {computed.value != null && (
                  <p className="font-body text-sm font-semibold text-ink">
                    Benefício monetário calculado:{' '}
                    {formatAmount(computed.value)}
                  </p>
                )}
              </>
            )}
            <p className="text-xs text-ink-faint">
              Sem um valor monetário validado, a análise fica &quot;Dados
              insuficientes&quot; em vez de apresentar um ROI como número
              definitivo.
            </p>
            <Button
              type="button"
              intent="secondary"
              onClick={compute}
              loading={busy}
            >
              Calcular resultado
            </Button>

            {result && (
              <NavyPanel title="Resultado da análise" icon={Lightbulb}>
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <NavyPanelRow icon={Wallet}>
                    Custo total:{' '}
                    <strong>
                      {result.computedCost != null
                        ? fmt$(result.computedCost)
                        : '—'}
                    </strong>
                  </NavyPanelRow>
                  <NavyPanelRow icon={TrendingUp}>
                    Benefício:{' '}
                    <strong>
                      {result.computedBenefit != null
                        ? fmt$(result.computedBenefit)
                        : '—'}
                    </strong>
                  </NavyPanelRow>
                  <NavyPanelRow icon={BarChart3}>
                    ROI:{' '}
                    <strong>
                      {result.roiPercent != null
                        ? `${result.roiPercent}%`
                        : '—'}
                    </strong>
                  </NavyPanelRow>
                  <NavyPanelRow icon={Clock}>
                    Prazo de retorno:{' '}
                    <strong>
                      {result.paybackMonths != null
                        ? `${result.paybackMonths} meses`
                        : '—'}
                    </strong>
                  </NavyPanelRow>
                  <NavyPanelRow
                    icon={
                      result.status === 'DADOS_INSUFICIENTES'
                        ? TriangleAlert
                        : Info
                    }
                    iconClassName={
                      result.status === 'DADOS_INSUFICIENTES'
                        ? 'text-[#FBBF24]'
                        : 'text-on-brand-accent'
                    }
                  >
                    Estado:{' '}
                    <strong>
                      {ANALYSIS_STATUS_LABELS[result.status] ?? result.status}
                    </strong>
                  </NavyPanelRow>
                  {result.confidenceLevel && (
                    <NavyPanelRow icon={Info}>
                      Confiança:{' '}
                      <strong>
                        {CONFIDENCE_LABELS[result.confidenceLevel] ??
                          result.confidenceLevel}
                      </strong>
                    </NavyPanelRow>
                  )}
                </ul>
              </NavyPanel>
            )}

            <FormField label="Observações" htmlFor="ra-observations">
              <Textarea
                id="ra-observations"
                rows={2}
                value={observations}
                onChange={(e) => set('observations', e.target.value)}
                className="w-full"
              />
            </FormField>
          </div>
        )}

        <div className="mt-6 flex gap-3 border-t border-border pt-4">
          <Button
            intent="secondary"
            className="justify-center"
            onClick={() => (step === 0 ? onClose() : back())}
            disabled={busy}
          >
            {step === 0 ? 'Cancelar' : 'Voltar'}
          </Button>
          <Button
            className="flex-1 justify-center"
            onClick={advance}
            loading={busy}
            disabled={!canAdvance}
          >
            {isLast ? 'Concluir' : 'Continuar'}
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
