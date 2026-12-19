// components/labour-relations/OccurrenceDetailModal.tsx
// Detalhe de uma ocorrência: factos, triagem (decisão humana), seguimentos e linha do tempo.
// O tratamento interno só vem do backend para o responsável do caso; aqui só se mostra o que chega.
'use client';

import { useState } from 'react';
import { FormModal, StatusPill } from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  useAddLrFollowUp,
  useLrOccurrence,
  useLrOccurrenceTimeline,
  useMarkLrParticipantInformed,
  useResolveLrOccurrence,
  useTriageLrOccurrence,
  useUpdateLrFollowUp,
  useVoidLrOccurrence,
} from '@/hooks/useLabourRelations';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import {
  OCCURRENCE_STATUS,
  PARTICIPANT_KIND,
  SEVERITY,
  TRIAGE_DECISION,
} from './constants';
import type { LrOccurrenceDetail, LrTriageDecision } from './types';

const OPEN = ['REPORTED', 'TRIAGE', 'MONITORING', 'FORWARDED'];

export function OccurrenceDetailModal({
  id,
  canManage,
  onClose,
}: {
  id: string;
  canManage: boolean;
  onClose: () => void;
}) {
  const query = useLrOccurrence(id);
  return (
    <FormModal
      title="Ocorrência"
      onClose={onClose}
      onSubmit={onClose}
      readOnly
      wide
    >
      <QueryBoundary
        query={query}
        errorTitle="Não foi possível abrir a ocorrência"
      >
        {(o) => <Body o={o} canManage={canManage} />}
      </QueryBoundary>
    </FormModal>
  );
}

function Body({ o, canManage }: { o: LrOccurrenceDetail; canManage: boolean }) {
  const isOpen = OPEN.includes(o.status);
  const internal = o.followUps !== undefined;
  const [action, setAction] = useState<'triage' | 'resolve' | 'void' | null>(
    null,
  );
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-heading text-sm font-semibold text-ink">
          {o.reference}
        </span>
        <StatusPill map={OCCURRENCE_STATUS} value={o.status} />
        <Badge>{SEVERITY[o.severity]}</Badge>
        <span className="font-body text-sm text-ink-muted">{o.type.name}</span>
      </div>
      <p className="font-body text-xs text-ink-muted">
        Factos em {formatDateTime(o.occurredAt)}
        {o.location ? ` · ${o.location}` : ''}
      </p>
      <p className="whitespace-pre-wrap font-body text-sm text-ink">
        {o.description}
      </p>

      <Participants o={o} canManage={canManage && internal} />

      {internal && (
        <>
          {o.triageNotes && (
            <Block title="Triagem">
              {o.triageDecision
                ? `${TRIAGE_DECISION[o.triageDecision]} — `
                : ''}
              {o.triageNotes}
            </Block>
          )}
          {o.resolutionNotes && (
            <Block title="Resolução">{o.resolutionNotes}</Block>
          )}
          <FollowUps o={o} canManage={canManage && isOpen} />
        </>
      )}
      {o.voidReason && <Block title="Motivo da anulação">{o.voidReason}</Block>}

      <Timeline id={o.id} />

      {canManage && isOpen && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
          {(o.status === 'REPORTED' || o.status === 'TRIAGE') && (
            <Button onClick={() => setAction('triage')}>Triar</Button>
          )}
          {internal && o.status !== 'REPORTED' && (
            <Button intent="secondary" onClick={() => setAction('resolve')}>
              Resolver
            </Button>
          )}
          {internal && (
            <Button intent="ghost" onClick={() => setAction('void')}>
              Anular
            </Button>
          )}
        </div>
      )}
      {action === 'triage' && (
        <TriageModal
          id={o.id}
          severity={o.severity}
          onClose={() => setAction(null)}
        />
      )}
      {action === 'resolve' && (
        <ReasonModal kind="resolve" id={o.id} onClose={() => setAction(null)} />
      )}
      {action === 'void' && (
        <ReasonModal kind="void" id={o.id} onClose={() => setAction(null)} />
      )}
    </div>
  );
}

function Block({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="font-body text-xs font-semibold uppercase text-ink-muted">
        {title}
      </p>
      <p className="mt-1 whitespace-pre-wrap font-body text-sm text-ink">
        {children}
      </p>
    </div>
  );
}

function Participants({
  o,
  canManage,
}: {
  o: LrOccurrenceDetail;
  canManage: boolean;
}) {
  const notify = useToast();
  const informed = useMarkLrParticipantInformed(o.id);
  if (o.participants.length === 0) return null;
  return (
    <div>
      <p className="font-body text-xs font-semibold uppercase text-ink-muted">
        Pessoas
      </p>
      <ul className="mt-1 divide-y divide-line">
        {o.participants.map((p) => (
          <li
            key={p.id}
            className="flex items-center justify-between gap-3 py-2 font-body text-sm"
          >
            <span>
              {p.externalName ?? `Colaborador ${p.userId}`} ·{' '}
              {PARTICIPANT_KIND[p.kind]}
            </span>
            {p.informedAt ? (
              <span className="text-xs text-ink-muted">
                Informado em {formatDate(p.informedAt)}
              </span>
            ) : (
              canManage && (
                <Button
                  intent="ghost"
                  loading={informed.isPending}
                  onClick={() =>
                    informed.mutate(p.id, {
                      onSuccess: () =>
                        notify({
                          title: 'Registado como informado',
                          intent: 'success',
                        }),
                      onError: (e) =>
                        notify({ title: e.message, intent: 'danger' }),
                    })
                  }
                >
                  Marcar como informado
                </Button>
              )
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function FollowUps({
  o,
  canManage,
}: {
  o: LrOccurrenceDetail;
  canManage: boolean;
}) {
  const notify = useToast();
  const add = useAddLrFollowUp(o.id);
  const update = useUpdateLrFollowUp(o.id);
  const [text, setText] = useState('');
  const [due, setDue] = useState('');
  const list = o.followUps ?? [];
  const submit = () => {
    if (text.trim().length < 3) return;
    add.mutate(
      {
        action: text.trim(),
        dueDate: due ? new Date(`${due}T12:00:00`).toISOString() : undefined,
      },
      {
        onSuccess: () => {
          setText('');
          setDue('');
        },
        onError: (e) => notify({ title: e.message, intent: 'danger' }),
      },
    );
  };
  return (
    <div>
      <p className="font-body text-xs font-semibold uppercase text-ink-muted">
        Seguimento
      </p>
      {list.length === 0 && (
        <p className="mt-1 font-body text-sm text-ink-muted">
          Ainda sem ações de seguimento.
        </p>
      )}
      <ul className="mt-1 divide-y divide-line">
        {list.map((f) => (
          <li
            key={f.id}
            className="flex items-center justify-between gap-3 py-2"
          >
            <div className="min-w-0">
              <p className="font-body text-sm text-ink">{f.action}</p>
              <p className="font-body text-xs text-ink-muted">
                {f.dueDate ? `Até ${formatDate(f.dueDate)}` : 'Sem prazo'}
                {f.doneAt ? ` · concluído em ${formatDate(f.doneAt)}` : ''}
              </p>
            </div>
            {canManage && (
              <Button
                intent="ghost"
                loading={update.isPending}
                onClick={() =>
                  update.mutate({ followUpId: f.id, done: !f.doneAt })
                }
              >
                {f.doneAt ? 'Reabrir' : 'Concluir'}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {canManage && (
        <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_160px_auto] sm:items-end">
          <FormField label="Nova ação" htmlFor="fu-action">
            <Input
              id="fu-action"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </FormField>
          <FormField label="Prazo" htmlFor="fu-due">
            <Input
              id="fu-due"
              type="date"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
          </FormField>
          <Button type="button" loading={add.isPending} onClick={submit}>
            Adicionar
          </Button>
        </div>
      )}
    </div>
  );
}

function Timeline({ id }: { id: string }) {
  const q = useLrOccurrenceTimeline(id);
  return (
    <div>
      <p className="font-body text-xs font-semibold uppercase text-ink-muted">
        Linha do tempo
      </p>
      <QueryBoundary
        query={q}
        errorTitle="Não foi possível carregar a linha do tempo"
      >
        {(events) => (
          <ol className="mt-1 space-y-1">
            {events.map((e, i) => (
              <li key={i} className="font-body text-sm text-ink">
                <span className="text-xs text-ink-muted">
                  {formatDateTime(e.at)}
                </span>{' '}
                · {e.label}
              </li>
            ))}
          </ol>
        )}
      </QueryBoundary>
    </div>
  );
}

function TriageModal({
  id,
  severity,
  onClose,
}: {
  id: string;
  severity: LrOccurrenceDetail['severity'];
  onClose: () => void;
}) {
  const notify = useToast();
  const triage = useTriageLrOccurrence(id);
  const [decision, setDecision] = useState<LrTriageDecision>('FOLLOW_UP');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (notes.trim().length < 5) return setError('Fundamente a decisão.');
    triage.mutate(
      { decision, notes: notes.trim(), severity },
      {
        onSuccess: () => {
          notify({ title: 'Triagem registada', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível guardar.'),
      },
    );
  };
  return (
    <FormModal
      title="Triar ocorrência"
      description="A decisão é humana e fica auditada. Encaminhar não abre o processo de destino sozinho."
      onClose={onClose}
      onSubmit={submit}
      pending={triage.isPending}
      error={error}
    >
      <FormField label="Decisão" htmlFor="tri-dec">
        <NativeSelect
          id="tri-dec"
          className="w-full"
          value={decision}
          onChange={(e) => setDecision(e.target.value as LrTriageDecision)}
        >
          {Object.entries(TRIAGE_DECISION).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Fundamentação" htmlFor="tri-notes">
        <Textarea
          id="tri-notes"
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function ReasonModal({
  kind,
  id,
  onClose,
}: {
  kind: 'resolve' | 'void';
  id: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const resolve = useResolveLrOccurrence(id);
  const voidOne = useVoidLrOccurrence(id);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const pending = resolve.isPending || voidOne.isPending;
  const submit = () => {
    setError('');
    if (text.trim().length < 5)
      return setError('Escreva pelo menos 5 caracteres.');
    const opts = {
      onSuccess: () => {
        notify({
          title:
            kind === 'resolve' ? 'Ocorrência resolvida' : 'Ocorrência anulada',
          intent: 'success' as const,
        });
        onClose();
      },
      onError: (e: Error) => setError(e.message || 'Não foi possível guardar.'),
    };
    if (kind === 'resolve') resolve.mutate({ notes: text.trim() }, opts);
    else voidOne.mutate({ reason: text.trim() }, opts);
  };
  return (
    <FormModal
      title={kind === 'resolve' ? 'Resolver ocorrência' : 'Anular ocorrência'}
      description={
        kind === 'void'
          ? 'O registo não é apagado: fica anulado, com o motivo.'
          : undefined
      }
      onClose={onClose}
      onSubmit={submit}
      pending={pending}
      error={error}
    >
      <FormField
        label={kind === 'resolve' ? 'Resultado' : 'Motivo'}
        htmlFor="occ-reason"
      >
        <Textarea
          id="occ-reason"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
