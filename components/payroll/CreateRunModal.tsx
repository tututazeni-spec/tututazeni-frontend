// components/payroll/CreateRunModal.tsx
// Criar um PayrollRun novo (DRAFT). Campos: period/payGroup/countryCode/notes
// + âmbito opcional por departamento (departmentIds). Sem selector de âmbito
// escolhido, o run abrange todos os colaboradores activos (comportamento do
// backend resolveTargetUsers). Selecção por utilizador (userIds) continua
// disponível na API mas sem UI aqui. onCreated navega logo para o detalhe.
'use client';

import { useMemo, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { periodOptions, thisMonth } from './periodOptions';
import { PAY_GROUP_ITEMS, PAY_GROUP_NONE } from './payGroupOptions';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/providers/ToastProvider';
import { useDepartmentOptions } from './runData';
import type { PayrollRun } from './types';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

const OPTION_FIELDS = [
  ['includeNewEmployees', 'Incluir novos colaboradores'],
  ['includeAbsences', 'Incluir ausências'],
  ['includeOvertime', 'Incluir horas extra'],
  ['includeSubsidies', 'Incluir subsídios'],
  ['includePrizes', 'Incluir prémios'],
  ['includeBonuses', 'Incluir bónus'],
  ['applyDeductions', 'Aplicar deduções'],
  ['calculateInss', 'Calcular INSS'],
  ['calculateIrt', 'Calcular IRT'],
  ['applyFaults', 'Aplicar faltas'],
  ['applyDiscounts', 'Aplicar descontos'],
] as const;

type OptionKey = (typeof OPTION_FIELDS)[number][0];
type RunOptions = Record<OptionKey, boolean>;

const DEFAULT_OPTIONS = Object.fromEntries(
  OPTION_FIELDS.map(([k]) => [k, true]),
) as RunOptions;

export interface CreateRunModalProps {
  onClose: () => void;
  onCreated: (runId: number) => void;
}

const CREATE_RUN_MODAL_STEPS = [
  'Período e grupo',
  'Pagamento e âmbito',
] as const;

export function CreateRunModal({ onClose, onCreated }: CreateRunModalProps) {
  const notify = useToast();
  const [period, setPeriod] = useState(thisMonth());
  const periodItems = useMemo(() => periodOptions(period), [period]);
  const [payGroup, setPayGroup] = useState(PAY_GROUP_NONE);
  const [countryCode, setCountryCode] = useState('AO');
  const [notes, setNotes] = useState('');
  const [expectedPaymentDate, setExpectedPaymentDate] = useState('');
  const [options, setOptions] = useState<RunOptions>(DEFAULT_OPTIONS);
  const [depIds, setDepIds] = useState<Set<number>>(new Set());
  const { options: depOptions, loading: depLoading } = useDepartmentOptions();

  const toggleDep = (id: number) =>
    setDepIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const create = useApiMutation(
    (body: Record<string, unknown>) =>
      apiClient.post<PayrollRun>('/payroll/runs', body),
    {
      invalidateKeys: [queryKeys.payroll.all],
      onSuccess: (run) => {
        notify({ title: 'Run criado', intent: 'success' });
        onCreated(run.id);
      },
    },
  );

  const valid = period.trim().length > 0;

  const handleSubmit = () => {
    if (!valid || create.isPending) return;
    create.mutate({
      period: period.trim(),
      payGroup: payGroup === PAY_GROUP_NONE ? undefined : payGroup,
      countryCode: countryCode.trim() || undefined,
      notes: notes.trim() || undefined,
      expectedPaymentDate: expectedPaymentDate || undefined,
      // Só envia opções quando alguma foi desligada (omitido = tudo incluído).
      options: OPTION_FIELDS.some(([k]) => !options[k]) ? options : undefined,
      departmentIds: depIds.size ? [...depIds] : undefined,
    });
  };

  const stepper = useStepper(CREATE_RUN_MODAL_STEPS);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent title="Novo processamento" className="max-w-lg">
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          <StepPanel stepper={stepper} index={0}>
            <FormField
              label="Período *"
              htmlFor="crm-period"
              hint="Formato AAAA-MM"
            >
              <Select
                variant="underline"
                icon={CalendarDays}
                items={periodItems}
                value={period}
                onValueChange={setPeriod}
                className="w-full"
              />
            </FormField>
            <FormField label="Grupo" htmlFor="crm-paygroup">
              <Select
                items={PAY_GROUP_ITEMS}
                value={payGroup}
                onValueChange={setPayGroup}
                className="w-full"
              />
            </FormField>
            <FormField label="País" htmlFor="crm-country">
              <Input
                id="crm-country"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
                className="w-full"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <FormField label="Data prevista de pagamento" htmlFor="crm-paydate">
              <Input
                id="crm-paydate"
                type="date"
                value={expectedPaymentDate}
                onChange={(e) => setExpectedPaymentDate(e.target.value)}
                className="w-full"
              />
            </FormField>
            <FormField
              label="Opções de cálculo"
              htmlFor="crm-options"
              hint="Tudo activo por omissão; desmarque o que não deve entrar neste processamento."
            >
              <div
                id="crm-options"
                className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2"
              >
                {OPTION_FIELDS.map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2 py-1"
                  >
                    <Checkbox
                      checked={options[key]}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          [key]: e.target.checked,
                        }))
                      }
                    />
                    <span className="font-body text-sm text-ink">{label}</span>
                  </label>
                ))}
              </div>
            </FormField>
            <FormField label="Notas" htmlFor="crm-notes">
              <Textarea
                id="crm-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="w-full"
              />
            </FormField>
            <FormField
              label="Âmbito"
              htmlFor="crm-scope"
              hint="Sem departamentos escolhidos, o run abrange todos os colaboradores activos."
            >
              <div
                id="crm-scope"
                className="max-h-40 overflow-y-auto rounded-card border border-border"
              >
                {depLoading ? (
                  <div className="p-3">
                    <Skeleton
                      rows={3}
                      wrapperClassName="space-y-2"
                      itemClassName="h-8 rounded-card bg-surface-sunken"
                    />
                  </div>
                ) : depOptions.length === 0 ? (
                  <EmptyState variant="inline" title="Sem departamentos" />
                ) : (
                  <>
                    <label className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2">
                      <Checkbox
                        checked={depIds.size === 0}
                        onChange={() => setDepIds(new Set())}
                      />
                      <span className="font-body text-sm font-semibold text-ink">
                        Todos
                      </span>
                    </label>
                    {depOptions.map((d) => (
                      <label
                        key={d.value}
                        className="flex cursor-pointer items-center gap-3 border-b border-border px-3 py-2 last:border-0"
                      >
                        <Checkbox
                          checked={depIds.has(d.value)}
                          onChange={() => toggleDep(d.value)}
                        />
                        <span className="font-body text-sm text-ink">
                          {d.label}
                        </span>
                      </label>
                    ))}
                  </>
                )}
              </div>
            </FormField>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            onClick={handleSubmit}
            disabled={!valid}
            loading={create.isPending}
          >
            Criar
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
