// components/labour-relations/OccurrenceFormModal.tsx
// Registo rápido de ocorrência (11.3). A descrição pede linguagem factual e objetiva.
'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import { FormModal, optStr } from '@/components/compliance/shared';
import { IconButton } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import {
  useCreateLrOccurrence,
  useLrOccurrenceTypes,
} from '@/hooks/useLabourRelations';
import { useToast } from '@/providers/ToastProvider';
import { PARTICIPANT_KIND, SEVERITY } from './constants';
import type { LrParticipantKind, LrSeverity } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

interface Picked {
  user: DirectoryUser;
  kind: LrParticipantKind;
}

const OCCURRENCE_FORM_MODAL_STEPS = [
  'Ocorrência',
  'Descrição',
  'Pessoas envolvidas',
] as const;

export function OccurrenceFormModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const types = useLrOccurrenceTypes();
  const create = useCreateLrOccurrence();
  const [typeId, setTypeId] = useState('');
  const [when, setWhen] = useState('');
  const [location, setLocation] = useState('');
  const [severity, setSeverity] = useState<LrSeverity>('LIGHT');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState<LrParticipantKind>('INVOLVED');
  const [candidate, setCandidate] = useState<DirectoryUser | null>(null);
  const [people, setPeople] = useState<Picked[]>([]);
  const [error, setError] = useState('');

  const addPerson = (u: DirectoryUser | null) => {
    setCandidate(null);
    if (u && !people.some((p) => p.user.id === u.id && p.kind === kind))
      setPeople((p) => [...p, { user: u, kind }]);
  };

  const submit = () => {
    setError('');
    if (!typeId) return setError('Escolha o tipo de ocorrência.');
    if (!when) return setError('Indique a data e hora dos factos.');
    if (description.trim().length < 10)
      return setError('Descreva os factos (mínimo 10 caracteres).');
    create.mutate(
      {
        typeId,
        occurredAt: new Date(when).toISOString(),
        location: optStr(location),
        severity,
        description: description.trim(),
        participants: people.map((p) => ({
          kind: p.kind,
          userId: p.user.id,
        })),
      },
      {
        onSuccess: () => {
          notify({ title: 'Ocorrência registada', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível registar.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !typeId) return 'Escolha o tipo de ocorrência.';
    if (s === 0 && !when) return 'Indique a data e hora dos factos.';
    if (s === 1 && description.trim().length < 10) {
      return 'Descreva os factos (mínimo 10 caracteres).';
    }
    return '';
  };
  const stepper = useStepper(OCCURRENCE_FORM_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Registar ocorrência"
      description="Registe só os factos, em linguagem objetiva. A triagem é feita por Administração/RH."
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      submitLabel="Registar"
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tipo" htmlFor="occ-type">
            <NativeSelect
              id="occ-type"
              className="w-full"
              value={typeId}
              onChange={(e) => setTypeId(e.target.value)}
            >
              <option value="">Selecione…</option>
              {(types.data ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Gravidade" htmlFor="occ-sev">
            <NativeSelect
              id="occ-sev"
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
          <FormField label="Data e hora dos factos" htmlFor="occ-when">
            <Input
              id="occ-when"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </FormField>
          <FormField label="Local" htmlFor="occ-loc">
            <Input
              id="occ-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField
          label="Descrição factual"
          htmlFor="occ-desc"
          hint="O que aconteceu, quando e onde. Sem opiniões nem juízos de valor."
        >
          <Textarea
            id="occ-desc"
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <div className="grid gap-4 sm:grid-cols-[160px_1fr] sm:items-end">
          <FormField label="Papel" htmlFor="occ-kind">
            <NativeSelect
              id="occ-kind"
              className="w-full"
              value={kind}
              onChange={(e) => setKind(e.target.value as LrParticipantKind)}
            >
              {Object.entries(PARTICIPANT_KIND).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <DepartmentUserPicker
            label="Pessoas envolvidas e testemunhas"
            htmlFor="occ-person"
            value={candidate}
            onChange={addPerson}
          />
        </div>
        {people.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {people.map((p) => (
              <span
                key={`${p.kind}-${p.user.id}`}
                className="inline-flex items-center gap-1 rounded-pill bg-surface-sunken px-2.5 py-0.5 font-body text-xs text-ink"
              >
                {p.user.fullName} · {PARTICIPANT_KIND[p.kind]}
                <IconButton
                  icon={X}
                  label={`Remover ${p.user.fullName}`}
                  intent="ghost"
                  size="compact"
                  type="button"
                  onClick={() => setPeople((l) => l.filter((x) => x !== p))}
                />
              </span>
            ))}
          </div>
        )}
      </StepPanel>
    </FormModal>
  );
}
