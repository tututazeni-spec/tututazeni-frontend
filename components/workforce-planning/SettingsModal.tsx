// components/workforce-planning/SettingsModal.tsx
// Definições do módulo 12 (só RH/administração): moeda, taxas e pressupostos por defeito. Nada é
// fixo no código; os encargos patronais em branco são deduzidos do Payroll real.
'use client';

import { useState } from 'react';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Checkbox } from '@/components/ui/Checkbox';
import { Textarea } from '@/components/ui/Textarea';
import {
  useUpdateWfpSettings,
  useWfpSettings,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import { num } from './format';
import { errMsg, FormModal, optNum } from './shared';
import type { WfpSettings, WfpSettingsPatch } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type NumKey =
  | 'defaultTurnoverPct'
  | 'defaultAbsenteeismPct'
  | 'defaultInflationPct'
  | 'defaultSalaryAdjustPct'
  | 'defaultPromotionPct'
  | 'recruitmentCostPerHire'
  | 'trainingCostPerHire'
  | 'severanceMonthsPerYear'
  | 'partTimeFtePct';

const NUM_FIELDS: { key: NumKey; label: string; hint?: string }[] = [
  { key: 'defaultTurnoverPct', label: 'Rotatividade por defeito (% ao ano)' },
  { key: 'defaultAbsenteeismPct', label: 'Absentismo por defeito (%)' },
  { key: 'defaultInflationPct', label: 'Inflação por defeito (% ao ano)' },
  { key: 'defaultSalaryAdjustPct', label: 'Reajuste salarial por defeito (%)' },
  { key: 'defaultPromotionPct', label: 'Promoções por defeito (%)' },
  {
    key: 'recruitmentCostPerHire',
    label: 'Custo de recrutamento por contratação',
  },
  { key: 'trainingCostPerHire', label: 'Custo de formação por contratação' },
  {
    key: 'severanceMonthsPerYear',
    label: 'Meses de indemnização por ano de casa',
    hint: 'Confirme com o jurídico: depende da lei e do contrato.',
  },
  { key: 'partTimeFtePct', label: 'FTE de um contrato a tempo parcial (%)' },
];

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const q = useWfpSettings();
  return (
    <QueryBoundary query={q}>
      {(s) => <Form initial={s} onClose={onClose} />}
    </QueryBoundary>
  );
}

const FORM_STEPS = ['Custos e prazos', 'Câmbio', 'Opções'] as const;

function Form({
  initial,
  onClose,
}: {
  initial: WfpSettings;
  onClose: () => void;
}) {
  const toast = useToast();
  const update = useUpdateWfpSettings();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(
      NUM_FIELDS.map((f) => [f.key, String(num(initial[f.key]))]),
    ),
  );
  const [charges, setCharges] = useState(
    initial.employerChargesPct == null
      ? ''
      : String(num(initial.employerChargesPct)),
  );
  const [lead, setLead] = useState(String(initial.defaultHiringLeadDays));
  const [minGroup, setMinGroup] = useState(
    String(initial.aggregateMinGroupSize),
  );
  const [fx, setFx] = useState(
    Object.entries(initial.exchangeRates ?? {})
      .map(([k, v]) => `${k}=${v}`)
      .join('\n'),
  );
  const [aiSummaries, setAiSummaries] = useState(initial.aiSummariesEnabled);
  const [snapshots, setSnapshots] = useState(initial.snapshotAutoEnabled);
  const [empSuccession, setEmpSuccession] = useState(
    initial.employeeSeesSuccession,
  );
  const [error, setError] = useState('');

  const submit = () => {
    const rates: Record<string, number> = {};
    for (const line of fx
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)) {
      const [cur, rate] = line.split('=').map((x) => x.trim());
      const n = Number(rate?.replace(',', '.'));
      if (!/^[A-Z]{3}$/.test(cur ?? '') || !Number.isFinite(n) || n <= 0) {
        setError(`Taxa inválida: «${line}». Use o formato USD=0.0011.`);
        return;
      }
      rates[cur] = n;
    }
    const patch: WfpSettingsPatch = {
      employerChargesPct:
        charges.trim() === '' ? null : (optNum(charges) ?? null),
      defaultHiringLeadDays: optNum(lead) ?? 60,
      aggregateMinGroupSize: optNum(minGroup) ?? 5,
      exchangeRates: rates,
      snapshotAutoEnabled: snapshots,
      aiSummariesEnabled: aiSummaries,
      employeeSeesSuccession: empSuccession,
    };
    for (const f of NUM_FIELDS) {
      const v = optNum(values[f.key] ?? '');
      if (v !== undefined) (patch as Record<string, unknown>)[f.key] = v;
    }
    update.mutate(patch, {
      onSuccess: () => {
        toast({ title: 'Definições guardadas.', intent: 'success' });
        onClose();
      },
      onError: (e) => setError(errMsg(e)),
    });
  };

  const stepper = useStepper(FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Definições do planeamento"
      description={`Moeda base: ${initial.baseCurrency} · Fuso: ${initial.timezone}. Estes valores alimentam previsões, orçamentos e cenários.`}
      onClose={onClose}
      onSubmit={submit}
      pending={update.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          {NUM_FIELDS.map((f) => (
            <FormField
              key={f.key}
              label={f.label}
              htmlFor={`wfp-set-${f.key}`}
              hint={f.hint}
            >
              <Input
                id={`wfp-set-${f.key}`}
                type="number"
                step="0.01"
                value={values[f.key]}
                onChange={(e) =>
                  setValues((p) => ({ ...p, [f.key]: e.target.value }))
                }
              />
            </FormField>
          ))}
          <FormField
            label="Encargos patronais (%)"
            htmlFor="wfp-set-charges"
            hint="Em branco: deduzidos do Payroll real."
          >
            <Input
              id="wfp-set-charges"
              type="number"
              step="0.01"
              value={charges}
              onChange={(e) => setCharges(e.target.value)}
            />
          </FormField>
          <FormField
            label="Tempo médio de contratação (dias)"
            htmlFor="wfp-set-lead"
          >
            <Input
              id="wfp-set-lead"
              type="number"
              value={lead}
              onChange={(e) => setLead(e.target.value)}
            />
          </FormField>
          <FormField
            label="Tamanho mínimo de grupo em agregados"
            htmlFor="wfp-set-min"
            hint="Grupos mais pequenos ficam ocultos."
          >
            <Input
              id="wfp-set-min"
              type="number"
              min={2}
              value={minGroup}
              onChange={(e) => setMinGroup(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField
          label="Taxas de câmbio (uma por linha, ex.: USD=0.0011)"
          htmlFor="wfp-set-fx"
          hint="Unidades da moeda por 1 unidade da moeda base."
        >
          <Textarea
            id="wfp-set-fx"
            rows={3}
            value={fx}
            onChange={(e) => setFx(e.target.value)}
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <div className="space-y-2">
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={snapshots}
              onChange={(e) => setSnapshots(e.target.checked)}
            />
            Fotografia mensal automática do headcount
          </label>
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={aiSummaries}
              onChange={(e) => setAiSummaries(e.target.checked)}
            />
            Resumos com IA (só dados agregados; requer a IA ativa em Definições
            › IA)
          </label>
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={empSuccession}
              onChange={(e) => setEmpSuccession(e.target.checked)}
            />
            Comunicar ao colaborador o seu estatuto de sucessor
          </label>
        </div>
      </StepPanel>
    </FormModal>
  );
}
