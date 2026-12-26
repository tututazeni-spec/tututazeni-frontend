// components/development-plans/PlanItemModals.tsx
// Modais "Adicionar acção", "Adicionar meta" e "Agendar checkpoint" do detalhe
// do PDI. Cada um chama o endpoint existente (POST /development-plans/actions,
// /goals e /checkpoints) e, no fim, pede ao detalhe para recarregar.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { STALE_TIME } from '@/lib/queryClient';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
  type Stepper,
} from '@/components/ui/Stepper';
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

// O tipo do checkpoint combina um item de cada grupo.
const CP_FREQUENCY_ITEMS = [
  'Quinzenal',
  'Mensal',
  'Trimestral',
  'Semestral',
  'Anual',
].map((l) => ({ value: l, label: l }));
const CP_MODALITY_ITEMS = [
  'Autoavaliação (Individual)',
  'Reuniões 1:1 com o Líder',
  'Sessões com Mentor ou Coach',
  'Feedback 360º ou de Pares',
].map((l) => ({ value: l, label: l }));
const CP_FOCUS_ITEMS = [
  'Checkpoint de Execução (Outputs)',
  'Checkpoint de Impacto (Outcomes)',
  'Checkpoint de Recalibração',
].map((l) => ({ value: l, label: l }));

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

const ACTION_OBJECTIVES = [
  'Desenvolver competência técnica',
  'Desenvolver competência comportamental',
  'Obter certificação profissional',
  'Melhorar o desempenho na função actual',
  'Preparar para uma nova função',
  'Reforçar a liderança e gestão de equipas',
  'Melhorar a comunicação e o trabalho em equipa',
  'Dominar uma ferramenta ou tecnologia',
  'Melhorar a gestão do tempo e das prioridades',
  'Cumprir requisitos legais ou de conformidade',
];

const ACTION_INDICATORS = SUCCESS_INDICATORS;

const ACTION_TRAININGS = [
  'Liderança e gestão de equipas',
  'Comunicação eficaz',
  'Gestão de projectos',
  'Excel avançado',
  'Atendimento ao cliente',
  'Gestão do tempo e produtividade',
  'Segurança e saúde no trabalho',
  'Inglês profissional',
  'Análise de dados',
  'Negociação e resolução de conflitos',
];

const PRESET_NONE = '__none__';
const PRESET_OTHER = '__other__';

interface PresetFieldProps {
  label: string;
  id: string;
  options: string[];
  /** Escolha actual: PRESET_NONE, PRESET_OTHER ou uma das opções. */
  choice: string;
  onChoiceChange: (v: string) => void;
  custom: string;
  onCustomChange: (v: string) => void;
}

/** Lista de 10 opções + "Outro" com campo de texto manual. */
function PresetField({
  label,
  id,
  options,
  choice,
  onChoiceChange,
  custom,
  onCustomChange,
}: PresetFieldProps) {
  const items = [
    { value: PRESET_NONE, label: 'Não definir' },
    ...options.map((o) => ({ value: o, label: o })),
    { value: PRESET_OTHER, label: 'Outro (escrever manualmente)' },
  ];
  return (
    <FormField label={label} htmlFor={id}>
      <div className="space-y-2">
        <Select
          items={items}
          value={choice}
          onValueChange={onChoiceChange}
          className="w-full"
        />
        {choice === PRESET_OTHER && (
          <Input
            id={id}
            value={custom}
            maxLength={200}
            placeholder="Escrever manualmente"
            onChange={(e) => onCustomChange(e.target.value)}
            className="w-full"
          />
        )}
      </div>
    </FormField>
  );
}

function presetValue(choice: string, custom: string): string {
  if (choice === PRESET_NONE) return '';
  return (choice === PRESET_OTHER ? custom : choice).trim();
}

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
  /** Formulário por etapas: os filhos são `StepPanel` deste stepper. */
  stepper?: Stepper;
  children: React.ReactNode;
}

function ModalShell({
  title,
  submitLabel,
  loading,
  error,
  onClose,
  onSubmit,
  stepper,
  children,
}: ShellProps) {
  const submitButton = (
    <Button onClick={onSubmit} loading={loading}>
      {submitLabel}
    </Button>
  );
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={title}
        className="max-h-[90vh] max-w-lg overflow-y-auto"
      >
        {stepper && <ModalSteps stepper={stepper} />}
        <div className="mt-4 space-y-4">
          <ErrorBanner message={error} />
          {children}
        </div>
        {stepper ? (
          <StepFooter stepper={stepper} onCancel={onClose}>
            {submitButton}
          </StepFooter>
        ) : (
          <div className="mt-6 flex gap-3 border-t border-border pt-4">
            <Button intent="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <div className="flex-1" />
            {submitButton}
          </div>
        )}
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

const ACTION_STEPS = ['Ação', 'Objetivo e descrição'] as const;

export function AddActionModal({
  planId,
  goals = [],
  onClose,
  onSuccess,
}: BaseModalProps & { goals?: { id: number; title: string }[] }) {
  const [goalId, setGoalId] = useState(NO_GOAL);
  const [courseId, setCourseId] = useState(NO_GOAL);
  const [title, setTitle] = useState('');
  const [type, setType] = useState('COURSE');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [hours, setHours] = useState('');
  const [mandatory, setMandatory] = useState(false);
  const [objChoice, setObjChoice] = useState(PRESET_NONE);
  const [objCustom, setObjCustom] = useState('');
  const [indChoice, setIndChoice] = useState(PRESET_NONE);
  const [indCustom, setIndCustom] = useState('');
  const [trnChoice, setTrnChoice] = useState(PRESET_NONE);
  const [trnCustom, setTrnCustom] = useState('');
  const [error, setError] = useState('');

  const courses = useApiQuery<{ data: { id: number; title: string }[] }>(
    ['development-plans', 'action-modal', 'courses'],
    '/courses',
    {
      params: { limit: 100 },
      staleTime: STALE_TIME.SEMI_STATIC,
      enabled: type === 'COURSE',
    },
  );

  // O card lê estas linhas "Etiqueta: valor" da descrição (DetailView).
  const buildDescription = () => {
    const parts = [
      description.trim(),
      ...(
        [
          ['Objectivo', presetValue(objChoice, objCustom)],
          ['Indicador de sucesso', presetValue(indChoice, indCustom)],
          ['Formação recomendada', presetValue(trnChoice, trnCustom)],
        ] as const
      )
        .filter(([, v]) => v)
        .map(([l, v]) => `${l}: ${v}`),
    ].filter(Boolean);
    return parts.length ? parts.join('\n') : undefined;
  };

  const create = useCreate(
    planId,
    'actions',
    () => ({
      planId,
      title: title.trim(),
      goalId: goalId === NO_GOAL ? undefined : Number(goalId),
      courseId:
        type === 'COURSE' && courseId !== NO_GOAL
          ? Number(courseId)
          : undefined,
      type,
      description: buildDescription(),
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

  const stepper = useStepper(ACTION_STEPS, (step) =>
    step === 0 && !title.trim() ? 'Indique o título da acção' : '',
  );

  return (
    <ModalShell
      title="Adicionar acção"
      submitLabel="Adicionar acção"
      loading={create.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
      stepper={stepper}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Título *" htmlFor="pi-action-title">
          <Input
            id="pi-action-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full"
          />
        </FormField>
        <FormField label="Meta associada" htmlFor="pi-action-goal">
          <Select
            items={[
              { value: NO_GOAL, label: 'Sem meta' },
              ...goals.map((g) => ({ value: String(g.id), label: g.title })),
            ]}
            value={goalId}
            onValueChange={setGoalId}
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
        {type === 'COURSE' && (
          <FormField
            label="Curso (progresso automático)"
            htmlFor="pi-action-course"
          >
            <Select
              items={[
                { value: NO_GOAL, label: 'Sem curso associado' },
                ...(courses.data?.data ?? []).map((c) => ({
                  value: String(c.id),
                  label: c.title,
                })),
              ]}
              value={courseId}
              onValueChange={setCourseId}
              className="w-full"
            />
          </FormField>
        )}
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
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <PresetField
          label="Objectivo"
          id="pi-action-objective"
          options={ACTION_OBJECTIVES}
          choice={objChoice}
          onChoiceChange={setObjChoice}
          custom={objCustom}
          onCustomChange={setObjCustom}
        />
        <PresetField
          label="Indicador de sucesso"
          id="pi-action-indicator"
          options={ACTION_INDICATORS}
          choice={indChoice}
          onChoiceChange={setIndChoice}
          custom={indCustom}
          onCustomChange={setIndCustom}
        />
        <PresetField
          label="Formação recomendada"
          id="pi-action-training"
          options={ACTION_TRAININGS}
          choice={trnChoice}
          onChoiceChange={setTrnChoice}
          custom={trnCustom}
          onCustomChange={setTrnCustom}
        />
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
      </StepPanel>
    </ModalShell>
  );
}

// ── Meta ──────────────────────────────────────────────────────────────────────

const GOAL_STEPS = ['Meta e indicadores', 'Prazo e descrição'] as const;

export function AddGoalModal({
  planId,
  showCareerGoals = false,
  onClose,
  onSuccess,
}: BaseModalProps & { showCareerGoals?: boolean }) {
  const [careerGoalId, setCareerGoalId] = useState(NO_GOAL);
  const careerPlan = useApiQuery<{
    goals?: { id: number; title: string }[];
  } | null>(
    ['development-plans', 'goal-modal', 'career-plan'],
    '/career/me/plan',
    {
      staleTime: STALE_TIME.DYNAMIC,
      enabled: showCareerGoals,
    },
  );
  const [goalType, setGoalType] = useState(GOAL_TYPES[0]);
  const [customTitle, setCustomTitle] = useState('');
  const [description, setDescription] = useState('');
  const [indicators, setIndicators] = useState<string[]>([]);
  const [customIndicator, setCustomIndicator] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');

  const title = goalType === GOAL_TYPE_OTHER ? customTitle.trim() : goalType;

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
      careerGoalId: careerGoalId === NO_GOAL ? undefined : Number(careerGoalId),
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

  const stepper = useStepper(GOAL_STEPS, (step) =>
    step === 0 && !title ? 'Indique o tipo de meta' : '',
  );

  return (
    <ModalShell
      title="Adicionar meta"
      submitLabel="Adicionar meta"
      loading={create.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
      stepper={stepper}
    >
      <StepPanel stepper={stepper} index={0}>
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
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        {showCareerGoals && (
          <FormField
            label="Meta de carreira (progresso automático)"
            htmlFor="pi-goal-career"
          >
            <Select
              items={[
                { value: NO_GOAL, label: 'Sem meta de carreira' },
                ...(careerPlan.data?.goals ?? []).map((g) => ({
                  value: String(g.id),
                  label: g.title,
                })),
              ]}
              value={careerGoalId}
              onValueChange={setCareerGoalId}
              className="w-full"
            />
          </FormField>
        )}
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
      </StepPanel>
    </ModalShell>
  );
}

// ── Checkpoint ────────────────────────────────────────────────────────────────

const CHECKPOINT_STEPS = ['Checkpoint', 'Data e descrição'] as const;

export function AddCheckpointModal({
  planId,
  goals = [],
  onClose,
  onSuccess,
}: BaseModalProps & { goals?: { id: number; title: string }[] }) {
  const [goalId, setGoalId] = useState(NO_GOAL);
  const [frequency, setFrequency] = useState('');
  const [modality, setModality] = useState('');
  const [focus, setFocus] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const create = useCreate(
    planId,
    'checkpoints',
    () => ({
      planId,
      goalId: goalId === NO_GOAL ? undefined : Number(goalId),
      title: [frequency, modality, focus].filter(Boolean).join(' · '),
      scheduledAt,
      description: description.trim() || undefined,
    }),
    { onClose, onSuccess },
    setError,
  );

  const submit = () => {
    if (!frequency) {
      setError('Escolha a periodicidade do checkpoint');
      return;
    }
    if (!scheduledAt) {
      setError('Indique a data do checkpoint');
      return;
    }
    setError('');
    create.mutate(undefined);
  };

  const stepper = useStepper(CHECKPOINT_STEPS, (step) =>
    step === 0 && !frequency ? 'Escolha a periodicidade do checkpoint' : '',
  );

  return (
    <ModalShell
      title="Agendar checkpoint"
      submitLabel="Agendar checkpoint"
      loading={create.isPending}
      error={error}
      onClose={onClose}
      onSubmit={submit}
      stepper={stepper}
    >
      <StepPanel stepper={stepper} index={0}>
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
        <FormField label="Periodicidade *" htmlFor="pi-cp-frequency">
          <Select
            items={CP_FREQUENCY_ITEMS}
            value={frequency}
            onValueChange={setFrequency}
            placeholder="Escolher periodicidade"
            className="w-full"
          />
        </FormField>
        <FormField label="Modalidade" htmlFor="pi-cp-modality">
          <Select
            items={CP_MODALITY_ITEMS}
            value={modality}
            onValueChange={setModality}
            placeholder="Escolher modalidade"
            className="w-full"
          />
        </FormField>
        <FormField label="Checkpoint" htmlFor="pi-cp-focus">
          <Select
            items={CP_FOCUS_ITEMS}
            value={focus}
            onValueChange={setFocus}
            placeholder="Escolher checkpoint"
            className="w-full"
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Data *" htmlFor="pi-cp-date">
          <Input
            id="pi-cp-date"
            type="date"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="w-full"
          />
        </FormField>
        <FormField label="Descrição" htmlFor="pi-cp-desc">
          <Textarea
            id="pi-cp-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full resize-none"
          />
        </FormField>
      </StepPanel>
    </ModalShell>
  );
}

// ── Registar realização do checkpoint ─────────────────────────────────────────

const SELF_SCORE_ITEMS = [
  { value: '1', label: '1 — Muito abaixo do esperado' },
  { value: '2', label: '2 — Abaixo do esperado' },
  { value: '3', label: '3 — Dentro do esperado' },
  { value: '4', label: '4 — Acima do esperado' },
  { value: '5', label: '5 — Muito acima do esperado' },
];

export function CompleteCheckpointModal({
  planId,
  checkpoint,
  onClose,
  onSuccess,
}: BaseModalProps & { checkpoint: { id: number; title: string } }) {
  const [notes, setNotes] = useState('');
  const [selfScore, setSelfScore] = useState('');
  const [error, setError] = useState('');

  const complete = useApiMutation(
    () =>
      apiClient.patch('/development-plans/checkpoints/complete', {
        checkpointId: checkpoint.id,
        notes: notes.trim() || undefined,
        selfScore: selfScore ? Number(selfScore) : undefined,
      }),
    {
      invalidateKeys: [queryKeys.developmentPlans.detail(planId)],
      onSuccess: () => {
        onSuccess();
        onClose();
      },
      onError: (e) => setError(e.message),
    },
  );

  return (
    <ModalShell
      title="Registar realização do checkpoint"
      submitLabel="Marcar como realizado"
      loading={complete.isPending}
      error={error}
      onClose={onClose}
      onSubmit={() => {
        setError('');
        complete.mutate(undefined);
      }}
    >
      <p className="font-body text-sm font-semibold text-black">
        {checkpoint.title}
      </p>
      <FormField label="Autoavaliação" htmlFor="pi-cpc-score">
        <Select
          items={SELF_SCORE_ITEMS}
          value={selfScore}
          onValueChange={setSelfScore}
          placeholder="Escolher nota de 1 a 5"
          className="w-full"
        />
      </FormField>
      <FormField label="Notas" htmlFor="pi-cpc-notes">
        <Textarea
          id="pi-cpc-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={4}
          placeholder="O que foi tratado, conclusões e próximos passos"
          className="w-full resize-none"
        />
      </FormField>
    </ModalShell>
  );
}

// Decisão do gestor/RH sobre um PDI pendente: aprovar activa o plano; devolver
// volta a rascunho e o comentário diz ao colaborador o que corrigir.
export function DecidePlanModal({
  planId,
  decision,
  planName,
  onClose,
  onSuccess,
}: BaseModalProps & { decision: 'approve' | 'reject'; planName: string }) {
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const approving = decision === 'approve';

  const decide = useApiMutation(
    () =>
      apiClient.post('/development-plans/approve', {
        planId,
        decision,
        comment: comment.trim() || undefined,
      }),
    {
      invalidateKeys: [
        queryKeys.developmentPlans.detail(planId),
        queryKeys.developmentPlans.all,
      ],
      onSuccess: () => {
        onSuccess();
        onClose();
      },
      onError: (e) => setError(e.message),
    },
  );

  return (
    <ModalShell
      title={approving ? 'Aprovar PDI' : 'Devolver PDI para revisão'}
      submitLabel={approving ? 'Aprovar' : 'Devolver'}
      loading={decide.isPending}
      error={error}
      onClose={onClose}
      onSubmit={() => {
        if (!approving && !comment.trim()) {
          setError('Indique o motivo para o colaborador saber o que corrigir');
          return;
        }
        setError('');
        decide.mutate(undefined);
      }}
    >
      <p className="font-body text-sm font-semibold text-black">{planName}</p>
      <FormField
        label={approving ? 'Comentário (opcional)' : 'Motivo'}
        htmlFor="pi-decide-comment"
      >
        <Textarea
          id="pi-decide-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          placeholder={
            approving
              ? 'Nota para o colaborador'
              : 'O que deve ser corrigido antes de voltar a submeter'
          }
          className="w-full resize-none"
        />
      </FormField>
    </ModalShell>
  );
}
