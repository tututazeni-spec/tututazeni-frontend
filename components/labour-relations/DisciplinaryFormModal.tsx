// components/labour-relations/DisciplinaryFormModal.tsx
// Participação / pedido de abertura de processo disciplinar (passo 1 do fluxo, 11.2).
// A decisão de abrir ou arquivar é tomada depois, na análise preliminar.
'use client';

import { useState } from 'react';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import { FormModal } from '@/components/compliance/shared';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import {
  useCreateLrDisciplinary,
  useLrInfractions,
} from '@/hooks/useLabourRelations';
import { useToast } from '@/providers/ToastProvider';
import { SEVERITY } from './constants';
import type { LrDisciplinaryOrigin, LrSeverity } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type FormOrigin = Extract<LrDisciplinaryOrigin, 'MANAGER' | 'HR'>;

const ORIGINS: { value: FormOrigin; label: string }[] = [
  { value: 'HR', label: 'Recursos Humanos' },
  { value: 'MANAGER', label: 'Gestor' },
];

const DISCIPLINARY_FORM_MODAL_STEPS = [
  'Colaborador',
  'Infração',
  'Factos',
] as const;

export function DisciplinaryFormModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const notify = useToast();
  const infractions = useLrInfractions();
  const create = useCreateLrDisciplinary();
  const [employee, setEmployee] = useState<DirectoryUser | null>(null);
  const [origin, setOrigin] = useState<FormOrigin>('HR');
  const [infractionTypeId, setInfractionTypeId] = useState('');
  const [severity, setSeverity] = useState<LrSeverity>('LIGHT');
  const [knowledge, setKnowledge] = useState('');
  const [facts, setFacts] = useState('');
  const [error, setError] = useState('');

  const options = (infractions.data ?? []).filter((i) => i.isActive);

  const pickInfraction = (id: string) => {
    setInfractionTypeId(id);
    const t = options.find((i) => i.id === id);
    if (t) setSeverity(t.severity);
  };

  const submit = () => {
    setError('');
    if (!employee) return setError('Escolha o colaborador visado.');
    if (facts.trim().length < 10)
      return setError('Descreva os factos (mínimo 10 caracteres).');
    create.mutate(
      {
        employeeId: employee.id,
        origin,
        infractionTypeId: infractionTypeId || undefined,
        severity,
        factsSummary: facts.trim(),
        knowledgeAt: knowledge
          ? new Date(`${knowledge}T12:00:00`).toISOString()
          : undefined,
      },
      {
        onSuccess: (row) => {
          notify({ title: 'Pedido de abertura registado', intent: 'success' });
          onClose();
          onCreated(row.id);
        },
        onError: (e) => setError(e.message || 'Não foi possível registar.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !employee) return 'Escolha o colaborador visado.';
    if (s === 2 && facts.trim().length < 10) {
      return 'Descreva os factos (mínimo 10 caracteres).';
    }
    return '';
  };
  const stepper = useStepper(DISCIPLINARY_FORM_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Abrir processo disciplinar"
      description="Regista o pedido de abertura. A decisão de abrir ou arquivar é tomada na análise preliminar, por Administração/RH."
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      submitLabel="Registar pedido"
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <DepartmentUserPicker
          label="Colaborador visado"
          htmlFor="dis-employee"
          value={employee}
          onChange={setEmployee}
        />
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Origem do pedido" htmlFor="dis-origin">
            <NativeSelect
              id="dis-origin"
              className="w-full"
              value={origin}
              onChange={(e) => setOrigin(e.target.value as FormOrigin)}
            >
              {ORIGINS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Data em que a empresa teve conhecimento"
            htmlFor="dis-knowledge"
            hint="Conta para o prazo de prescrição. Se vazio, assume-se hoje."
          >
            <Input
              id="dis-knowledge"
              type="date"
              value={knowledge}
              onChange={(e) => setKnowledge(e.target.value)}
            />
          </FormField>
          <FormField label="Tipo de infração" htmlFor="dis-infraction">
            <NativeSelect
              id="dis-infraction"
              className="w-full"
              value={infractionTypeId}
              onChange={(e) => pickInfraction(e.target.value)}
            >
              <option value="">A definir na análise</option>
              {options.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Gravidade" htmlFor="dis-severity">
            <NativeSelect
              id="dis-severity"
              className="w-full"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as LrSeverity)}
            >
              {Object.entries(SEVERITY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <FormField
          label="Descrição factual"
          htmlFor="dis-facts"
          hint="O que aconteceu, quando e onde. Sem opiniões nem juízos de valor."
        >
          <Textarea
            id="dis-facts"
            rows={5}
            value={facts}
            onChange={(e) => setFacts(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}
