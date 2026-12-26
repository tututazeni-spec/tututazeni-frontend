// components/roi-impact/BenchmarkModal.tsx
// "Novo benchmark" / edição (docs/roi-impact.md §9) — registo manual de uma
// referência interna (meta explícita) ou externa (mercado/sector, sempre
// com fonte registada — nunca inventada). As comparações "entre
// departamentos/unidades/ciclos" são computadas à parte a partir de
// RoiAnalysis (ver BenchmarksTab) — este formulário só cria o registo.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { UNIT_OPTIONS } from './KpiDefinitionModal';
import { BENCHMARK_TYPE_LABELS } from './utils';
import type {
  BenchmarkRow,
  BenchmarkType,
  KpiDefinitionListData,
} from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

const MANUAL = '__manual__';

const INDICATOR_OPTIONS = [
  'ROI médio anual',
  'ROI médio da formação',
  'Taxa de rotatividade voluntária',
  'Custo de substituição por saída',
  'Produtividade por colaborador',
  'Taxa de conclusão de formações obrigatórias',
  'Custo por hora de formação',
  'Taxa de absentismo',
  'Tempo até à produtividade plena',
];

interface ListOrManualProps {
  id: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder: string;
  manualPlaceholder: string;
}

/** Lista de opções com a possibilidade de escrever o valor manualmente. */
function ListOrManual({
  id,
  value,
  onChange,
  options,
  placeholder,
  manualPlaceholder,
}: ListOrManualProps) {
  const [manual, setManual] = useState(
    value !== '' && !options.includes(value),
  );
  const items = [
    ...options.map((o) => ({ value: o, label: o })),
    { value: MANUAL, label: 'Outro — escrever manualmente' },
  ];

  return (
    <div className="space-y-2">
      <Select
        items={items}
        value={manual ? MANUAL : value || undefined}
        onValueChange={(v) => {
          if (v === MANUAL) {
            setManual(true);
            onChange('');
          } else {
            setManual(false);
            onChange(v);
          }
        }}
        placeholder={placeholder}
        className="w-full"
      />
      {manual && (
        <Input
          id={id}
          placeholder={manualPlaceholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full"
        />
      )}
    </div>
  );
}

const TYPE_ITEMS = Object.entries(BENCHMARK_TYPE_LABELS).map(
  ([value, label]) => ({ value, label }),
);

export interface BenchmarkModalProps {
  benchmark?: BenchmarkRow;
  onClose: () => void;
}

const BENCHMARK_MODAL_STEPS = ['Benchmark', 'Aplicação'] as const;

export function BenchmarkModal({ benchmark, onClose }: BenchmarkModalProps) {
  const notify = useToast();
  const [error, setError] = useState('');

  const [name, setName] = useState(benchmark?.name ?? '');
  const [type, setType] = useState<BenchmarkType>(benchmark?.type ?? 'EXTERNO');
  const [source, setSource] = useState(benchmark?.source ?? '');
  const [referenceYear, setReferenceYear] = useState(
    benchmark
      ? String(benchmark.referenceYear)
      : String(new Date().getFullYear()),
  );
  const [value, setValue] = useState(benchmark ? String(benchmark.value) : '');
  const [unit, setUnit] = useState(benchmark?.unit ?? '');
  const [indicatorName, setIndicatorName] = useState(
    benchmark?.indicatorName ?? '',
  );
  const [observations, setObservations] = useState(
    benchmark?.observations ?? '',
  );

  const { data: kpiData } = useApiQuery<KpiDefinitionListData>(
    queryKeys.roiImpact.kpis(),
    '/roi-impact/kpis',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const indicatorOptions = Array.from(
    new Set([
      ...(kpiData?.kpis ?? []).map((k) => k.name),
      ...INDICATOR_OPTIONS,
    ]),
  );

  const save = useApiMutation(
    () => {
      const payload = {
        name: name.trim(),
        type,
        source: source.trim(),
        referenceYear: Number(referenceYear),
        value: Number(value),
        unit: unit.trim(),
        indicatorName: indicatorName.trim() || undefined,
        observations: observations.trim() || undefined,
      };
      return benchmark
        ? apiClient.patch(`/roi-impact/benchmarks/${benchmark.id}`, payload)
        : apiClient.post('/roi-impact/benchmarks', payload);
    },
    {
      invalidateKeys: [
        queryKeys.roiImpact.benchmarks(),
        queryKeys.roiImpact.benchmarkSectorComparison(),
      ],
      onSuccess: () => {
        notify({
          title: benchmark ? 'Benchmark actualizado' : 'Benchmark registado',
          intent: 'success',
        });
        onClose();
      },
      onError: (e) => setError(e.message || 'Erro ao guardar o benchmark.'),
    },
  );

  const canSave =
    name.trim().length > 0 &&
    source.trim().length > 0 &&
    unit.trim().length > 0 &&
    referenceYear.trim().length > 0 &&
    value.trim().length > 0;

  const validateStep = (s: number): string => {
    if (s === 0 && !name.trim()) return 'Indique o nome do benchmark.';
    return '';
  };
  const stepper = useStepper(BENCHMARK_MODAL_STEPS, validateStep);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={benchmark ? 'Editar benchmark' : 'Novo benchmark'}
        description="Referências internas/externas para contextualizar ROI"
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
              <FormField label="Nome do benchmark *" htmlFor="bm-name">
                <Input
                  id="bm-name"
                  placeholder="ex.: ROI médio do setor de formação — Angola"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Tipo *" htmlFor="bm-type">
                <Select
                  items={TYPE_ITEMS}
                  value={type}
                  onValueChange={(v) => setType(v as BenchmarkType)}
                  className="w-full"
                />
              </FormField>
            </div>

            <FormField label="Fonte *" htmlFor="bm-source">
              <Input
                id="bm-source"
                placeholder="ex.: Associação Angolana de RH, benchmark interno do RH…"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full"
              />
            </FormField>

            <div className="grid grid-cols-3 gap-3">
              <FormField label="Ano de referência *" htmlFor="bm-year">
                <Input
                  id="bm-year"
                  type="number"
                  value={referenceYear}
                  onChange={(e) => setReferenceYear(e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Valor *" htmlFor="bm-value">
                <Input
                  id="bm-value"
                  type="number"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Unidade de medida *" htmlFor="bm-unit">
                <ListOrManual
                  id="bm-unit"
                  value={unit}
                  onChange={setUnit}
                  options={UNIT_OPTIONS}
                  placeholder="Selecionar unidade"
                  manualPlaceholder="ex.: pontos percentuais"
                />
              </FormField>
            </div>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <FormField
              label="Aplicável a (KPI/indicador)"
              htmlFor="bm-indicator"
            >
              <ListOrManual
                id="bm-indicator"
                value={indicatorName}
                onChange={setIndicatorName}
                options={indicatorOptions}
                placeholder="Selecionar KPI/indicador"
                manualPlaceholder="Escreve o nome do indicador"
              />
            </FormField>

            <FormField label="Observações" htmlFor="bm-observations">
              <Textarea
                id="bm-observations"
                rows={2}
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                className="w-full"
              />
            </FormField>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            className="flex-1 justify-center"
            onClick={() => save.mutate(undefined)}
            loading={save.isPending}
            disabled={!canSave}
          >
            {benchmark ? 'Guardar alterações' : 'Registar benchmark'}
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
