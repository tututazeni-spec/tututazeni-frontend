'use client';

// Resposta do candidato à proposta de emprego (link pessoal): ver termos, aceitar (assinatura
// pelo nome completo), recusar com motivo ou enviar contraproposta.

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { careersFetch } from '@/lib/careersApi';
import { formatDate, formatOfficial } from '@/lib/format';
import { CONTRACT_LABEL } from '@/components/recruitment/constants';
import { PublicShell } from '@/components/recruitment/public/PublicShell';
import type { PublicOffer } from '@/components/recruitment/types';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';

type Mode = 'accept' | 'decline' | 'counter' | null;

export default function CandidateOfferPage() {
  const { token } = useParams<{ token: string }>();
  const qc = useQueryClient();
  const base = `/offers/${encodeURIComponent(token)}`;
  const key = ['careers', 'offer', token];
  const [mode, setMode] = useState<Mode>(null);
  const [signature, setSignature] = useState('');
  const [reason, setReason] = useState('');
  const [salary, setSalary] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const offer = useQuery({
    queryKey: key,
    queryFn: () => careersFetch<PublicOffer>(base),
    retry: false,
  });

  const send = useMutation({
    mutationFn: ({ path, body }: { path: string; body: unknown }) =>
      careersFetch(`${base}/${path}`, { method: 'POST', body }),
    onSuccess: (_r, v) => {
      setError('');
      setDone(
        v.path === 'accept'
          ? 'Proposta aceite. Receberá um e-mail com o convite para aceder à plataforma.'
          : v.path === 'decline'
            ? 'Resposta registada. Obrigado.'
            : 'Contraproposta enviada. A equipa de RH irá responder.',
      );
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => setError(e.message),
  });

  if (offer.isError && !done) {
    return (
      <PublicShell>
        <EmptyState
          icon={Lock}
          title="Proposta indisponível"
          description={
            offer.error instanceof Error
              ? offer.error.message
              : 'Este link não é válido.'
          }
        />
      </PublicShell>
    );
  }

  const o = offer.data;
  return (
    <PublicShell>
      {done ? (
        <div
          role="status"
          className="rounded-card border border-border bg-surface p-6 text-center"
        >
          <CheckCircle2
            className="mx-auto text-success"
            size={36}
            aria-hidden
          />
          <p className="mt-3 font-body text-sm text-ink">{done}</p>
        </div>
      ) : !o ? (
        <Skeleton
          rows={1}
          itemClassName="h-48 w-full rounded-card bg-surface-sunken"
        />
      ) : (
        <>
          <h1 className="font-display text-2xl font-bold text-ink">
            Proposta de emprego
          </h1>
          <p className="mt-1 font-body text-sm text-ink-muted">
            {o.candidateName} · {o.positionTitle}
          </p>

          <dl className="mt-5 grid gap-4 rounded-card border border-border bg-surface p-4 font-body text-sm text-ink sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase text-ink-muted">
                Remuneração base
              </dt>
              <dd className="text-lg font-bold">
                {formatOfficial(Number(o.salary), o.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-ink-muted">
                Contrato
              </dt>
              <dd>{o.contractType ? CONTRACT_LABEL[o.contractType] : '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-ink-muted">
                Início previsto
              </dt>
              <dd>{o.startDate ? formatDate(o.startDate) : 'A combinar'}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-ink-muted">
                Válida até
              </dt>
              <dd>{o.validUntil ? formatDate(o.validUntil) : '—'}</dd>
            </div>
            {(o.allowances?.length ?? 0) > 0 && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-ink-muted">
                  Subsídios
                </dt>
                <dd>
                  {o.allowances
                    ?.map(
                      (a) =>
                        `${a.name}: ${formatOfficial(a.amount, o.currency)}`,
                    )
                    .join(' · ')}
                </dd>
              </div>
            )}
            {(o.benefits?.length ?? 0) > 0 && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-ink-muted">
                  Benefícios
                </dt>
                <dd>{o.benefits?.join(' · ')}</dd>
              </div>
            )}
            {o.specialConditions && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-ink-muted">
                  Condições especiais
                </dt>
                <dd className="whitespace-pre-wrap">{o.specialConditions}</dd>
              </div>
            )}
          </dl>

          {o.negotiations.length > 0 && (
            <ul className="mt-4 space-y-1 font-body text-sm text-ink">
              {o.negotiations.map((n) => (
                <li key={n.at}>
                  <strong>{n.party === 'COMPANY' ? 'Empresa' : 'Você'}</strong>{' '}
                  · {formatDate(n.at)}
                  {n.salary
                    ? ` · ${formatOfficial(Number(n.salary), o.currency)}`
                    : ''}
                  {n.message ? ` — ${n.message}` : ''}
                </li>
              ))}
            </ul>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
            >
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}

          {mode === 'accept' && (
            <div className="mt-5 space-y-3 rounded-card border border-border bg-surface p-4">
              <FormField
                label="Escreva o seu nome completo para aceitar"
                htmlFor="po-sign"
                hint={`Deve coincidir com «${o.candidateName}».`}
              >
                <Input
                  id="po-sign"
                  value={signature}
                  maxLength={200}
                  onChange={(e) => setSignature(e.target.value)}
                />
              </FormField>
              <Button
                type="button"
                disabled={send.isPending || !signature.trim()}
                onClick={() =>
                  send.mutate({
                    path: 'accept',
                    body: { signatureName: signature },
                  })
                }
              >
                Confirmar aceitação
              </Button>
            </div>
          )}
          {mode === 'decline' && (
            <div className="mt-5 space-y-3 rounded-card border border-border bg-surface p-4">
              <FormField label="Motivo da recusa" htmlFor="po-reason">
                <Textarea
                  id="po-reason"
                  rows={3}
                  className="w-full"
                  maxLength={1000}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </FormField>
              <Button
                intent="danger"
                type="button"
                disabled={send.isPending || !reason.trim()}
                onClick={() =>
                  send.mutate({ path: 'decline', body: { reason } })
                }
              >
                Confirmar recusa
              </Button>
            </div>
          )}
          {mode === 'counter' && (
            <div className="mt-5 space-y-3 rounded-card border border-border bg-surface p-4">
              <FormField
                label={`Salário pretendido (${o.currency})`}
                htmlFor="po-sal"
              >
                <Input
                  id="po-sal"
                  type="number"
                  min={0}
                  value={salary}
                  onChange={(e) => setSalary(e.target.value)}
                />
              </FormField>
              <FormField label="Mensagem" htmlFor="po-msg">
                <Textarea
                  id="po-msg"
                  rows={3}
                  className="w-full"
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </FormField>
              <Button
                type="button"
                disabled={send.isPending || !message.trim()}
                onClick={() =>
                  send.mutate({
                    path: 'counter',
                    body: {
                      message,
                      ...(salary.trim() ? { salary: Number(salary) } : {}),
                    },
                  })
                }
              >
                Enviar contraproposta
              </Button>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-2">
            <Button type="button" onClick={() => setMode('accept')}>
              Aceitar
            </Button>
            <Button
              intent="secondary"
              type="button"
              onClick={() => setMode('counter')}
            >
              Propor ajustes
            </Button>
            <Button
              intent="ghostDanger"
              type="button"
              onClick={() => setMode('decline')}
            >
              Recusar
            </Button>
          </div>
        </>
      )}
    </PublicShell>
  );
}
