// components/recruitment/ReferralsTab.tsx
// Programa de referral: qualquer gestor indica uma pessoa (só nome e e-mail). A pessoa recebe
// um convite e só os seus dados completos ficam guardados se ela própria se candidatar
// (e der consentimento). Sem resposta em 30 dias o registo é eliminado automaticamente.

'use client';

import { useState } from 'react';
import { AlertCircle, Gift } from 'lucide-react';
import { useMyReferrals, useRefer } from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { REFERRAL_STATUS_LABEL } from './constants';

export function ReferralsTab() {
  const notify = useToast();
  const mine = useMyReferrals();
  const refer = useRefer();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    if (!name.trim()) return setError('Indique o nome da pessoa.');
    if (!/^\S+@\S+\.\S+$/.test(email.trim()))
      return setError('Indique um e-mail válido.');
    refer.mutate(
      {
        fullName: name.trim(),
        email: email.trim(),
        note: note.trim() || undefined,
      },
      {
        onSuccess: () => {
          notify({
            title: 'Indicação enviada. A pessoa recebeu um convite por e-mail.',
            intent: 'success',
          });
          setName('');
          setEmail('');
          setNote('');
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível registar a indicação.'),
      },
    );
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-label="Indicar uma pessoa" className="space-y-4">
        <h3 className="font-display text-lg font-bold text-ink">
          Indicar uma pessoa
        </h3>
        <p className="font-body text-sm text-ink-muted">
          Guardamos apenas o nome e o e-mail até a pessoa decidir candidatar-se
          (máx. 30 dias).
        </p>
        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
          >
            <AlertCircle size={16} strokeWidth={1.75} />
            {error}
          </div>
        )}
        <FormField label="Nome *" htmlFor="rf-name">
          <Input
            id="rf-name"
            value={name}
            maxLength={200}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <FormField label="E-mail *" htmlFor="rf-email">
          <Input
            id="rf-email"
            type="email"
            value={email}
            maxLength={200}
            onChange={(e) => setEmail(e.target.value)}
          />
        </FormField>
        <FormField label="Porque a recomenda" htmlFor="rf-note">
          <Textarea
            id="rf-note"
            rows={3}
            className="w-full"
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </FormField>
        <Button type="button" disabled={refer.isPending} onClick={submit}>
          {refer.isPending ? 'A enviar…' : 'Enviar indicação'}
        </Button>
      </section>

      <section aria-label="As minhas indicações" className="space-y-3">
        <h3 className="font-display text-lg font-bold text-ink">
          As minhas indicações
        </h3>
        <QueryBoundary
          query={mine}
          errorTitle="Não foi possível carregar as indicações"
        >
          {(items) =>
            items.length === 0 ? (
              <EmptyState
                icon={Gift}
                title="Sem indicações"
                description="As pessoas que indicar aparecem aqui com o estado."
              />
            ) : (
              <ul className="space-y-2">
                {items.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center gap-3 rounded-card border border-border bg-surface p-3 font-body text-sm text-ink"
                  >
                    <span className="min-w-0 flex-1 truncate font-semibold">
                      {r.candidate.fullName}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {formatDate(r.addedAt)}
                    </span>
                    <span className="rounded-pill bg-info-subtle px-2 py-0.5 text-xs font-semibold text-info-ink">
                      {r.referralStatus
                        ? REFERRAL_STATUS_LABEL[r.referralStatus]
                        : '—'}
                    </span>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </section>
    </div>
  );
}
