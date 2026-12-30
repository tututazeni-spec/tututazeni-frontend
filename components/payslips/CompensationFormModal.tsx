// components/payslips/CompensationFormModal.tsx
// Criar / corrigir um registo de EmployeeCompensation.
//  - create sem userId  → pesquisa de colaborador (obrigatória)
//  - create com userId   → colaborador fixo (só-leitura)
//  - edit                → sem campo de colaborador; PUT /payroll/compensation/:id (body sem userId)
// create: POST /payroll/compensation fecha automaticamente a versão anterior.
// IBAN em claro é intencional (mesma política dos endpoints current/history).
'use client';

import { platformCurrency } from '@/lib/format';
import { useFormState } from '@/hooks/useFormState';
import { AlertCircle, X } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { Button, IconButton } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Combobox } from '@/components/ui/Combobox';
import { BANK_OPTIONS } from '@/components/users/createUserOptions';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { useToast } from '@/providers/ToastProvider';
import { useDirectoryUsers, type DirectoryUser } from './compensationData';
import type { EmployeeCompensation } from './types';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

export interface CompensationFormModalProps {
  mode: 'create' | 'edit';
  record?: EmployeeCompensation | null;
  userId?: number;
  onClose: () => void;
}

const today = () => new Date().toISOString().slice(0, 10);
const numOrNull = (s: string) => (s.trim() === '' ? null : Number(s));

interface CompensationFormModalFormValues {
  rawSearch: string;
  picked: DirectoryUser | null;
  baseSalary: string;
  foodAllowance: string;
  transportAllowance: string;
  bankName: string;
  iban: string;
  accountNumber: string;
  countryCode: string;
  effectiveFrom: string;
  submitError: string;
}

const COMPENSATION_FORM_MODAL_STEPS = [
  'Salário e subsídios',
  'Dados bancários',
] as const;

export function CompensationFormModal({
  mode,
  record,
  userId,
  onClose,
}: CompensationFormModalProps) {
  const editing = mode === 'edit';
  const notify = useToast();

  const fixedName = record?.user?.fullName;
  const { values: formValues, set: setField } =
    useFormState<CompensationFormModalFormValues>({
      rawSearch: '',
      picked: null,
      baseSalary:
        editing && record?.baseSalary != null ? String(record.baseSalary) : '',
      foodAllowance:
        record?.foodAllowance != null ? String(record.foodAllowance) : '',
      transportAllowance:
        record?.transportAllowance != null
          ? String(record.transportAllowance)
          : '',
      bankName: record?.bankName ?? '',
      iban: record?.iban ?? '',
      accountNumber: record?.accountNumber ?? '',
      countryCode: record?.countryCode ?? 'AO',
      effectiveFrom: editing
        ? (record?.effectiveFrom ?? '').slice(0, 10)
        : today(),
      submitError: '',
    });
  const {
    rawSearch,
    picked,
    baseSalary,
    foodAllowance,
    transportAllowance,
    bankName,
    iban,
    accountNumber,
    countryCode,
    effectiveFrom,
    submitError,
  } = formValues;
  const { users, loading: usersLoading } = useDirectoryUsers(
    rawSearch,
    '',
    !editing && userId == null && !picked && rawSearch.trim().length > 0,
  );

  // create-com-record ("Nova versão"): os dados bancários / subsídios são
  // herdados do registo actual (senão o POST escreve-os null e degrada o
  // pagamento), mas o salário base fica em branco de propósito — uma nova
  // versão implica uma cifra nova e deliberada. `editing` continua a ser
  // mode === 'edit'; isto NÃO é edição.

  const resolvedUserId = editing ? undefined : (userId ?? picked?.id);
  const baseValid =
    baseSalary.trim() !== '' &&
    Number(baseSalary) >= 0 &&
    (editing || resolvedUserId != null);

  const save = useApiMutation(
    (body: Record<string, unknown>) =>
      editing && record
        ? apiClient.put(`/payroll/compensation/${record.id}`, body)
        : apiClient.post('/payroll/compensation', body),
    {
      invalidateKeys: [queryKeys.payslips.all],
      onSuccess: () => {
        notify({
          title: editing ? 'Registo corrigido' : 'Compensação criada',
          intent: 'success',
        });
        onClose();
      },
      onError: (e: Error) =>
        setField(
          'submitError',
          e.message || 'Erro ao guardar. Tente novamente.',
        ),
    },
  );
  const loading = save.isPending;

  const handleSubmit = () => {
    if (!baseValid || loading) return;
    setField('submitError', '');
    const body: Record<string, unknown> = {
      baseSalary: Number(baseSalary),
      foodAllowance: numOrNull(foodAllowance),
      transportAllowance: numOrNull(transportAllowance),
      bankName: bankName.trim() || null,
      iban: iban.trim() || null,
      accountNumber: accountNumber.trim() || null,
      countryCode: countryCode.trim() || 'AO',
      effectiveFrom,
    };
    if (!editing) body.userId = resolvedUserId;
    save.mutate(body);
  };

  const stepper = useStepper(COMPENSATION_FORM_MODAL_STEPS);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={editing ? 'Corrigir registo de compensação' : 'Nova compensação'}
        description={
          editing
            ? undefined
            : 'A versão anterior deste colaborador é fechada automaticamente.'
        }
        className="max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          {editing && (
            <div className="flex items-start gap-2 rounded-card bg-warning-subtle p-3 text-sm text-warning-ink">
              <AlertCircle size={16} strokeWidth={1.75} className="mt-0.5" />
              <span>
                Isto corrige este registo no lugar — não cria uma nova versão
                nem mexe no histórico. Para uma mudança salarial com data, usa
                “Nova versão”.
              </span>
            </div>
          )}
          {submitError && (
            <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
              <AlertCircle size={16} strokeWidth={1.75} />
              {submitError}
            </div>
          )}

          <StepPanel stepper={stepper} index={0}>
            {!editing && (
              <FormField label="Colaborador *" htmlFor="cfm-user">
                {userId != null || picked ? (
                  <div className="flex items-center gap-2 rounded-control border-[1.5px] border-border-strong bg-surface px-2 py-1.5">
                    <span className="flex-1 truncate text-sm text-ink">
                      {picked?.fullName ?? fixedName ?? `#${userId}`}
                    </span>
                    {picked && userId == null && (
                      <IconButton
                        icon={X}
                        label="Remover colaborador"
                        intent="ghost"
                        size="compact"
                        type="button"
                        onClick={() => setField('picked', null)}
                      />
                    )}
                  </div>
                ) : (
                  <div className="relative">
                    <Input
                      variant="underline"
                      id="cfm-user"
                      value={rawSearch}
                      onChange={(e) => setField('rawSearch', e.target.value)}
                      placeholder="Pesquisar colaborador por nome ou email…"
                      className="w-full"
                      autoComplete="off"
                    />
                    {rawSearch.trim().length > 0 && (
                      <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-card border border-border bg-surface shadow-elevated">
                        {usersLoading && (
                          <div className="px-3 py-2 text-sm text-ink-muted">
                            A pesquisar…
                          </div>
                        )}
                        {!usersLoading && users.length === 0 && (
                          <EmptyState
                            variant="inline"
                            title="Nenhum colaborador encontrado"
                          />
                        )}
                        {users.map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => {
                              setField('picked', u);
                              setField('rawSearch', '');
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-primary-subtle"
                          >
                            <span className="truncate text-sm text-ink">
                              {u.fullName}
                            </span>
                            <span className="ml-auto truncate text-xs text-ink-faint">
                              {u.department?.name ?? u.email ?? ''}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </FormField>
            )}

            <div className="grid grid-cols-2 gap-3">
              <FormField
                label={`Salário base (${platformCurrency()}) *`}
                htmlFor="cfm-base"
              >
                <Input
                  id="cfm-base"
                  type="number"
                  step="any"
                  value={baseSalary}
                  onChange={(e) => setField('baseSalary', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField
                label="Em vigor desde"
                htmlFor="cfm-eff"
                hint={
                  editing
                    ? undefined
                    : 'A versão anterior é fechada automaticamente.'
                }
              >
                <Input
                  id="cfm-eff"
                  type="date"
                  value={effectiveFrom}
                  onChange={(e) => setField('effectiveFrom', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Subsídio de alimentação" htmlFor="cfm-food">
                <Input
                  id="cfm-food"
                  type="number"
                  step="any"
                  value={foodAllowance}
                  onChange={(e) => setField('foodAllowance', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="Subsídio de transporte" htmlFor="cfm-transport">
                <Input
                  id="cfm-transport"
                  type="number"
                  step="any"
                  value={transportAllowance}
                  onChange={(e) =>
                    setField('transportAllowance', e.target.value)
                  }
                  className="w-full"
                />
              </FormField>
            </div>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Banco" htmlFor="cfm-bank">
                <Combobox
                  items={BANK_OPTIONS}
                  value={bankName || undefined}
                  onValueChange={(v) => setField('bankName', v)}
                  placeholder="Selecionar…"
                  searchPlaceholder="Escreva para filtrar ou indicar outro…"
                  allowCustom
                />
              </FormField>
              <FormField
                label="IBAN"
                htmlFor="cfm-iban"
                hint="Só os 21 dígitos; o AO06 já está preenchido"
              >
                <div className="relative">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-body text-sm font-semibold text-ink"
                  >
                    AO06
                  </span>
                  <Input
                    id="cfm-iban"
                    inputMode="numeric"
                    maxLength={21}
                    placeholder="21 dígitos"
                    value={iban.replace(/^AO06/i, '')}
                    onChange={(e) => {
                      const digits = e.target.value
                        .replace(/\s+/g, '')
                        .replace(/^AO06/i, '')
                        .replace(/\D/g, '')
                        .slice(0, 21);
                      setField('iban', digits ? `AO06${digits}` : '');
                    }}
                    className="w-full pl-14 font-body"
                  />
                </div>
              </FormField>
              <FormField label="Nº de conta" htmlFor="cfm-acc">
                <Input
                  id="cfm-acc"
                  value={accountNumber}
                  onChange={(e) => setField('accountNumber', e.target.value)}
                  className="w-full"
                />
              </FormField>
              <FormField label="País" htmlFor="cfm-country">
                <Input
                  id="cfm-country"
                  value={countryCode}
                  onChange={(e) =>
                    setField('countryCode', e.target.value.toUpperCase())
                  }
                  className="w-full"
                />
              </FormField>
            </div>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            onClick={handleSubmit}
            disabled={!baseValid}
            loading={loading}
          >
            {editing ? 'Guardar' : 'Criar'}
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
