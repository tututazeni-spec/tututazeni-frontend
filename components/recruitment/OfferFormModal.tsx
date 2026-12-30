// components/recruitment/OfferFormModal.tsx
// Nova proposta / editar proposta (spec 2.10): candidato, cargo, remuneração, subsídios,
// benefícios, contrato, início, validade e condições especiais. O backend recusa salários
// acima do máximo aprovado na requisição.

'use client';

import { platformCurrency } from '@/lib/format';
import { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import {
  useApplications,
  useSaveOffer,
  type OfferInput,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Combobox } from '@/components/ui/Combobox';
import { usePositionOptions } from '@/components/competencies/modelFormData';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { CONTRACT_LABEL } from './constants';
import { TagListField } from './TagListField';
import {
  CAREER_PROGRESSION_OPTIONS,
  COMPANY_OFFER_OPTIONS,
  CURRENCY_OPTIONS,
  OFFER_BENEFIT_OPTIONS,
  OFFER_SUBSIDY_OPTIONS,
} from './vacancyOptions';
import type { Offer } from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

export interface OfferFormModalProps {
  offer?: Offer;
  /** Candidatura pré-escolhida. */
  applicationId?: string;
  onClose: () => void;
}

const str = (v: string): string | undefined => v.trim() || undefined;

const MAX_ALLOWANCES = 20;

const inList = (list: { value: string }[], v: string) =>
  list.some((o) => o.value === v);

const STEPS = [
  'Candidatura e valores',
  'Subsídios',
  'Benefícios e condições',
] as const;

export function OfferFormModal({
  offer: o,
  applicationId: preset,
  onClose,
}: OfferFormModalProps) {
  const notify = useToast();
  const save = useSaveOffer(o?.id);
  const apps = useApplications({ page: 1, limit: 100, status: 'ACTIVE' });
  const [applicationId, setApplicationId] = useState(
    o?.applicationId ?? preset ?? '',
  );
  const [title, setTitle] = useState(o?.positionTitle ?? '');
  // Cargos já registados na plataforma; o valor guardado é o nome.
  const positions = usePositionOptions();
  const positionItems = [...new Set(positions.options.map((p) => p.label))].map(
    (name) => ({ value: name, label: name }),
  );
  const [currency, setCurrency] = useState(o?.currency ?? platformCurrency());
  const [salary, setSalary] = useState(o ? String(Number(o.salary)) : '');
  const [allowances, setAllowances] = useState(
    (o?.allowances ?? []).map((a) => ({
      name: a.name,
      amount: String(a.amount),
    })),
  );
  // A proposta guarda uma só lista de benefícios; os grupos separam-se pela origem.
  const saved = o?.benefits ?? [];
  const [companyOffer, setCompanyOffer] = useState(() =>
    saved.filter((b) => inList(COMPANY_OFFER_OPTIONS, b)),
  );
  const [progression, setProgression] = useState(() =>
    saved.filter((b) => inList(CAREER_PROGRESSION_OPTIONS, b)),
  );
  const [benefits, setBenefits] = useState(() =>
    saved.filter(
      (b) =>
        !inList(COMPANY_OFFER_OPTIONS, b) &&
        !inList(CAREER_PROGRESSION_OPTIONS, b),
    ),
  );
  const [contract, setContract] = useState<string>(o?.contractType ?? '');
  const [start, setStart] = useState(o?.startDate?.slice(0, 10) ?? '');
  const [until, setUntil] = useState(o?.validUntil?.slice(0, 10) ?? '');
  const [conditions, setConditions] = useState(o?.specialConditions ?? '');
  const [error, setError] = useState('');

  const validateStep = (s: number): string => {
    if (s === 0) {
      if (!applicationId) return 'Escolha a candidatura.';
      if (!title.trim()) return 'Indique o cargo.';
      if (!currency) return 'Escolha a moeda.';
      const sal = Number(salary);
      if (!Number.isFinite(sal) || sal < 0 || salary.trim() === '') {
        return 'Indique um salário válido.';
      }
    }
    if (s === 1) {
      const invalid = allowances.find(
        (a) => a.amount.trim() === '' || !(Number(a.amount) >= 0),
      );
      if (invalid) return `Indique o valor de «${invalid.name}».`;
      if (allowances.length > MAX_ALLOWANCES) {
        return `Máximo de ${MAX_ALLOWANCES} subsídios.`;
      }
    }
    return '';
  };

  const stepper = useStepper(STEPS, validateStep);

  const submit = () => {
    setError('');
    const problem = stepper.steps.map((_, s) => validateStep(s)).find(Boolean);
    if (problem) return setError(problem);
    const sal = Number(salary);
    const al = allowances.map((a) => ({
      name: a.name,
      amount: Number(a.amount),
    }));
    const ben = [...new Set([...benefits, ...companyOffer, ...progression])];
    const body: OfferInput = {
      applicationId,
      positionTitle: title.trim(),
      salary: sal,
      currency,
      allowances: al.length || o ? al : undefined,
      benefits: ben.length || o ? ben : undefined,
      contractType: str(contract),
      startDate: str(start),
      validUntil: str(until),
      specialConditions: str(conditions),
    };
    save.mutate(body, {
      onSuccess: () => {
        notify({
          title: o ? 'Proposta atualizada' : 'Proposta criada em rascunho',
          intent: 'success',
        });
        onClose();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível guardar a proposta.'),
    });
  };

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={o ? 'Editar proposta' : 'Nova proposta de emprego'}
        description="Depois de guardar, submeta a proposta à aprovação interna."
        className="max-h-[90vh] max-w-3xl overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
            >
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}
          <StepPanel stepper={stepper} index={0}>
            <FormField label="Candidatura *" htmlFor="of-app">
              <NativeSelect
                variant="underline"
                id="of-app"
                className="w-full"
                value={applicationId}
                disabled={Boolean(o) || Boolean(preset)}
                onChange={(e) => setApplicationId(e.target.value)}
              >
                <option value="">— Escolher —</option>
                {(apps.data?.data ?? []).map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.candidate.fullName}
                    {a.vacancy ? ` · ${a.vacancy.code}` : ''}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Cargo *" htmlFor="of-title">
                <Combobox
                  variant="underline"
                  allowCustom
                  items={positionItems}
                  value={title || undefined}
                  onValueChange={(v) => setTitle(v.slice(0, 200))}
                  placeholder={
                    positions.loading
                      ? 'A carregar cargos…'
                      : 'Escolher ou escrever o cargo…'
                  }
                  searchPlaceholder="Escreva para filtrar ou indicar outro…"
                />
              </FormField>
              <FormField label="Moeda *" htmlFor="of-currency">
                <NativeSelect
                  variant="underline"
                  id="of-currency"
                  className="w-full"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="">— Escolher —</option>
                  {CURRENCY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField
                label={`Salário base mensal${currency ? ` (${currency})` : ''} *`}
                htmlFor="of-sal"
              >
                <Input
                  variant="underline"
                  id="of-sal"
                  type="number"
                  min={0}
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                />
              </FormField>
              <FormField label="Tipo de contrato" htmlFor="of-contract">
                <NativeSelect
                  variant="underline"
                  id="of-contract"
                  className="w-full"
                  value={contract}
                  onChange={(e) => setContract(e.target.value)}
                >
                  <option value="">— Selecionar —</option>
                  {Object.entries(CONTRACT_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Data de início" htmlFor="of-start">
                <Input
                  variant="underline"
                  id="of-start"
                  type="date"
                  value={start}
                  onChange={(e) => setStart(e.target.value)}
                />
              </FormField>
              <FormField
                label="Válida até"
                htmlFor="of-until"
                hint="Obrigatória para enviar."
              >
                <Input
                  variant="underline"
                  id="of-until"
                  type="date"
                  value={until}
                  onChange={(e) => setUntil(e.target.value)}
                />
              </FormField>
            </div>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <TagListField
              variant="underline"
              id="of-allow"
              label="Subsídios"
              hint="Escolha da lista (ou escreva outro) e indique o valor de cada um."
              options={OFFER_SUBSIDY_OPTIONS}
              value={[]}
              onChange={([name]) =>
                setAllowances((l) =>
                  l.some((a) => a.name === name)
                    ? l
                    : [...l, { name, amount: '' }],
                )
              }
            />
            {allowances.length > 0 && (
              <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                {allowances.map((a) => (
                  <li key={a.name} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 font-body text-sm text-ink">
                      {a.name}
                    </span>
                    <Input
                      variant="underline"
                      type="number"
                      min={0}
                      className="w-28"
                      aria-label={`Valor de ${a.name}`}
                      placeholder={currency || 'Valor'}
                      value={a.amount}
                      onChange={(e) =>
                        setAllowances((l) =>
                          l.map((x) =>
                            x.name === a.name
                              ? { ...x, amount: e.target.value }
                              : x,
                          ),
                        )
                      }
                    />
                    <IconButton
                      icon={X}
                      label={`Remover ${a.name}`}
                      intent="ghost"
                      size="compact"
                      type="button"
                      onClick={() =>
                        setAllowances((l) => l.filter((x) => x.name !== a.name))
                      }
                    />
                  </li>
                ))}
              </ul>
            )}
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <TagListField
                variant="underline"
                id="of-ben"
                label="Benefícios"
                options={OFFER_BENEFIT_OPTIONS}
                value={benefits}
                onChange={setBenefits}
              />
              <TagListField
                variant="underline"
                id="of-offer"
                label="O que a empresa oferece"
                options={COMPANY_OFFER_OPTIONS}
                value={companyOffer}
                onChange={setCompanyOffer}
              />
              <TagListField
                variant="underline"
                id="of-prog"
                label="Progressão na carreira"
                options={CAREER_PROGRESSION_OPTIONS}
                value={progression}
                onChange={setProgression}
              />
              <FormField label="Condições especiais" htmlFor="of-cond">
                <Textarea
                  variant="underline"
                  id="of-cond"
                  rows={2}
                  className="w-full"
                  maxLength={3000}
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                />
              </FormField>
            </div>
          </StepPanel>
          <StepFooter stepper={stepper} onCancel={onClose}>
            <Button type="button" disabled={save.isPending} onClick={submit}>
              {save.isPending ? 'A guardar…' : 'Guardar'}
            </Button>
          </StepFooter>
        </div>
      </ModalContent>
    </Modal>
  );
}
