// components/recruitment/OfferFormModal.tsx
// Nova proposta / editar proposta (spec 2.10): candidato, cargo, remuneração, subsídios,
// benefícios, contrato, início, validade e condições especiais. O backend recusa salários
// acima do máximo aprovado na requisição.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  useApplications,
  useSaveOffer,
  type OfferInput,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { CONTRACT_LABEL } from './constants';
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

/** «Subsídio de alimentação: 25000» por linha → lista. Devolve null se alguma linha for inválida. */
function parseAllowances(
  text: string,
): { name: string; amount: number }[] | null | undefined {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return undefined;
  const out: { name: string; amount: number }[] = [];
  for (const line of lines) {
    const idx = line.lastIndexOf(':');
    const amount = Number(line.slice(idx + 1).replace(/\s/g, ''));
    if (idx < 1 || !Number.isFinite(amount) || amount < 0) return null;
    out.push({ name: line.slice(0, idx).trim(), amount });
  }
  return out;
}

const STEPS = ['Candidatura e valores', 'Benefícios e condições'] as const;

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
  const [salary, setSalary] = useState(o ? String(Number(o.salary)) : '');
  const [allowances, setAllowances] = useState(
    (o?.allowances ?? []).map((a) => `${a.name}: ${a.amount}`).join('\n'),
  );
  const [benefits, setBenefits] = useState((o?.benefits ?? []).join('\n'));
  const [contract, setContract] = useState<string>(o?.contractType ?? '');
  const [start, setStart] = useState(o?.startDate?.slice(0, 10) ?? '');
  const [until, setUntil] = useState(o?.validUntil?.slice(0, 10) ?? '');
  const [conditions, setConditions] = useState(o?.specialConditions ?? '');
  const [error, setError] = useState('');

  const validateStep = (s: number): string => {
    if (s === 0) {
      if (!applicationId) return 'Escolha a candidatura.';
      if (!title.trim()) return 'Indique o cargo.';
      const sal = Number(salary);
      if (!Number.isFinite(sal) || sal < 0 || salary.trim() === '') {
        return 'Indique um salário válido.';
      }
    }
    if (s === 1 && parseAllowances(allowances) === null) {
      return 'Subsídios: use uma linha por subsídio no formato «Nome: valor».';
    }
    return '';
  };

  const stepper = useStepper(STEPS, validateStep);

  const submit = () => {
    setError('');
    const problem = stepper.steps.map((_, s) => validateStep(s)).find(Boolean);
    if (problem) return setError(problem);
    const sal = Number(salary);
    const al = parseAllowances(allowances) ?? undefined;
    const ben = benefits
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const body: OfferInput = {
      applicationId,
      positionTitle: title.trim(),
      salary: sal,
      allowances: al,
      benefits: ben.length ? ben : undefined,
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
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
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
                <Input
                  id="of-title"
                  value={title}
                  maxLength={200}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </FormField>
              <FormField label="Salário base mensal (Kz) *" htmlFor="of-sal">
                <Input
                  id="of-sal"
                  type="number"
                  min={0}
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                />
              </FormField>
              <FormField label="Tipo de contrato" htmlFor="of-contract">
                <NativeSelect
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
                  id="of-until"
                  type="date"
                  value={until}
                  onChange={(e) => setUntil(e.target.value)}
                />
              </FormField>
            </div>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <FormField
              label="Subsídios"
              htmlFor="of-allow"
              hint="Uma linha por subsídio: «Alimentação: 25000»."
            >
              <Textarea
                id="of-allow"
                rows={3}
                className="w-full"
                value={allowances}
                onChange={(e) => setAllowances(e.target.value)}
              />
            </FormField>
            <FormField label="Benefícios" htmlFor="of-ben" hint="Um por linha.">
              <Textarea
                id="of-ben"
                rows={3}
                className="w-full"
                value={benefits}
                onChange={(e) => setBenefits(e.target.value)}
              />
            </FormField>
            <FormField label="Condições especiais" htmlFor="of-cond">
              <Textarea
                id="of-cond"
                rows={2}
                className="w-full"
                maxLength={3000}
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
              />
            </FormField>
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
