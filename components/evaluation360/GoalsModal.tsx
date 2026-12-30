// components/evaluation360/GoalsModal.tsx
// Metas de desempenho de um colaborador (GET/POST /evaluation360/goals,
// PATCH goals/:id/progress, DELETE goals/:id). O gestor directo e RH/ADMIN
// criam, registam o resultado e apagam; o próprio só consulta (readOnly).
// Cada alteração recalcula a matriz 9 box no backend.

'use client';

import { platformCurrency } from '@/lib/format';
import { useState } from 'react';
import { Target, Trash2 } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select, type SelectItemOption } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/providers/ToastProvider';

interface PerformanceCycleRow {
  id: number;
  name: string;
  status: string;
}

interface GoalRow {
  id: number;
  title: string;
  description: string | null;
  targetValue: number;
  currentValue: number;
  progress: number;
  weight: number;
  unit: string | null;
  status: string;
  notes: string | null;
  dueDate: string | null;
}

export interface GoalsModalProps {
  userId: number;
  userName: string;
  /** Ciclo pré-seleccionado (ex.: o da avaliação pendente). */
  initialCycleId?: number;
  /** O próprio colaborador só consulta. */
  readOnly?: boolean;
  onClose: () => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-PT');
}

function GoalItem({
  goal,
  readOnly,
  onChanged,
}: {
  goal: GoalRow;
  readOnly: boolean;
  onChanged: () => void;
}) {
  const notify = useToast();
  const [value, setValue] = useState(String(goal.currentValue));
  const unit = goal.unit ? ` ${goal.unit}` : '';

  const save = useApiMutation(
    (currentValue: number) =>
      apiClient.patch(`/evaluation360/goals/${goal.id}/progress`, {
        currentValue,
      }),
    {
      invalidateKeys: [queryKeys.evaluation360.nineBoxMatrix({})],
      onSuccess: () => {
        notify({ title: 'Resultado registado', intent: 'success' });
        onChanged();
      },
      onError: (e) =>
        notify({
          title: 'Não foi possível registar',
          description: e.message,
          intent: 'danger',
        }),
    },
  );
  const remove = useApiMutation(
    () => apiClient.delete(`/evaluation360/goals/${goal.id}`),
    {
      invalidateKeys: [queryKeys.evaluation360.nineBoxMatrix({})],
      onSuccess: () => {
        notify({ title: 'Meta apagada', intent: 'success' });
        onChanged();
      },
      onError: (e) =>
        notify({
          title: 'Não foi possível apagar',
          description: e.message,
          intent: 'danger',
        }),
    },
  );

  const num = Number(value);
  const valueInvalid = value.trim() === '' || !Number.isFinite(num) || num < 0;

  return (
    <li className="rounded-card border border-border p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-ink">{goal.title}</div>
          {goal.description && (
            <div className="mt-0.5 text-xs text-ink-muted">
              {goal.description}
            </div>
          )}
          <div className="mt-1 text-xs text-ink-faint">
            Alvo: {goal.targetValue}
            {unit} · Peso {goal.weight}
            {goal.dueDate ? ` · até ${formatDate(goal.dueDate)}` : ''}
          </div>
        </div>
        {!readOnly && (
          <Button
            intent="ghost"
            aria-label={`Apagar a meta ${goal.title}`}
            onClick={() => remove.mutate(undefined)}
            loading={remove.isPending}
          >
            <Trash2 size={16} aria-hidden />
          </Button>
        )}
      </div>

      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-surface-sunken"
        role="progressbar"
        aria-valuenow={goal.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progresso da meta ${goal.title}`}
      >
        <div
          className="h-full rounded-full bg-brand"
          style={{ width: `${goal.progress}%` }}
        />
      </div>
      <div className="mt-1 text-xs text-ink-muted">
        {goal.progress}% · actual {goal.currentValue}
        {unit}
      </div>

      {!readOnly && (
        <div className="mt-3 flex items-end gap-3">
          <div className="w-40">
            <FormField label="Resultado actual" htmlFor={`goal-cur-${goal.id}`}>
              <Input
                id={`goal-cur-${goal.id}`}
                type="number"
                min={0}
                step="any"
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </FormField>
          </div>
          <Button
            onClick={() => save.mutate(num)}
            loading={save.isPending}
            disabled={valueInvalid}
          >
            Registar
          </Button>
        </div>
      )}
    </li>
  );
}

function NewGoalForm({
  userId,
  cycleId,
  onCreated,
}: {
  userId: number;
  cycleId: number;
  onCreated: () => void;
}) {
  const notify = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('');
  const [unit, setUnit] = useState('');
  const [weight, setWeight] = useState('100');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');

  const create = useApiMutation(
    (body: Record<string, unknown>) =>
      apiClient.post('/evaluation360/goals', body),
    {
      invalidateKeys: [queryKeys.evaluation360.nineBoxMatrix({})],
      onSuccess: () => {
        notify({ title: 'Meta criada', intent: 'success' });
        setTitle('');
        setDescription('');
        setTarget('');
        setUnit('');
        setWeight('100');
        setDueDate('');
        setError('');
        onCreated();
      },
      onError: (e) => setError(e.message || 'Não foi possível criar a meta.'),
    },
  );

  const targetNum = Number(target);
  const weightNum = Number(weight);
  const targetInvalid =
    target.trim() === '' || !Number.isFinite(targetNum) || targetNum <= 0;
  const weightInvalid =
    !Number.isFinite(weightNum) || weightNum < 1 || weightNum > 1000;

  const submit = () => {
    if (create.isPending) return;
    setError('');
    const body: Record<string, unknown> = {
      userId,
      cycleId,
      title: title.trim(),
      targetValue: targetNum,
      weight: weightNum,
    };
    if (description.trim()) body.description = description.trim();
    if (unit.trim()) body.unit = unit.trim();
    if (dueDate) body.dueDate = dueDate;
    create.mutate(body);
  };

  return (
    <div className="space-y-3 rounded-card border border-dashed border-border p-4">
      <div className="text-sm font-semibold text-ink">Nova meta</div>
      {error && (
        <AlertCard
          variant="danger"
          compact
          title="Não foi possível criar a meta"
          message={error}
        />
      )}
      <FormField label="Título" htmlFor="goal-title">
        <Input
          id="goal-title"
          maxLength={200}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </FormField>
      <FormField label="Descrição" htmlFor="goal-desc" hint="Opcional.">
        <Textarea
          id="goal-desc"
          rows={2}
          maxLength={2000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Valor-alvo" htmlFor="goal-target">
          <Input
            id="goal-target"
            type="number"
            min={0}
            step="any"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </FormField>
        <FormField
          label="Unidade"
          htmlFor="goal-unit"
          hint={`Ex.: %, ${platformCurrency()}, vendas.`}
        >
          <Input
            id="goal-unit"
            maxLength={30}
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          />
        </FormField>
        <FormField label="Peso" htmlFor="goal-weight" hint="1 a 1000.">
          <Input
            id="goal-weight"
            type="number"
            min={1}
            max={1000}
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </FormField>
        <FormField label="Prazo" htmlFor="goal-due" hint="Opcional.">
          <Input
            id="goal-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </FormField>
      </div>
      <div className="flex justify-end">
        <Button
          onClick={submit}
          loading={create.isPending}
          disabled={!title.trim() || targetInvalid || weightInvalid}
        >
          Adicionar meta
        </Button>
      </div>
    </div>
  );
}

export function GoalsModal({
  userId,
  userName,
  initialCycleId,
  readOnly = false,
  onClose,
}: GoalsModalProps) {
  const [cycleId, setCycleId] = useState(
    initialCycleId ? String(initialCycleId) : '',
  );

  const { data: cycles = [] } = useApiQuery<PerformanceCycleRow[]>(
    queryKeys.evaluation360.performanceCycles(),
    '/evaluation360/performance-cycles',
    { staleTime: STALE_TIME.DYNAMIC, enabled: !readOnly },
  );
  const items: SelectItemOption[] = cycles.map((c) => ({
    value: String(c.id),
    label: c.status === 'ACTIVE' ? c.name : `${c.name} (fechado)`,
  }));
  const selectedCycle = cycles.find((c) => String(c.id) === cycleId);
  const canWrite = !readOnly && selectedCycle?.status === 'ACTIVE';

  const goalsKey = queryKeys.evaluation360.goals(userId, cycleId);
  const { data, isLoading, isError, refetch } = useApiQuery<GoalRow[]>(
    goalsKey,
    '/evaluation360/goals',
    {
      params: { userId, ...(cycleId ? { cycleId: Number(cycleId) } : {}) },
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
  const goals = data ?? [];

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={readOnly ? 'As minhas metas' : `Metas — ${userName}`}
        className="max-w-2xl"
      >
        <div className="mt-4 max-h-[70vh] space-y-4 overflow-y-auto pr-1">
          {!readOnly && (
            <div className="max-w-xs">
              <div className="mb-1 text-xs font-semibold text-ink-muted">
                Ciclo de desempenho
              </div>
              <Select
                variant="underline"
                items={items}
                value={cycleId}
                onValueChange={setCycleId}
                placeholder="Escolhe um ciclo"
              />
            </div>
          )}

          {isError ? (
            <AlertCard
              variant="danger"
              title="Não foi possível carregar as metas"
              message="Tenta de novo dentro de instantes."
              actionLabel="Tentar de novo"
              onAction={() => void refetch()}
            />
          ) : isLoading ? (
            <Skeleton
              rows={2}
              wrapperClassName="space-y-2"
              itemClassName="h-20 bg-surface-sunken rounded-card"
            />
          ) : goals.length === 0 ? (
            <EmptyState
              icon={Target}
              title="Sem metas"
              description={
                readOnly
                  ? 'O teu gestor ainda não definiu metas para ti.'
                  : 'Ainda não há metas neste ciclo. Adiciona a primeira abaixo.'
              }
            />
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {goals.map((g) => (
                <GoalItem
                  key={g.id}
                  goal={g}
                  readOnly={!canWrite && (readOnly || !selectedCycle)}
                  onChanged={() => void refetch()}
                />
              ))}
            </ul>
          )}

          {!readOnly && selectedCycle && !canWrite && (
            <AlertCard
              variant="info"
              compact
              title="Ciclo fechado"
              message="Só é possível criar metas em ciclos activos."
            />
          )}
          {canWrite && (
            <NewGoalForm
              userId={userId}
              cycleId={Number(cycleId)}
              onCreated={() => void refetch()}
            />
          )}
        </div>
        <div className="mt-6 flex justify-end">
          <Button intent="ghost" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
