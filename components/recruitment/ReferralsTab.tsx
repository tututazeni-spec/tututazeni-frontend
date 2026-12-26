// components/recruitment/ReferralsTab.tsx
// Programa de referral: qualquer gestor indica uma pessoa (só nome e e-mail). A pessoa recebe
// um convite e só os seus dados completos ficam guardados se ela própria se candidatar
// (e der consentimento). Sem resposta em 30 dias o registo é eliminado automaticamente.

'use client';

import { useState } from 'react';
import { AlertCircle, CalendarDays, Mail, User } from 'lucide-react';
import { useMyReferrals, useRefer } from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { LinkButton } from '@/components/ui/LinkButton';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { REFERRAL_STATUS_LABEL } from './constants';
import type { MyReferral } from './types';

function ReferralModal({
  referral: r,
  onClose,
}: {
  referral: MyReferral;
  onClose: () => void;
}) {
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={r.candidate.fullName}
        hideHeading
        navyClose
        className="min-h-[19rem] !overflow-y-auto border-0 bg-gradient-to-br from-brand-deep via-brand-deep to-brand-dark font-body text-white"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/recomenda-equipa.jpg"
          alt=""
          aria-hidden
          className="pointer-events-none absolute right-0 top-0 -z-10 h-36 w-3/5 object-cover [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_55%),linear-gradient(to_top,transparent,black_55%)]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-0 right-0 h-10 w-16 bg-emerald-500 [clip-path:polygon(0_100%,100%_0,100%_100%)]"
        />
        <p className="flex items-center gap-2 pr-8 text-2xl font-bold">
          <User size={22} strokeWidth={1.75} aria-hidden className="shrink-0" />
          <span className="min-w-0 break-words">{r.candidate.fullName}</span>
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm">
          <Mail size={16} strokeWidth={1.75} aria-hidden className="shrink-0" />
          <span className="min-w-0 break-all">{r.candidate.email || '—'}</span>
        </p>
        <span
          aria-hidden
          className="my-4 block h-px bg-gradient-to-r from-emerald-500 via-emerald-500 to-emerald-500/30"
        />
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="flex items-center gap-2">
            <CalendarDays size={20} strokeWidth={1.75} aria-hidden />
            {formatDate(r.addedAt)}
          </span>
        </div>
        <div className="mt-4 rounded-card border border-white/20 bg-white/5 px-4 py-3 text-sm">
          <strong className="block">Porque a recomenda:</strong>
          <p className="break-words">{r.candidate.note || '—'}</p>
        </div>
        <p className="mt-3 pr-14 text-xs text-on-brand-muted">
          Dados guardados até{' '}
          {r.retentionUntil ? formatDate(r.retentionUntil) : '—'}
        </p>
      </ModalContent>
    </Modal>
  );
}

// Cartão da indicação (design de public/images/recomenda3.jpeg).
function ReferralCard({
  referral: r,
  onOpen,
}: {
  referral: MyReferral;
  onOpen: () => void;
}) {
  return (
    <article className="relative isolate overflow-hidden rounded-panel bg-gradient-to-br from-brand-deep via-brand-deep to-brand-dark px-3 py-[9px] font-body text-white shadow-elevated">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/recomenda-equipa.jpg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute right-0 top-0 -z-10 h-full w-3/5 object-cover [mask-composite:intersect] [mask-image:linear-gradient(to_right,transparent,black_55%),linear-gradient(to_top,transparent,black_55%)]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-0 right-0 h-5 w-9 bg-emerald-500 [clip-path:polygon(0_100%,100%_0,100%_100%)]"
      />
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <User
              size={14}
              strokeWidth={1.75}
              aria-hidden
              className="shrink-0"
            />
            <LinkButton
              className="block min-w-0 max-w-full cursor-pointer after:absolute after:inset-0 hover:no-underline truncate text-sm font-bold text-white focus-visible:ring-white focus-visible:ring-offset-brand"
              aria-haspopup="dialog"
              onClick={onOpen}
            >
              {r.candidate.fullName}
            </LinkButton>
          </div>
          {r.candidate.email && (
            <p className="flex items-center gap-1.5 text-xs">
              <Mail
                size={14}
                strokeWidth={1.75}
                aria-hidden
                className="shrink-0"
              />
              <span className="min-w-0 break-all">{r.candidate.email}</span>
            </p>
          )}
        </div>
        <span className="flex items-center gap-1.5 text-xs">
          <CalendarDays size={14} strokeWidth={1.75} aria-hidden />
          {formatDate(r.addedAt)}
        </span>
        <span aria-hidden className="h-5 w-px bg-white/50" />
        <span className="rounded-pill bg-emerald-500 px-2 py-0.5 text-xs font-bold">
          {r.referralStatus ? REFERRAL_STATUS_LABEL[r.referralStatus] : '—'}
        </span>
      </div>
      {r.candidate.note && (
        <>
          <span
            aria-hidden
            className="my-1 block h-px bg-gradient-to-r from-emerald-500 via-emerald-500 to-emerald-500/30"
          />
          <div className="flex gap-2 rounded-control border border-white/20 bg-white/5 px-1.5 text-xs">
            <p className="min-w-0 break-words pr-6">
              <strong>Porque a recomenda:</strong> {r.candidate.note}
            </p>
          </div>
        </>
      )}
    </article>
  );
}

export function ReferralsTab() {
  const notify = useToast();
  const mine = useMyReferrals();
  const refer = useRefer();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [open, setOpen] = useState<MyReferral | null>(null);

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
                title="Sem indicações"
                description="As pessoas que indicar aparecem aqui com o estado."
              />
            ) : (
              <ul className="space-y-2">
                {items.map((r) => (
                  <li key={r.id}>
                    <ReferralCard referral={r} onOpen={() => setOpen(r)} />
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </section>
      {open && <ReferralModal referral={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
