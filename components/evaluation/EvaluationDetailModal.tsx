// components/evaluation/EvaluationDetailModal.tsx
// "Ver"/"Editar" de uma linha da aba "Avaliações" — detalhe (pedidos
// irmãos SELF/MANAGER/PEER do mesmo colaborador+ciclo, resultado já
// submetido) + edição dos campos próprios da avaliação (nome, tipo,
// prazo, objectivos — docs/modulo_evaluation.md ponto 2, etapa 6).

'use client';

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Plus,
  RefreshCw,
  Star,
  Target,
  Trash2,
  Users,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import {
  DetailDivider,
  DetailHeader,
  DetailInfoRow,
  DetailSectionRow,
} from '@/components/ui/DetailCardParts';
import { Button, IconButton } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Textarea } from '@/components/ui/Textarea';
import {
  EVAL_TYPE_MAP,
  PURPOSE_LABEL,
  REQUEST_STATUS_MAP,
  STAGE_LABEL,
  STAGE_ORDER,
} from './constants';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  EvaluationObjective,
  EvaluationRequestDetail,
  OneOnOneMeetingView,
  OneOnOneMinutes,
} from './types';
import {
  ONE_ON_ONE_FIELDS,
  OneOnOneField,
  OneOnOneSummary,
} from './OneOnOneField';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateNumeric } from '@/lib/format';

export interface EvaluationDetailModalProps {
  requestId: number;
  editable: boolean;
  onClose: () => void;
}

/** Estados em pílula sólida (cor do estado + letra branca), como nos cartões. */
const SOLID_STATUS_MAP: StatusBadgeMap<string> = {
  PENDING: {
    label: REQUEST_STATUS_MAP.PENDING.label,
    cls: 'bg-[#9CA3AF] text-white',
  },
  IN_PROGRESS: {
    label: REQUEST_STATUS_MAP.IN_PROGRESS.label,
    cls: 'bg-[#2563EB] text-white',
  },
  COMPLETED: {
    label: REQUEST_STATUS_MAP.COMPLETED.label,
    cls: 'bg-[#12A150] text-white',
  },
  SKIPPED: {
    label: REQUEST_STATUS_MAP.SKIPPED.label,
    cls: 'bg-[#64748B] text-white',
  },
};

const PURPOSE_ITEMS = Object.entries(PURPOSE_LABEL).map(([value, label]) => ({
  value,
  label,
}));

function emptyObjective(): EvaluationObjective {
  return { objective: '' };
}

export function EvaluationDetailModal({
  requestId,
  editable,
  onClose,
}: EvaluationDetailModalProps) {
  const notify = useToast();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [objectives, setObjectives] = useState<EvaluationObjective[]>([]);
  const [oneOnOneAt, setOneOnOneAt] = useState('');
  const [minutes, setMinutes] = useState<
    OneOnOneMinutes & { actions?: string; nextMeetingDate?: string }
  >({});

  const { data, isLoading } = useApiQuery<EvaluationRequestDetail>(
    queryKeys.evaluation.requestDetail(requestId),
    `/evaluations/requests/${requestId}`,
  );

  const { data: oneOnOne } = useApiQuery<OneOnOneMeetingView | null>(
    queryKeys.evaluation.oneOnOne(requestId),
    `/evaluations/requests/${requestId}/one-on-one`,
    { enabled: editable },
  );

  useEffect(() => {
    if (!data) return;
    setName(data.name ?? '');
    setPurpose(data.purpose ?? '');
    setDueDate(data.dueDate ? data.dueDate.slice(0, 10) : '');
    setObjectives(data.objectives?.length ? data.objectives : []);
  }, [data]);

  const save = useApiMutation(
    () =>
      apiClient.patch(`/evaluations/requests/${requestId}`, {
        ...(name.trim() ? { name: name.trim() } : {}),
        ...(purpose ? { purpose } : {}),
        ...(dueDate ? { dueDate } : {}),
        objectives: objectives.filter((o) => o.objective.trim()),
      }),
    {
      invalidateKeys: [
        queryKeys.evaluation.requests(),
        queryKeys.evaluation.requestDetail(requestId),
      ],
      onSuccess: () => {
        notify({ title: 'Avaliação actualizada', intent: 'success' });
        setEditing(false);
      },
      onError: (e) =>
        notify({
          title: e instanceof Error ? e.message : 'Erro ao guardar.',
          intent: 'danger',
        }),
    },
  );

  const updateObjective = (i: number, patch: Partial<EvaluationObjective>) =>
    setObjectives((prev) =>
      prev.map((o, idx) => (idx === i ? { ...o, ...patch } : o)),
    );

  const advanceStage = useApiMutation(
    () =>
      apiClient.post(`/evaluations/requests/${requestId}/advance-stage`, {}),
    {
      invalidateKeys: [
        queryKeys.evaluation.requests(),
        queryKeys.evaluation.requestDetail(requestId),
      ],
      onSuccess: () => notify({ title: 'Etapa avançada', intent: 'success' }),
      onError: (e) =>
        notify({
          title: 'Ainda não é possível avançar a etapa',
          description: e.message || 'Não foi possível avançar a etapa.',
          intent: 'danger',
        }),
    },
  );

  // docs/modulo_evaluation.md ponto 10 — "Conversa 1:1"
  const scheduleOneOnOne = useApiMutation(
    () =>
      apiClient.post(`/evaluations/requests/${requestId}/one-on-one`, {
        scheduledAt: oneOnOneAt || new Date().toISOString(),
      }),
    {
      invalidateKeys: [queryKeys.evaluation.oneOnOne(requestId)],
      onSuccess: () =>
        notify({ title: 'Conversa 1:1 agendada', intent: 'success' }),
      onError: () =>
        notify({
          title: 'Não foi possível agendar a conversa 1:1.',
          intent: 'danger',
        }),
    },
  );

  const registerOneOnOne = useApiMutation(
    () =>
      apiClient.patch(`/evaluations/requests/${requestId}/one-on-one`, {
        discussionPoints: minutes.discussionPoints,
        strengths: minutes.strengths,
        developmentAreas: minutes.developmentAreas,
        commitments: minutes.commitments,
        objectivesSet: minutes.objectivesSet,
        actions: minutes.actions,
        observations: minutes.observations,
        nextMeetingDate: minutes.nextMeetingDate || undefined,
      }),
    {
      invalidateKeys: [
        queryKeys.evaluation.oneOnOne(requestId),
        queryKeys.evaluation.requestDetail(requestId),
      ],
      onSuccess: () =>
        notify({ title: 'Conversa 1:1 registada', intent: 'success' }),
      onError: () =>
        notify({
          title: 'Não foi possível registar a conversa 1:1.',
          intent: 'danger',
        }),
    },
  );

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={data ? `Avaliação — ${data.evaluated.fullName}` : 'Avaliação'}
        hideHeading
        navyClose
        className="max-w-4xl max-h-[90vh] overflow-y-auto"
      >
        {isLoading || !data ? (
          <Skeleton
            rows={4}
            wrapperClassName="mt-5 space-y-3"
            itemClassName="skeleton-shimmer h-12 rounded-card"
          />
        ) : (
          <div
            className="[&_.text-ink-faint]:!text-[color:var(--detail-label)] [&_.text-ink-muted]:!text-[color:var(--detail-label)] [&_.text-ink]:!text-[color:var(--detail-label)]"
            style={
              {
                '--detail-label': 'var(--color-brand-ink)',
              } as React.CSSProperties
            }
          >
            <DetailHeader
              name={data.evaluated.fullName}
              avatarUrl={data.evaluated.avatarUrl}
              subtitle={
                [data.evaluated.position?.name, data.evaluated.department?.name]
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
            >
              <StatusBadge
                value={data.status}
                map={SOLID_STATUS_MAP}
                variant="pill"
                className="!px-3 !py-1 font-semibold"
              />
              {data.dueDate &&
                data.status !== 'COMPLETED' &&
                new Date(data.dueDate) < new Date() && (
                  <span className="inline-flex items-center rounded-full bg-[#E5384F] px-3 py-1 text-xs font-semibold text-white">
                    Atrasada
                  </span>
                )}
              {data.stage && (
                <span className="text-sm text-ink-muted">
                  {STAGE_LABEL[data.stage] ?? data.stage}
                </span>
              )}
            </DetailHeader>

            <div className="mt-6 grid gap-6 md:grid-cols-[1fr_auto_1fr]">
              <div className="space-y-4">
                {editing ? (
                  <>
                    <FormField label="Nome da avaliação" htmlFor="ev-name">
                      <Input
                        id="ev-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full"
                      />
                    </FormField>
                    <FormField label="Tipo de avaliação" htmlFor="ev-purpose">
                      <Select
                        items={PURPOSE_ITEMS}
                        value={purpose}
                        onValueChange={setPurpose}
                        className="w-full"
                      />
                    </FormField>
                    <FormField label="Prazo" htmlFor="ev-due">
                      <Input
                        id="ev-due"
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full"
                      />
                    </FormField>
                  </>
                ) : (
                  <>
                    <DetailInfoRow icon={ClipboardList} label="Tipo">
                      {data.purpose ? PURPOSE_LABEL[data.purpose] : '—'}
                    </DetailInfoRow>
                    <DetailInfoRow icon={CalendarDays} label="Prazo">
                      {data.dueDate ? formatDateNumeric(data.dueDate) : '—'}
                    </DetailInfoRow>
                    <DetailInfoRow icon={RefreshCw} label="Ciclo">
                      {data.cycle?.name ?? '—'}
                    </DetailInfoRow>
                    <DetailInfoRow icon={Star} label="Resultado">
                      {data.result != null &&
                      Number.isFinite(Number(data.result))
                        ? Number(data.result).toFixed(1)
                        : '—'}
                    </DetailInfoRow>
                  </>
                )}
              </div>

              <DetailDivider />

              <div className="space-y-5">
                {/* Objetivos — ponto 2, etapa 6 */}
                <DetailSectionRow solidIcon icon={Target} label="Objetivos">
                  <div>
                    {editing && (
                      <div className="mb-2 flex justify-end">
                        <Button
                          size="sm"
                          intent="secondary"
                          onClick={() =>
                            setObjectives((p) => [...p, emptyObjective()])
                          }
                        >
                          <Plus size={14} strokeWidth={1.75} className="mr-1" />{' '}
                          Adicionar
                        </Button>
                      </div>
                    )}
                    {objectives.length === 0 && (
                      <EmptyState
                        variant="inline"
                        title="Sem objectivos definidos"
                      />
                    )}
                    <div className="space-y-2">
                      {objectives.map((o, i) =>
                        editing ? (
                          <div
                            key={i}
                            className="rounded-card border border-border p-3 space-y-2"
                          >
                            <div className="flex gap-2">
                              <Input
                                placeholder="Objectivo"
                                value={o.objective}
                                onChange={(e) =>
                                  updateObjective(i, {
                                    objective: e.target.value,
                                  })
                                }
                                className="flex-1"
                              />
                              <IconButton
                                icon={Trash2}
                                label="Remover objectivo"
                                size="sm"
                                onClick={() =>
                                  setObjectives((prev) =>
                                    prev.filter((_, idx) => idx !== i),
                                  )
                                }
                              />
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <Input
                                placeholder="Indicador"
                                value={o.indicator ?? ''}
                                onChange={(e) =>
                                  updateObjective(i, {
                                    indicator: e.target.value,
                                  })
                                }
                              />
                              <Input
                                placeholder="Meta"
                                value={o.target ?? ''}
                                onChange={(e) =>
                                  updateObjective(i, { target: e.target.value })
                                }
                              />
                              <Input
                                type="number"
                                placeholder="Peso %"
                                value={o.weight ?? ''}
                                onChange={(e) =>
                                  updateObjective(i, {
                                    weight: e.target.value
                                      ? Number(e.target.value)
                                      : undefined,
                                  })
                                }
                              />
                            </div>
                          </div>
                        ) : (
                          <div
                            key={i}
                            className="rounded-card border border-border p-3"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-sm text-ink">{o.objective}</p>
                              {o.weight !== undefined && (
                                <span className="inline-flex items-center rounded-full bg-[#2563EB] px-3 py-1 text-xs font-semibold text-white">
                                  {o.weight}%
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-ink-faint">
                              {[o.indicator, o.target]
                                .filter(Boolean)
                                .join(' · ') || '—'}
                            </p>
                            {o.achievedResult && (
                              <p className="text-xs text-ink-muted mt-1">
                                Resultado: {o.achievedResult}
                              </p>
                            )}
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                </DetailSectionRow>

                {/* Pedidos individuais (SELF/MANAGER/PEER) */}
                <DetailSectionRow solidIcon icon={Users} label="Avaliadores">
                  <div className="space-y-1.5">
                    {data.siblings.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 text-sm"
                      >
                        <span className="text-ink-muted">
                          {EVAL_TYPE_MAP[s.type]?.label ?? s.type} —{' '}
                          {s.evaluator?.fullName ?? '—'}
                        </span>
                        <StatusBadge
                          value={s.status}
                          map={SOLID_STATUS_MAP}
                          variant="pill"
                          className="font-semibold"
                        />
                      </div>
                    ))}
                  </div>
                </DetailSectionRow>
              </div>
            </div>

            <div className="mt-6 space-y-5">
              {/* Etapa actual do fluxo: concluídas a azul-marinho, actual a azul, seguintes vazias */}
              {data.stage && (
                <div className="space-y-2">
                  <p className="text-sm">
                    Etapa atual:{' '}
                    <span className="font-semibold">
                      {STAGE_LABEL[data.stage] ?? data.stage}
                    </span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {STAGE_ORDER.map((st, i) => {
                      const cur = STAGE_ORDER.indexOf(
                        data.stage as (typeof STAGE_ORDER)[number],
                      );
                      const state =
                        i < cur ? 'done' : i === cur ? 'current' : 'next';
                      return (
                        <span
                          key={st}
                          aria-current={
                            state === 'current' ? 'step' : undefined
                          }
                          className={`rounded-pill border-[1.5px] px-3.5 py-1.5 font-body text-sm font-semibold ${
                            state === 'done'
                              ? 'border-[#12A150] bg-[#12A150] !text-white'
                              : state === 'current'
                                ? 'border-[#2563EB] bg-[#2563EB] !text-white'
                                : 'border-border-strong bg-surface text-[color:var(--detail-label)]'
                          }`}
                        >
                          {STAGE_LABEL[st]}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Fluxo — docs/modulo_evaluation.md ponto 2 etapa 8 */}
              {editable && data.stage && data.stage !== 'DONE' && (
                <button
                  type="button"
                  className="rounded-pill border-[1.5px] border-border-strong bg-surface px-3.5 py-1.5 font-body text-sm font-semibold text-[color:var(--detail-label)] cursor-pointer disabled:pointer-events-none disabled:opacity-60"
                  disabled={advanceStage.isPending}
                  onClick={() => advanceStage.mutate(undefined)}
                >
                  Avançar para a próxima etapa{' '}
                  <ArrowRight
                    size={14}
                    strokeWidth={1.75}
                    className="ml-1 inline"
                  />
                </button>
              )}

              {/* Conversa 1:1 — docs/modulo_evaluation.md ponto 10 */}
              {editable && (
                <div className="rounded-card border border-border p-4 space-y-3">
                  <p className="text-sm text-ink">Conversa 1:1</p>
                  {!oneOnOne ? (
                    <div className="flex items-end gap-2">
                      <div className="flex-1">
                        <FormField label="Data" htmlFor="ev-1on1-date">
                          <Input
                            id="ev-1on1-date"
                            type="datetime-local"
                            value={oneOnOneAt}
                            onChange={(e) => setOneOnOneAt(e.target.value)}
                            className="w-full"
                          />
                        </FormField>
                      </div>
                      <Button
                        size="sm"
                        loading={scheduleOneOnOne.isPending}
                        onClick={() => scheduleOneOnOne.mutate(undefined)}
                      >
                        Agendar
                      </Button>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-ink-faint">
                        {oneOnOne.status === 'COMPLETED'
                          ? 'Registada em'
                          : 'Agendada para'}{' '}
                        {new Date(
                          oneOnOne.completedAt ?? oneOnOne.scheduledAt,
                        ).toLocaleString('pt')}
                      </p>
                      {oneOnOne.status === 'COMPLETED' ? (
                        <OneOnOneSummary
                          minutes={oneOnOne.minutes}
                          actionItems={oneOnOne.actionItems}
                          nextMeetingDate={oneOnOne.nextMeetingDate}
                        />
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-2">
                            {ONE_ON_ONE_FIELDS.map((f) => (
                              <OneOnOneField
                                key={f.key}
                                label={f.label}
                                options={f.options}
                                value={minutes[f.key] ?? ''}
                                onChange={(v) =>
                                  setMinutes((p) => ({ ...p, [f.key]: v }))
                                }
                              />
                            ))}
                            <Textarea
                              placeholder="Observações"
                              value={minutes.observations ?? ''}
                              onChange={(e) =>
                                setMinutes((p) => ({
                                  ...p,
                                  observations: e.target.value,
                                }))
                              }
                            />
                            <FormField
                              label="Próxima reunião"
                              htmlFor="ev-1on1-next"
                            >
                              <Input
                                id="ev-1on1-next"
                                type="date"
                                value={minutes.nextMeetingDate ?? ''}
                                onChange={(e) =>
                                  setMinutes((p) => ({
                                    ...p,
                                    nextMeetingDate: e.target.value,
                                  }))
                                }
                                className="w-full"
                              />
                            </FormField>
                          </div>
                          <Button
                            size="sm"
                            loading={registerOneOnOne.isPending}
                            onClick={() => registerOneOnOne.mutate(undefined)}
                          >
                            Registar Conversa
                          </Button>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 flex gap-3 border-t border-border pt-4">
          {editable && !editing && data && data.status !== 'COMPLETED' && (
            <Button
              intent="secondary"
              className="flex-1 justify-center"
              onClick={() => setEditing(true)}
            >
              Editar
            </Button>
          )}
          {editing ? (
            <>
              <Button
                intent="secondary"
                className="flex-1 justify-center"
                onClick={() => setEditing(false)}
              >
                Cancelar edição
              </Button>
              <Button
                className="flex-1 justify-center"
                loading={save.isPending}
                onClick={() => save.mutate(undefined)}
              >
                Guardar
              </Button>
            </>
          ) : (
            <Button className="flex-1 justify-center" onClick={onClose}>
              Fechar
            </Button>
          )}
        </div>
        {save.isError && (
          <div className="mt-3 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
            <AlertCircle size={16} strokeWidth={1.75} />
            Não foi possível guardar as alterações.
          </div>
        )}
      </ModalContent>
    </Modal>
  );
}
