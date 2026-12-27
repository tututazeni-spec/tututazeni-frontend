// components/compliance/PolicyFormModal.tsx
// Modal "Nova política" / "Editar política" (17.2). Espelha CreatePolicyDto/UpdatePolicyDto em
// src/compliance/policies/policies.dto.ts. Ao criar, o texto é a versão 1 (rascunho).

'use client';

import { useState } from 'react';
import { useDepartmentOptions } from '@/components/onboarding/planData';
import { useSavePolicy } from '@/hooks/useCompliance';
import { useToast } from '@/providers/ToastProvider';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { MultiCombobox } from '@/components/ui/MultiCombobox';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { AUDIENCE_ROLES, POLICY_CATEGORY } from './constants';
import { FormModal, optStr } from './shared';
import type { PolicyFormSource } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

export interface PolicyFormModalProps {
  policy?: PolicyFormSource;
  onClose: () => void;
}

const POLICY_FORM_MODAL_STEPS = [
  'Identificação',
  'Destinatários',
  'Texto',
] as const;

export function PolicyFormModal({ policy: p, onClose }: PolicyFormModalProps) {
  const notify = useToast();
  const { options: departments } = useDepartmentOptions();
  const [title, setTitle] = useState(p?.title ?? '');
  const [description, setDescription] = useState(p?.description ?? '');
  const [category, setCategory] = useState<string>(p?.category ?? 'OTHER');
  const [requiresAcceptance, setRequiresAcceptance] = useState(
    p?.requiresAcceptance ?? true,
  );
  const [deptIds, setDeptIds] = useState<string[]>(
    (p?.audienceDepartmentIds ?? []).map(String),
  );
  const [roles, setRoles] = useState<string[]>(p?.audienceRoles ?? []);
  const [content, setContent] = useState('');
  const [error, setError] = useState('');
  const save = useSavePolicy(p?.id);

  const submit = () => {
    setError('');
    if (!title.trim()) return setError('Indique o título da política.');
    if (!p && !content.trim()) return setError('Escreva o texto da política.');
    save.mutate(
      {
        title: title.trim(),
        description: optStr(description),
        category,
        requiresAcceptance,
        audienceDepartmentIds: deptIds.map(Number),
        audienceRoles: roles,
        ...(p ? {} : { content: content.trim() }),
      },
      {
        onSuccess: () => {
          notify({
            title: p ? 'Política atualizada' : 'Política criada em rascunho',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível guardar a política.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !title.trim()) return 'Indique o título da política.';
    return '';
  };
  const stepper = useStepper(POLICY_FORM_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={p ? 'Editar política' : 'Nova política'}
      description={
        p
          ? 'O texto edita-se nas versões; aqui altera os dados e o público-alvo.'
          : 'Fica em rascunho (versão 1). Depois envie-a para revisão e publique.'
      }
      onClose={onClose}
      onSubmit={submit}
      pending={save.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Título *" htmlFor="pol-title">
          <Input
            id="pol-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Categoria" htmlFor="pol-cat">
            <NativeSelect
              id="pol-cat"
              className="w-full"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {Object.entries(POLICY_CATEGORY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Aceite" htmlFor="pol-accept">
            <label className="flex items-center gap-2 pt-2 font-body text-sm text-ink">
              <Checkbox
                id="pol-accept"
                checked={requiresAcceptance}
                onChange={(e) => setRequiresAcceptance(e.target.checked)}
              />
              Exige aceite de cada colaborador
            </label>
          </FormField>
        </div>
        <FormField label="Descrição" htmlFor="pol-desc">
          <Input
            id="pol-desc"
            value={description}
            maxLength={1000}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Departamentos"
            htmlFor="pol-depts"
            hint="Sem seleção nos dois campos = todos os colaboradores."
          >
            <MultiCombobox
              label="Departamentos"
              items={departments}
              value={deptIds}
              onValueChange={setDeptIds}
            />
          </FormField>
          <FormField label="Perfis" htmlFor="pol-roles">
            <MultiCombobox
              label="Perfis"
              items={AUDIENCE_ROLES}
              value={roles}
              onValueChange={setRoles}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        {!p && (
          <FormField label="Texto da política *" htmlFor="pol-content">
            <Textarea
              id="pol-content"
              rows={10}
              maxLength={200000}
              className="w-full"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </FormField>
        )}
      </StepPanel>
    </FormModal>
  );
}
