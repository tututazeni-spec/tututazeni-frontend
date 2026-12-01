// components/development-plans/PlanItemModals.tsx
// Modais "Adicionar acção", "Adicionar meta" e "Agendar checkpoint" do detalhe
// do PDI. Cada um chama o endpoint existente (POST /development-plans/actions,
// /goals e /checkpoints) e, no fim, pede ao detalhe para recarregar.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { ACTION_CFG } from './constants';

interface BaseModalProps {
  planId: number;
  onClose: () => void;
  onSuccess: () => void;
}

const ACTION_TYPE_ITEMS = Object.entries(ACTION_CFG).map(([value, c]) => ({
  value,
  label: c.label,
}));

const CHECKPOINT_TYPE_ITEMS = [
  { value: 'QUICK', label: 'Rápido' },
  { value: 'STRUCTURED', label: 'Estruturado' },
];

const GOAL_TYPES = [
  'Desenvolvimento de competência técnica',
  'Desenvolvimento de competência comportamental',
  'Conclusão de formação ou certificação',
  'Melhoria de desempenho',
  'Preparação para nova função',
  'Liderança e gestão de equipas',
  'Aprendizagem de idiomas',
  'Gestão de projectos',
  'Inovação e melhoria de processos',
  'Networking e mentoria',
];
const NO_GOAL = '__none__';
const GOAL_TYPE_OTHER = '__other__';
const GOAL_TYPE_ITEMS = [
  ...GOAL_TYPES.map((t) => ({ value: t, label: t })),
  { value: GOAL_TYPE_OTHER, label: 'Outro (escrever manualmente)' },
];

const SUCCESS_INDICATORS = [
  'Conclusão do curso ou formação',
  'Certificado obtido',
  'Nota de avaliação igual ou superior a 80%',
  'Melhoria na avaliação de desempenho',
  'Feedback positivo do gestor',
  'Projecto entregue dentro do prazo',
  'Aplicação prática no trabalho',
  'Aumento de produtividade',
  'Apresentação ou partilha à equipa',
  'Redução de erros ou retrabalho',
];

/** Número inteiro não negativo a partir de texto, ou undefined se vazio. */
function toInt(v: string): number | undefined {
  if (v.trim() === '') return undefined;
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function ErrorBanner({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
      <AlertCircle size={16} strokeWidth={1.75} />
      {message}
    </div>
  );
}

interface ShellProps {
  title: string;
  submitLabel: string;
  loading: boolean;
  error: string;
  onClose: () => void;
  onSubmit: () => void;
  children: React.ReactNode;
}

function ModalShell({
  title,
  submitLabel,
  loading,
  error,
  onClose,
  onSubmit,
  children,
}: ShellProps) {
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={title}
        className="max-h-[90vh] max-w-lg overflow-y-auto"
      >
        <div className="mt-4 space-y-4">
          <ErrorBanner message={error} />
          {children}
        </div>
        <div className="mt-6 flex gap-3 border-t border-border pt-4">
          <Button intent="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <div className="flex-1" />
          <Button onClick={onSubmit} loading={loading}>
            {submitLabel}
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}

function useCreate(
  planId: number,
  path: string,
  buildBody: () => Record<string, unknown>,
  { onClose, onSuccess }: Pick<BaseModalProps, 'onClose' | 'onSuccess'>,
  setError: (m: string) => void,
) {
  return useApiMutation(
    () => apiClient.post(`/development-plans/${path}`, buildBody()),
    {
      invalidateKeys: [queryKeys.developmentPlans.detail(planId)],
      onSuccess: () => {
        onSuccess();
        onClose();
      },
      onError: (e) => setError(e.message),
    },
  );
}

// ── Acção ─────────────────────────────────────────────────────────────────────

export function AddActionModal({ planId, onClose, onSuccess }: BaseModalProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('COURSE');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [hours, setHours] = useState('');
  const [mandatory, setMandatory] = useState(false);
  const [error, setError] = useState('');

  const create = useCreate(
    planId,
    'actions',
    () => ({
      planId,
      title: title.trim(),
      type,
      description: description.trim() || undefined,
      dueDate: dueDate || undefined,
      workloadHours: toInt(hours),
      mandatory,
    }),
    { onClose, onSuccess },
    setError,
  );

  const submit = () => {
    if (!title.trim()) {
      setError('Indique o título da acção');
      return;
    }
    setError('');
    create.mutate(undefined);
  };

  return (
    <ModalShell
      title="Adicionar acção"
      submitLabel="Adicionar acção"
      loading={create.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <FormField label="Título *" htmlFor="pi-action-title">
        <Input
          id="pi-action-title"
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full"
        />
      </FormField>
      <FormField label="Tipo *" htmlFor="pi-action-type">
        <Select
          items={ACTION_TYPE_ITEMS}
          value={type}
          onValueChange={setType}
          className="w-full"
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Prazo" htmlFor="pi-action-due">
          <Input
            id="pi-action-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full"
          />
        </FormField>
        <FormField label="Carga horária (h)" htmlFor="pi-action-hours">
          <Input
            id="pi-action-hours"
            type="number"
            min={0}
            value={hours}
            onChange={(e) => setHours(e.target.value)}
            className="w-full"
          />
        </FormField>
      </div>
      <FormField label="Descrição" htmlFor="pi-action-desc">
        <Textarea
          id="pi-action-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full resize-none"
        />
      </FormField>
      <label className="flex items-center gap-2 text-sm text-ink-muted">
        <Checkbox
          checked={mandatory}
          onChange={(e) => setMandatory(e.target.checked)}
        />
        Acção obrigatória
      </label>
    </ModalShell>
  );
}

// ── Meta ──────────────────────────────────────────────────────────────────────

export function AddGoalModal({ planId, onClose, onSuccess }: BaseModalProps) {
  const [goalType, setGoalType] = useState(GOAL_TYPES[0]);
  const [customTitle, setCustomTitle] = useState('');
  const [description, setDescription] = useState('');
  const [indicators, setIndicators] = useState<string[]>([]);
  const [customIndicator, setCustomIndicator] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');

  const title =
    goalType === GOAL_TYPE_OTHER ? customTitle.trim() : goalType;

  const toggleIndicator = (value: string) =>
    setIndicators((prev) =>
      prev.includes(value) ? prev.filter((i) => i !== value) : [...prev, value],
    );

  const addCustomIndicator = () => {
    const v = customIndicator.trim();
    if (v && !indicators.includes(v)) setIndicators((prev) => [...prev, v]);
    setCustomIndicator('');
  };

  const create = useCreate(
    planId,
    'goals',
    () => ({
      planId,
      title,
      description: description.trim() || undefined,
      successIndicator: indicators.length ? indicators.join('; ') : undefined,
      dueDate: dueDate || undefined,
    }),
    { onClose, onSuccess },
    setError,
  );

  const submit = () => {
    if (!title) {
      setError('Indique o tipo de meta');
      return;
    }
    setError('');
    create.mutate(undefined);
  };

  return (
    <ModalShell
      title="Adicionar meta"
      submitLabel="Adicionar meta"
      loading={create.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <FormField label="Tipo de meta *" htmlFor="pi-goal-type">
        <Select
          items={GOAL_TYPE_ITEMS}
          value={goalType}
          onValueChange={setGoalType}
          className="w-full"
        />
      </FormField>
      {goalType === GOAL_TYPE_OTHER && (
        <FormField label="Tipo de meta (manual) *" htmlFor="pi-goal-title">
          <Input
            id="pi-goal-title"
            value={customTitle}
            maxLength={200}
            onChange={(e) => setCustomTitle(e.target.value)}
            className="w-full"
          />
        </FormField>
      )}
      <FormField label="Indicadores de sucesso" htmlFor="pi-goal-indicator">
        <div className="space-y-2">
          <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-card border border-border p-3">
            {SUCCESS_INDICATORS.map((opt) => (
              <label
                key={opt}
                className="flex items-center gap-2 text-sm text-ink-muted"
              >
                <Checkbox
                  checked={indicators.includes(opt)}
                  onChange={() => toggleIndicator(opt)}
                />
                {opt}
              </label>
            ))}
            {indicators
              .filter((i) => !SUCCESS_INDICATORS.includes(i))
              .map((opt) => (
                <label
                  key={opt}
                  className="flex items-center gap-2 text-sm text-ink-muted"
                >
                  <Checkbox checked onChange={() => toggleIndicator(opt)} />
                  {opt}
                </label>
              ))}
          </div>
          <div className="flex gap-2">
            <Input
              id="pi-goal-indicator"
              value={customIndicator}
              placeholder="Escrever outro indicador"
              onChange={(e) => setCustomIndicator(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomIndicator();
                }
              }}
              className="w-full"
            />
            <Button intent="ghost" onClick={addCustomIndicator}>
              Adicionar
            </Button>
          </div>
        </div>
      </FormField>
      <FormField label="Prazo" htmlFor="pi-goal-due">
        <Input
          id="pi-goal-due"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="w-full"
        />
      </FormField>
      <FormField label="Descrição" htmlFor="pi-goal-desc">
        <Textarea
          id="pi-goal-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full resize-none"
        />
      </FormField>
    </ModalShell>
  );
}

// ── Checkpoint ────────────────────────────────────────────────────────────────

export function AddCheckpointModal({
  planId,
  goals = [],
  onClose,
  onSuccess,
}: BaseModalProps & { goals?: { id: number; title: string }[] }) {
  const [goalId, setGoalId] = useState(NO_GOAL);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('QUICK');
  const [scheduledAt, setScheduledAt] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const create = useCreate(
    planId,
    'checkpoints',
    () => ({
      planId,
      goalId: goalId === NO_GOAL ? undefined : Number(goalId),
      title: title.trim(),
      type,
      scheduledAt,
      description: description.trim() || undefined,
    }),
    { onClose, onSuccess },
    setError,
  );

  const submit = () => {
    if (!title.trim()) {
      setError('Indique o título do checkpoint');
      return;
    }
    if (!scheduledAt) {
      setError('Indique a data do checkpoint');
      return;
    }
    setError('');
    create.mutate(undefined);
  };

  return (
    <ModalShell
      title="Agendar checkpoint"
      submitLabel="Agendar checkpoint"
      loading={create.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
    >
      <FormField label="Meta associada" htmlFor="pi-cp-goal">
        <Select
          items={[
            { value: NO_GOAL, label: 'Sem meta (checkpoint geral)' },
            ...goals.map((g) => ({ value: String(g.id), label: g.title })),
          ]}
          value={goalId}
          onValueChange={setGoalId}
          className="w-full"
        />
      </FormField>
      <FormField label="Título *" htmlFor="pi-cp-title">
        <Input
          id="pi-cp-title"
          value={title}
          maxLength={200}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full"
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Data *" htmlFor="pi-cp-date">
          <Input
            id="pi-cp-date"
            type="date"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="w-full"
          />
        </FormField>
        <FormField label="Tipo" htmlFor="pi-cp-type">
          <Select
            items={CHECKPOINT_TYPE_ITEMS}
            value={type}
            onValueChange={setType}
            className="w-full"
          />
        </FormField>
      </div>
      <FormField label="Descrição" htmlFor="pi-cp-desc">
        <Textarea
          id="pi-cp-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full resize-none"
        />
      </FormField>
    </ModalShell>
  );
}
