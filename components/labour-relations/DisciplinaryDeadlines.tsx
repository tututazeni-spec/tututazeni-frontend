// components/labour-relations/DisciplinaryDeadlines.tsx
// Prazos do processo disciplinar (11.2): estado de risco por etapa, pausa, retoma e
// prorrogação justificada. Cada ação fica auditada no backend.
'use client';

import { useState } from 'react';
import { FormModal, StatusPill } from '@/components/compliance/shared';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  useLrDeadlineAction,
  useLrDisciplinaryDeadlines,
} from '@/hooks/useLabourRelations';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { DEADLINE_KIND, DEADLINE_RISK } from './constants';
import { Muted, Section } from './DisciplinaryParts';
import type { LrDeadline } from './types';

type Pending = { deadline: LrDeadline; action: 'pause' | 'extend' } | null;

export function DisciplinaryDeadlines({
  id,
  canManage,
}: {
  id: string;
  canManage: boolean;
}) {
  const notify = useToast();
  const query = useLrDisciplinaryDeadlines(id);
  const act = useLrDeadlineAction(id);
  const [pending, setPending] = useState<Pending>(null);

  return (
    <Section title="Prazos">
      <QueryBoundary
        query={query}
        errorTitle="Não foi possível carregar os prazos"
      >
        {(list) =>
          list.length === 0 ? (
            <Muted>Ainda sem prazos em curso.</Muted>
          ) : (
            <ul className="divide-y divide-line">
              {list.map((d) => (
                <li key={d.id} className="space-y-1 py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-body text-sm font-semibold text-ink">
                      {DEADLINE_KIND[d.kind]} · até {formatDate(d.dueAt)}
                    </p>
                    <StatusPill map={DEADLINE_RISK} value={d.risk} />
                  </div>
                  {d.dueAt !== d.originalDueAt && (
                    <p className="font-body text-xs text-ink-muted">
                      Prazo original: {formatDate(d.originalDueAt)}
                      {d.extensionReason ? ` · ${d.extensionReason}` : ''}
                    </p>
                  )}
                  {d.pausedAt && (
                    <p className="font-body text-xs text-ink-muted">
                      Em pausa desde {formatDate(d.pausedAt)}
                      {d.pauseReason ? ` · ${d.pauseReason}` : ''}
                    </p>
                  )}
                  {canManage && !d.doneAt && (
                    <div className="flex gap-1">
                      {d.pausedAt ? (
                        <Button
                          intent="ghost"
                          loading={act.isPending}
                          onClick={() =>
                            act.mutate(
                              { deadlineId: d.id, action: 'resume' },
                              {
                                onError: (e) =>
                                  notify({
                                    title: e.message,
                                    intent: 'danger',
                                  }),
                              },
                            )
                          }
                        >
                          Retomar
                        </Button>
                      ) : (
                        <Button
                          intent="ghost"
                          onClick={() =>
                            setPending({ deadline: d, action: 'pause' })
                          }
                        >
                          Pausar
                        </Button>
                      )}
                      <Button
                        intent="ghost"
                        onClick={() =>
                          setPending({ deadline: d, action: 'extend' })
                        }
                      >
                        Prorrogar
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
      {pending && (
        <DeadlineModal
          id={id}
          deadline={pending.deadline}
          action={pending.action}
          onClose={() => setPending(null)}
        />
      )}
    </Section>
  );
}

function DeadlineModal({
  id,
  deadline,
  action,
  onClose,
}: {
  id: string;
  deadline: LrDeadline;
  action: 'pause' | 'extend';
  onClose: () => void;
}) {
  const notify = useToast();
  const act = useLrDeadlineAction(id);
  const [reason, setReason] = useState('');
  const [newDue, setNewDue] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (reason.trim().length < 10)
      return setError('Justifique (mínimo 10 caracteres).');
    if (action === 'extend' && !newDue)
      return setError('Indique o novo prazo.');
    const opts = {
      onSuccess: () => {
        notify({
          title: action === 'pause' ? 'Prazo em pausa' : 'Prazo prorrogado',
          intent: 'success' as const,
        });
        onClose();
      },
      onError: (e: Error) => setError(e.message || 'Não foi possível guardar.'),
    };
    if (action === 'pause')
      act.mutate(
        { deadlineId: deadline.id, action: 'pause', reason: reason.trim() },
        opts,
      );
    else
      act.mutate(
        {
          deadlineId: deadline.id,
          action: 'extend',
          newDueAt: new Date(`${newDue}T23:59:00`).toISOString(),
          reason: reason.trim(),
        },
        opts,
      );
  };
  return (
    <FormModal
      title={action === 'pause' ? 'Pausar prazo' : 'Prorrogar prazo'}
      description={`${DEADLINE_KIND[deadline.kind]} · hoje até ${formatDate(deadline.dueAt)}. A justificação fica auditada.`}
      onClose={onClose}
      onSubmit={submit}
      pending={act.isPending}
      error={error}
    >
      {action === 'extend' && (
        <FormField label="Novo prazo" htmlFor="dl-due">
          <Input
            id="dl-due"
            type="date"
            value={newDue}
            onChange={(e) => setNewDue(e.target.value)}
          />
        </FormField>
      )}
      <FormField label="Justificação" htmlFor="dl-reason">
        <Textarea
          id="dl-reason"
          rows={4}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
