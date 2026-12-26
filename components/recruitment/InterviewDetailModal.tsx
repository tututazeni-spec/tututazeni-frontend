// components/recruitment/InterviewDetailModal.tsx
// Detalhe da entrevista: dados, entrevistadores, ficha de avaliação (só entrevistadores),
// consolidação (após submeter a sua ficha — avaliação cega) e ações do RH (reagendar,
// cancelar, registar falta). O backend aplica todas as regras (403/409).

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import {
  useInterview,
  useInterviewAction,
  useInterviewSummary,
  type InterviewAction,
} from '@/hooks/useRecruitment';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/providers/ToastProvider';
import { formatDateTime } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  CARD,
  FICHA_CLASS,
  Field,
  Group,
  Panel,
  Stat,
  TextBlock,
  fichaStyle,
} from './ficha';
import {
  INTERVIEW_MODE_LABEL,
  INTERVIEW_STATUS,
  INTERVIEW_TYPE_LABEL,
  RECOMMENDATION_LABEL,
  RECRUITMENT_ADMIN_ROLES,
} from './constants';
import type { Interview } from './types';

export interface InterviewDetailModalProps {
  id: string;
  onClose: () => void;
}

function Body({ i, onClose }: { i: Interview; onClose: () => void }) {
  const notify = useToast();
  const { data: me } = useCurrentUser();
  const role = useCurrentRole();
  const isAdmin = !!role && RECRUITMENT_ADMIN_ROLES.includes(role);
  const isParticipant = i.participants.some((p) => p.userId === me?.id);
  const mine = i.scorecards.find((s) => s.evaluatorId === me?.id);
  const act = useInterviewAction(i.id);
  const summary = useInterviewSummary(i.id, isAdmin || Boolean(mine));
  const [error, setError] = useState('');
  const [scores, setScores] = useState<Record<string, string>>(
    Object.fromEntries(
      i.criteria.map((c) => [
        c.name,
        mine?.scores[c.name] ? String(mine.scores[c.name]) : '',
      ]),
    ),
  );
  const [recommendation, setRecommendation] = useState<string>(
    mine?.recommendation ?? '',
  );
  const [comments, setComments] = useState(mine?.comments ?? '');
  const [newWhen, setNewWhen] = useState('');
  const [rescheduling, setRescheduling] = useState(false);

  const st = resolveBadge(INTERVIEW_STATUS, i.status);
  const started = new Date(i.scheduledAt).getTime() <= Date.now();
  const canScore =
    isParticipant &&
    started &&
    i.status !== 'CANCELLED' &&
    i.status !== 'NO_SHOW';

  const run = (v: InterviewAction, success: string, after?: () => void) => {
    setError('');
    act.mutate(v, {
      onSuccess: () => {
        notify({ title: success, intent: 'success' });
        after?.();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível concluir a ação.'),
    });
  };

  const submitScorecard = () => {
    const parsed: Record<string, number> = {};
    for (const c of i.criteria) {
      const n = Number(scores[c.name]);
      if (!Number.isInteger(n) || n < 1 || n > 5) {
        return setError(`Indique uma nota de 1 a 5 para «${c.name}».`);
      }
      parsed[c.name] = n;
    }
    if (!recommendation) return setError('Escolha a recomendação.');
    run(
      {
        action: 'scorecard',
        scores: parsed,
        recommendation,
        comments: comments.trim() || undefined,
      },
      'Ficha de avaliação guardada',
    );
  };

  return (
    <>
      <header className="px-5 pb-6 pt-14 md:px-8 md:pt-9">
        <div className="flex flex-wrap items-center gap-2 md:pr-10">
          {i.vacancy && (
            <span className="rounded-pill border border-[#0F1F3D]/20 bg-white/70 px-2.5 py-0.5 font-body text-xs font-semibold tracking-wide text-[#0F1F3D]">
              {i.vacancy.code}
            </span>
          )}
          <span
            className={`rounded-full px-3 py-0.5 font-body text-xs font-medium ${st.cls}`}
          >
            {st.label}
          </span>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <Avatar
            name={i.candidate.fullName}
            url={i.candidate.photoUrl ?? undefined}
            size="lg"
            className="h-24 w-24 shrink-0 text-2xl"
          />
          <div className="min-w-0">
            <h2 className="break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:text-[34px]">
              {i.candidate.fullName}
            </h2>
            <p className="mt-2 font-body text-[15px] leading-relaxed text-[#374151]">
              Entrevista · {INTERVIEW_TYPE_LABEL[i.type]}
            </p>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            label="Data e hora"
            value={formatDateTime(i.scheduledAt)}
            small
          />
          <Stat label="Duração" value={`${i.durationMinutes} min`} small />
          <Stat label="Modo" value={INTERVIEW_MODE_LABEL[i.mode]} small />
          <Stat
            label="Fichas"
            value={`${i.scorecardsSubmitted}/${i.participants.length}`}
          />
        </dl>
      </header>

      <div className="space-y-7 border-t border-[#0F1F3D]/10 px-5 py-6 md:px-8">
        <Group title="Identificação">
          <Panel>
            <Field
              label="Local / ligação"
              value={
                i.meetingUrl ? (
                  <a
                    href={i.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="break-all text-brand underline"
                  >
                    {i.meetingUrl}
                  </a>
                ) : (
                  i.location
                )
              }
            />
            <Field
              label="Entrevistadores"
              value={i.participants
                .map(
                  (p) =>
                    `${p.fullName ?? 'Utilizador'}${p.isLead ? ' (líder)' : ''}`,
                )
                .join(', ')}
            />
          </Panel>
          <TextBlock title="Notas" text={i.notes ?? null} />
        </Group>

        {canScore && (
          <Group
            title={
              mine ? 'A sua ficha de avaliação' : 'Preencher ficha de avaliação'
            }
          >
            <div className={CARD}>
              <div className="grid gap-3 sm:grid-cols-2">
                {i.criteria.map((c, idx) => (
                  <FormField
                    key={c.name}
                    label={`${c.name} (1–5)`}
                    htmlFor={`sc-${idx}`}
                  >
                    <NativeSelect
                      variant="underline"
                      id={`sc-${idx}`}
                      className="w-full"
                      value={scores[c.name] ?? ''}
                      onChange={(e) =>
                        setScores((s) => ({ ...s, [c.name]: e.target.value }))
                      }
                    >
                      <option value="">—</option>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </NativeSelect>
                  </FormField>
                ))}
              </div>
              <FormField label="Recomendação *" htmlFor="sc-rec">
                <NativeSelect
                  variant="underline"
                  id="sc-rec"
                  className="w-full"
                  value={recommendation}
                  onChange={(e) => setRecommendation(e.target.value)}
                >
                  <option value="">— Escolher —</option>
                  {Object.entries(RECOMMENDATION_LABEL).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField label="Comentários" htmlFor="sc-com">
                <Textarea
                  variant="underline"
                  id="sc-com"
                  rows={3}
                  className="w-full"
                  maxLength={5000}
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                />
              </FormField>
              <div className="flex justify-end">
                <Button
                  type="button"
                  disabled={act.isPending}
                  onClick={submitScorecard}
                >
                  Guardar ficha
                </Button>
              </div>
            </div>
          </Group>
        )}
        {isParticipant && !started && i.status === 'SCHEDULED' && (
          <p className="font-body text-sm text-ink-muted">
            A ficha fica disponível depois da entrevista.
          </p>
        )}

        {summary.data && (
          <Group title="Avaliações consolidadas">
            <div className={CARD}>
              <p className="font-body text-sm text-ink">
                Média ponderada:{' '}
                <strong>
                  {summary.data.averageScore === null
                    ? '—'
                    : `${summary.data.averageScore} / 5`}
                </strong>
                {' · '}
                {Object.entries(summary.data.recommendations)
                  .map(
                    ([k, n]) =>
                      `${RECOMMENDATION_LABEL[k as keyof typeof RECOMMENDATION_LABEL]}: ${n}`,
                  )
                  .join(' · ')}
              </p>
              <ul className="space-y-2">
                {summary.data.scorecards.map((s) => {
                  const who =
                    i.participants.find((p) => p.userId === s.evaluatorId)
                      ?.fullName ?? 'Utilizador';
                  return (
                    <li
                      key={s.id}
                      className="rounded-card border border-[#0F1F3D]/10 bg-white/70 p-3 font-body text-sm text-ink"
                    >
                      <strong>{who}</strong> ·{' '}
                      {RECOMMENDATION_LABEL[s.recommendation]} ·{' '}
                      {s.weightedScore ?? '—'} / 5
                      {s.comments && (
                        <p className="mt-1 whitespace-pre-wrap text-ink-muted">
                          {s.comments}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Group>
        )}
      </div>

      <footer className="sticky bottom-0 z-10 space-y-2 border-t border-[#0F1F3D]/10 bg-white/85 px-5 py-3 backdrop-blur md:px-8">
        {rescheduling && (
          <FormField label="Nova data e hora" htmlFor="rs-when">
            <Input
              variant="underline"
              id="rs-when"
              type="datetime-local"
              value={newWhen}
              onChange={(e) => setNewWhen(e.target.value)}
            />
          </FormField>
        )}
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
          >
            <AlertCircle size={16} strokeWidth={1.75} />
            {error}
          </div>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" intent="ghost" type="button" onClick={onClose}>
            Fechar
          </Button>
          {isAdmin && i.status === 'SCHEDULED' && (
            <>
              <Button
                size="sm"
                intent="ghostDanger"
                type="button"
                disabled={act.isPending}
                onClick={() =>
                  run({ action: 'cancel' }, 'Entrevista cancelada')
                }
              >
                Cancelar entrevista
              </Button>
              <Button
                size="sm"
                intent="ghost"
                type="button"
                disabled={act.isPending || !started}
                onClick={() => run({ action: 'no-show' }, 'Falta registada')}
              >
                Candidato faltou
              </Button>
              {!rescheduling ? (
                <Button
                  size="sm"
                  type="button"
                  onClick={() => setRescheduling(true)}
                >
                  Reagendar
                </Button>
              ) : (
                <Button
                  size="sm"
                  type="button"
                  disabled={act.isPending}
                  onClick={() => {
                    if (!newWhen)
                      return setError('Indique a nova data e hora.');
                    run(
                      {
                        action: 'reschedule',
                        scheduledAt: new Date(newWhen).toISOString(),
                      },
                      'Entrevista reagendada',
                      () => setRescheduling(false),
                    );
                  }}
                >
                  Confirmar novo horário
                </Button>
              )}
            </>
          )}
        </div>
      </footer>
    </>
  );
}

export function InterviewDetailModal({
  id,
  onClose,
}: InterviewDetailModalProps) {
  const query = useInterview(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={
          query.data
            ? `Entrevista — ${query.data.candidate.fullName}`
            : 'Entrevista'
        }
        hideHeading
        navyClose
        // Desenho da ficha de candidatura, com a largura deste cartão.
        className={`${FICHA_CLASS} !max-w-2xl`}
        style={fichaStyle()}
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar a entrevista"
        >
          {(i) => <Body i={i} onClose={onClose} />}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
