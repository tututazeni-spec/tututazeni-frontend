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
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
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

function Body({ i }: { i: Interview }) {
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
    <div className="mt-4 space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
        >
          {st.label}
        </span>
        <span className="text-xs text-ink-muted">
          {INTERVIEW_TYPE_LABEL[i.type]} · {INTERVIEW_MODE_LABEL[i.mode]} ·{' '}
          {i.durationMinutes} min
        </span>
      </div>

      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Candidato
          </dt>
          <dd className="mt-0.5 font-body text-sm text-ink">
            {i.candidate.fullName}
            {i.vacancy ? ` · ${i.vacancy.code}` : ''}
          </dd>
        </div>
        <div>
          <dt className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Data e hora
          </dt>
          <dd className="mt-0.5 font-body text-sm text-ink">
            {formatDateTime(i.scheduledAt)}
          </dd>
        </div>
        <div>
          <dt className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Local / ligação
          </dt>
          <dd className="mt-0.5 break-words font-body text-sm text-ink">
            {i.meetingUrl ? (
              <a
                href={i.meetingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand underline"
              >
                {i.meetingUrl}
              </a>
            ) : (
              (i.location ?? '—')
            )}
          </dd>
        </div>
        <div>
          <dt className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Entrevistadores
          </dt>
          <dd className="mt-0.5 font-body text-sm text-ink">
            {i.participants
              .map(
                (p) =>
                  `${p.fullName ?? `#${p.userId}`}${p.isLead ? ' (líder)' : ''}`,
              )
              .join(', ')}
          </dd>
        </div>
      </dl>
      {i.notes && (
        <p className="whitespace-pre-wrap font-body text-sm text-ink-muted">
          {i.notes}
        </p>
      )}

      {canScore && (
        <section
          className="space-y-3 rounded-card border border-border bg-surface p-4"
          aria-label="Ficha de avaliação"
        >
          <h4 className="font-display text-base font-bold text-ink">
            {mine ? 'A sua ficha de avaliação' : 'Preencher ficha de avaliação'}
          </h4>
          <div className="grid gap-3 sm:grid-cols-2">
            {i.criteria.map((c, idx) => (
              <FormField
                key={c.name}
                label={`${c.name} (1–5)`}
                htmlFor={`sc-${idx}`}
              >
                <NativeSelect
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
        </section>
      )}
      {isParticipant && !started && i.status === 'SCHEDULED' && (
        <p className="font-body text-sm text-ink-muted">
          A ficha fica disponível depois da entrevista.
        </p>
      )}

      {summary.data && (
        <section className="space-y-2" aria-label="Avaliações consolidadas">
          <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Avaliações consolidadas ({i.scorecardsSubmitted}/
            {i.participants.length})
          </h4>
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
                  ?.fullName ?? `#${s.evaluatorId}`;
              return (
                <li
                  key={s.id}
                  className="rounded-card border border-border bg-surface p-3 font-body text-sm text-ink"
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
        </section>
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

      {isAdmin && i.status === 'SCHEDULED' && (
        <div className="space-y-3 border-t border-border pt-4">
          {rescheduling && (
            <FormField label="Nova data e hora" htmlFor="rs-when">
              <Input
                id="rs-when"
                type="datetime-local"
                value={newWhen}
                onChange={(e) => setNewWhen(e.target.value)}
              />
            </FormField>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              intent="ghostDanger"
              type="button"
              disabled={act.isPending}
              onClick={() => run({ action: 'cancel' }, 'Entrevista cancelada')}
            >
              Cancelar entrevista
            </Button>
            <Button
              intent="ghost"
              type="button"
              disabled={act.isPending || !started}
              onClick={() => run({ action: 'no-show' }, 'Falta registada')}
            >
              Candidato faltou
            </Button>
            {!rescheduling ? (
              <Button
                intent="secondary"
                type="button"
                onClick={() => setRescheduling(true)}
              >
                Reagendar
              </Button>
            ) : (
              <Button
                type="button"
                disabled={act.isPending}
                onClick={() => {
                  if (!newWhen) return setError('Indique a nova data e hora.');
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
          </div>
        </div>
      )}
    </div>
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
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar a entrevista"
        >
          {(i) => <Body i={i} />}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
