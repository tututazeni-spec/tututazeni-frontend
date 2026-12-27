// components/talent-development/NewMentoringModal.tsx
// Formulário "Nova mentoria" — POST /talent/mentoring (ADMIN/RH/LIDER/GESTOR).
// Escolha de mentor e mentee a partir do diretório interno, objectivo,
// duração (1-24 meses) e mentoria reversa.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { useDirectoryUsers } from '@/components/competencies/modelFormData';
import type { DirectoryUser } from '@/components/users/types';
import type { MentoringPair } from './types';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

interface PersonPickerProps {
  id: string;
  label: string;
  selected: DirectoryUser | null;
  excludeId?: number;
  onSelect: (u: DirectoryUser | null) => void;
}

function PersonPicker({
  id,
  label,
  selected,
  excludeId,
  onSelect,
}: PersonPickerProps) {
  const [search, setSearch] = useState('');
  const { users, loading } = useDirectoryUsers(search, !selected);
  const list = users
    .filter((u) => u?.id != null && u.id !== excludeId)
    .slice(0, 8);

  if (selected)
    return (
      <FormField label={label} htmlFor={id}>
        <div className="flex items-center gap-2 rounded-card border border-border bg-surface px-3 py-2">
          <Avatar
            name={selected.fullName}
            url={selected.avatarUrl ?? undefined}
            size="sm"
          />
          <span className="min-w-0 flex-1 truncate text-sm text-ink">
            {selected.fullName}
          </span>
          <Button intent="ghost" size="sm" onClick={() => onSelect(null)}>
            Alterar
          </Button>
        </div>
      </FormField>
    );

  return (
    <FormField label={label} htmlFor={id}>
      <Input
        id={id}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full"
        placeholder="Pesquisar por nome ou email…"
        autoComplete="off"
      />
      <div className="mt-2 max-h-40 overflow-y-auto rounded-card border border-border bg-surface">
        {loading && (
          <div className="px-3 py-2 text-sm text-ink-muted">A pesquisar…</div>
        )}
        {!loading && list.length === 0 && (
          <div className="px-3 py-2 text-sm text-ink-muted">
            Nenhum colaborador encontrado.
          </div>
        )}
        {list.map((u) => (
          <Button
            key={u.id}
            intent="ghost"
            onClick={() => onSelect(u)}
            className="h-auto w-full justify-start gap-2 rounded-none px-3 py-2 text-left"
          >
            <Avatar
              name={u.fullName}
              url={u.avatarUrl ?? undefined}
              size="sm"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm text-ink">
                {u.fullName}
              </span>
              <span className="block truncate text-xs text-ink-faint">
                {u.department?.name ?? u.email ?? '—'}
              </span>
            </span>
          </Button>
        ))}
      </div>
    </FormField>
  );
}

export const MENTORING_OBJECTIVES = [
  'Desenvolver competências técnicas',
  'Desenvolver competências de liderança',
  'Preparar para uma promoção ou nova função',
  'Melhorar a comunicação e a gestão de conflitos',
  'Acelerar a integração na empresa',
  'Planear a evolução de carreira',
  'Partilhar conhecimento e experiência do negócio',
  'Reforçar a gestão do tempo e das prioridades',
  'Ampliar a rede de contactos interna',
  'Apoiar a transferência de conhecimento (mentoria reversa)',
] as const;

export interface NewMentoringModalProps {
  onClose: () => void;
  /** Mentoria em rascunho a editar; sem isto, cria uma nova. */
  editing?: MentoringPair;
  onSaved?: () => void;
}

const toDirectoryUser = (p: {
  id: number;
  fullName: string;
  avatarUrl?: string | null;
}): DirectoryUser => ({
  id: p.id,
  fullName: p.fullName,
  avatarUrl: p.avatarUrl ?? null,
});

function splitObjective(text?: string | null) {
  const parts = (text ?? '')
    .split('; ')
    .map((x) => x.trim())
    .filter(Boolean);
  const known = parts.filter((x) =>
    (MENTORING_OBJECTIVES as readonly string[]).includes(x),
  );
  return { known, custom: parts.filter((x) => !known.includes(x)).join('; ') };
}

const NEW_MENTORING_MODAL_STEPS = ['Pessoas', 'Objetivos', 'Plano'] as const;

export function NewMentoringModal({
  onClose,
  editing,
  onSaved,
}: NewMentoringModalProps) {
  const notify = useToast();
  const initial = splitObjective(editing?.objective);
  const [mentor, setMentor] = useState<DirectoryUser | null>(
    editing ? toDirectoryUser(editing.mentor) : null,
  );
  const [mentee, setMentee] = useState<DirectoryUser | null>(
    editing ? toDirectoryUser(editing.mentee) : null,
  );
  const [picked, setPicked] = useState<string[]>(initial.known);
  const [objective, setObjective] = useState(initial.custom);
  const [sessions, setSessions] = useState(
    editing?.totalSessions ? String(editing.totalSessions) : '',
  );
  const [months, setMonths] = useState(
    editing?.durationMonths ? String(editing.durationMonths) : '6',
  );
  const [reverse, setReverse] = useState(false);
  const [error, setError] = useState('');

  const create = useApiMutation(
    (body: {
      mentorId: number;
      menteeId: number;
      objective?: string;
      durationMonths: number;
      totalSessions?: number;
      reverseMentoring: boolean;
    }) =>
      editing
        ? apiClient.patch(`/talent/mentoring/${editing.id}`, body)
        : apiClient.post('/talent/mentoring', body),
    {
      invalidateKeys: [queryKeys.talentDevelopment.all],
      onSuccess: () => {
        notify({
          title: editing
            ? 'Mentoria atualizada'
            : 'Mentoria criada em rascunho',
          intent: 'success',
        });
        onSaved?.();
        onClose();
      },
      onError: (e) => setError(e.message || 'Erro ao criar a mentoria.'),
    },
  );

  const m = Number(months);
  const monthsValid = Number.isInteger(m) && m >= 1 && m <= 24;
  const n = Number(sessions);
  const sessionsValid =
    sessions === '' || (Number.isInteger(n) && n >= 1 && n <= 100);
  const canSave =
    sessionsValid && !!mentor && !!mentee && monthsValid && !create.isPending;

  const stepper = useStepper(NEW_MENTORING_MODAL_STEPS);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={editing ? 'Editar mentoria' : 'Nova mentoria'}
        description={
          editing
            ? 'Só as mentorias em rascunho podem ser editadas.'
            : 'A mentoria começa em rascunho; depois de publicada fica ativa e as sessões são criadas.'
        }
        className="max-h-[90vh] max-w-lg overflow-y-auto"
      >
        <ModalSteps stepper={stepper} />
        <div className="mt-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}
          <StepPanel stepper={stepper} index={0}>
            <PersonPicker
              id="mentoring-mentor"
              label="Mentor"
              selected={mentor}
              excludeId={mentee?.id}
              onSelect={setMentor}
            />
            <PersonPicker
              id="mentoring-mentee"
              label="Mentorado"
              selected={mentee}
              excludeId={mentor?.id}
              onSelect={setMentee}
            />
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-ink">
                Objectivos
              </legend>
              <div className="space-y-1.5 rounded-card border border-border bg-surface p-3">
                {MENTORING_OBJECTIVES.map((o) => (
                  <label
                    key={o}
                    className="flex items-start gap-2 text-sm text-ink"
                  >
                    <Checkbox
                      className="mt-0.5"
                      checked={picked.includes(o)}
                      onChange={(e) =>
                        setPicked((prev) =>
                          e.target.checked
                            ? [...prev, o]
                            : prev.filter((x) => x !== o),
                        )
                      }
                    />
                    {o}
                  </label>
                ))}
              </div>
            </fieldset>
            <FormField
              label="Outro objectivo (opcional)"
              htmlFor="mentoring-objective"
            >
              <Textarea
                id="mentoring-objective"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                rows={3}
                placeholder="Escreva aqui outro objectivo, se quiser"
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            <FormField
              label="Duração (meses)"
              htmlFor="mentoring-months"
              hint="Entre 1 e 24 meses."
              error={monthsValid ? undefined : 'Indique um valor entre 1 e 24.'}
            >
              <Input
                id="mentoring-months"
                type="number"
                min={1}
                max={24}
                value={months}
                onChange={(e) => setMonths(e.target.value)}
                className="w-32"
              />
            </FormField>
            <FormField
              label="Número de sessões"
              htmlFor="mentoring-sessions"
              hint="Obrigatório para publicar. Entre 1 e 100."
              error={
                sessionsValid ? undefined : 'Indique um valor entre 1 e 100.'
              }
            >
              <Input
                id="mentoring-sessions"
                type="number"
                min={1}
                max={100}
                value={sessions}
                onChange={(e) => setSessions(e.target.value)}
                className="w-32"
              />
            </FormField>
            <label className="flex items-center gap-2 text-sm text-ink">
              <Checkbox
                checked={reverse}
                onChange={(e) => setReverse(e.target.checked)}
              />
              Mentoria reversa
            </label>
          </StepPanel>
        </div>

        <StepFooter stepper={stepper} onCancel={onClose}>
          <Button
            disabled={!canSave}
            onClick={() => {
              if (!mentor || !mentee) return;
              setError('');
              create.mutate({
                mentorId: mentor.id,
                menteeId: mentee.id,
                objective:
                  [...picked, objective.trim()].filter(Boolean).join('; ') ||
                  undefined,
                durationMonths: m,
                totalSessions: sessions === '' ? undefined : n,
                reverseMentoring: reverse,
              });
            }}
          >
            {create.isPending
              ? 'A guardar…'
              : editing
                ? 'Guardar alterações'
                : 'Criar rascunho'}
          </Button>
        </StepFooter>
      </ModalContent>
    </Modal>
  );
}
