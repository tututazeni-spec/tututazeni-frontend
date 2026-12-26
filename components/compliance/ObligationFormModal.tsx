// components/compliance/ObligationFormModal.tsx
// Modal "Nova obrigação" / "Editar obrigação" (17.1). Espelha CreateObligationDto em
// src/compliance/obligations/obligations.dto.ts. A page só monta o modal quando aberto.

'use client';

import { useState } from 'react';
import { useSaveObligation } from '@/hooks/useCompliance';
import { useToast } from '@/providers/ToastProvider';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import { FREQUENCY_LABEL, OBLIGATION_CATEGORY } from './constants';
import { FormModal, dayToIso, optStr } from './shared';
import type { Obligation } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

export interface ObligationFormModalProps {
  obligation?: Obligation;
  /** Valores iniciais ao gerar a obrigação a partir de uma norma. */
  prefill?: Partial<
    Pick<
      Obligation,
      'title' | 'description' | 'category' | 'legalSource' | 'lawItemId'
    >
  >;
  onClose: () => void;
}

const OBLIGATION_FORM_MODAL_STEPS = [
  'Obrigação',
  'Responsável e descrição',
] as const;

export function ObligationFormModal({
  obligation: o,
  prefill,
  onClose,
}: ObligationFormModalProps) {
  const notify = useToast();
  const [title, setTitle] = useState(o?.title ?? prefill?.title ?? '');
  const [description, setDescription] = useState(
    o?.description ?? prefill?.description ?? '',
  );
  const [category, setCategory] = useState<string>(
    o?.category ?? prefill?.category ?? 'LABOR',
  );
  const [legalSource, setLegalSource] = useState(
    o?.legalSource ?? prefill?.legalSource ?? '',
  );
  const [frequency, setFrequency] = useState<string>(o?.frequency ?? 'ONCE');
  const [dueDate, setDueDate] = useState(o?.dueDate?.slice(0, 10) ?? '');
  const [ownerId, setOwnerId] = useState<number | undefined>(
    o?.ownerId ?? undefined,
  );
  const [error, setError] = useState('');
  const save = useSaveObligation(o?.id);

  const submit = () => {
    setError('');
    if (!title.trim()) return setError('Indique o título da obrigação.');
    if (frequency !== 'ONCE' && !dueDate) {
      return setError('Uma obrigação periódica precisa de um prazo.');
    }
    save.mutate(
      {
        title: title.trim(),
        description: optStr(description),
        category,
        legalSource: optStr(legalSource),
        frequency,
        dueDate: dayToIso(dueDate),
        ownerId,
        lawItemId: o?.lawItemId ?? prefill?.lawItemId ?? undefined,
      },
      {
        onSuccess: () => {
          notify({
            title: o ? 'Obrigação atualizada' : 'Obrigação criada',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível guardar a obrigação.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !title.trim()) return 'Indique o título da obrigação.';
    if (s === 0 && frequency !== 'ONCE' && !dueDate) {
      return 'Uma obrigação periódica precisa de um prazo.';
    }
    return '';
  };
  const stepper = useStepper(OBLIGATION_FORM_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={o ? 'Editar obrigação' : 'Nova obrigação'}
      description="Registe o que a lei ou um regulamento exige, o prazo e quem responde por isso."
      onClose={onClose}
      onSubmit={submit}
      pending={save.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Título *" htmlFor="ob-title">
          <Input
            id="ob-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Categoria" htmlFor="ob-cat">
            <NativeSelect
              id="ob-cat"
              className="w-full"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {Object.entries(OBLIGATION_CATEGORY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Periodicidade" htmlFor="ob-freq">
            <NativeSelect
              id="ob-freq"
              className="w-full"
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
            >
              {Object.entries(FREQUENCY_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Prazo" htmlFor="ob-due">
            <Input
              id="ob-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField
          label="Fonte legal"
          htmlFor="ob-src"
          hint="Lei e artigo de origem, ex.: Lei Geral do Trabalho, art. 98.º."
        >
          <Input
            id="ob-src"
            value={legalSource}
            maxLength={300}
            onChange={(e) => setLegalSource(e.target.value)}
          />
        </FormField>
        <FormField label="Responsável" htmlFor="ob-owner">
          <EmployeePicker
            id="ob-owner"
            value={ownerId}
            initialLabel={o?.ownerName ?? undefined}
            onChange={setOwnerId}
          />
        </FormField>
        <FormField label="Descrição" htmlFor="ob-desc">
          <Textarea
            id="ob-desc"
            rows={4}
            maxLength={5000}
            className="w-full"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}
