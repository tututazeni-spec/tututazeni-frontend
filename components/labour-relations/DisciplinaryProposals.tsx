// components/labour-relations/DisciplinaryProposals.tsx
// Propostas para Payroll/Assiduidade geradas por uma sanção (11.2). Nada é aplicado sem
// confirmação humana: confirmar apenas muda o estado da proposta.
'use client';

import { useState } from 'react';
import { FormModal, StatusPill } from '@/components/compliance/shared';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import {
  useLrDisciplinaryProposals,
  useResolveLrProposal,
} from '@/hooks/useLabourRelations';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { PROPOSAL_STATUS, PROPOSAL_TARGET } from './constants';
import { Muted, Section } from './DisciplinaryParts';
import type { LrProposal } from './types';

type Draft = { proposal: LrProposal; confirm: boolean } | null;

export function DisciplinaryProposals({
  id,
  canManage,
}: {
  id: string;
  canManage: boolean;
}) {
  // O backend só responde a quem tem papel no caso; para os restantes a secção não aparece.
  const q = useLrDisciplinaryProposals(id, true);
  const [draft, setDraft] = useState<Draft>(null);
  if (q.isError || !q.data || q.data.length === 0) return null;
  return (
    <Section title="Propostas para Payroll e Assiduidade">
      <Muted>
        Só mudam o estado da proposta. Os outros módulos não são alterados
        automaticamente.
      </Muted>
      <ul className="divide-y divide-line">
        {q.data.map((p) => (
          <li key={p.id} className="space-y-1 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-body text-sm font-semibold text-ink">
                {PROPOSAL_TARGET[p.target]}
                {p.payload.durationDays
                  ? ` · ${p.payload.durationDays} dias`
                  : ''}
              </p>
              <StatusPill map={PROPOSAL_STATUS} value={p.status} />
            </div>
            {p.effectiveFrom && (
              <p className="font-body text-xs text-ink-muted">
                Vigência: {formatDate(p.effectiveFrom)}
                {p.effectiveTo ? ` a ${formatDate(p.effectiveTo)}` : ''}
              </p>
            )}
            {p.note && (
              <p className="font-body text-xs text-ink-muted">{p.note}</p>
            )}
            {canManage && p.status === 'PENDING' && (
              <div className="flex gap-1">
                <Button
                  intent="ghost"
                  onClick={() => setDraft({ proposal: p, confirm: true })}
                >
                  Confirmar
                </Button>
                <Button
                  intent="ghost"
                  onClick={() => setDraft({ proposal: p, confirm: false })}
                >
                  Rejeitar
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {draft && (
        <ResolveModal
          id={id}
          proposal={draft.proposal}
          confirm={draft.confirm}
          onClose={() => setDraft(null)}
        />
      )}
    </Section>
  );
}

function ResolveModal({
  id,
  proposal,
  confirm,
  onClose,
}: {
  id: string;
  proposal: LrProposal;
  confirm: boolean;
  onClose: () => void;
}) {
  const notify = useToast();
  const resolve = useResolveLrProposal(id);
  const needsDates = confirm && proposal.target === 'ATTENDANCE';
  const [note, setNote] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');
  const day = (v: string) => new Date(`${v}T12:00:00`).toISOString();
  const submit = () => {
    setError('');
    if (needsDates && !from)
      return setError('Indique o início da vigência da suspensão.');
    resolve.mutate(
      {
        proposalId: proposal.id,
        confirm,
        note: note.trim() || undefined,
        effectiveFrom: needsDates ? day(from) : undefined,
        effectiveTo: needsDates && to ? day(to) : undefined,
      },
      {
        onSuccess: () => {
          notify({
            title: confirm ? 'Proposta confirmada' : 'Proposta rejeitada',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível guardar.'),
      },
    );
  };
  return (
    <FormModal
      title={confirm ? 'Confirmar proposta' : 'Rejeitar proposta'}
      description={`${PROPOSAL_TARGET[proposal.target]}. Decisão humana, fica auditada.`}
      onClose={onClose}
      onSubmit={submit}
      pending={resolve.isPending}
      error={error}
    >
      {needsDates && (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Início da suspensão" htmlFor="pr-from">
            <Input
              id="pr-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </FormField>
          <FormField
            label="Fim (opcional)"
            htmlFor="pr-to"
            hint="Se vazio, soma-se a duração da decisão ao início."
          >
            <Input
              id="pr-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </FormField>
        </div>
      )}
      <FormField label="Nota (opcional)" htmlFor="pr-note">
        <Textarea
          id="pr-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
