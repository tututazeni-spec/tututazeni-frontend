// components/recruitment/OfferDetailModal.tsx
// Detalhe da proposta: termos, cadeia de aprovação, negociação e ações por estado
// (submeter, aprovar/devolver/rejeitar, enviar, negociar, cancelar, PDF, repetir contratação).
// O backend decide (403/409); aqui só se evita mostrar o que seria recusado.

'use client';

import { useState } from 'react';
import { AlertCircle, Copy, Download } from 'lucide-react';
import {
  useOffer,
  useOfferAction,
  type OfferAction,
} from '@/hooks/useRecruitment';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/providers/ToastProvider';
import { downloadFromApi } from '@/lib/download';
import { formatDate, formatMoney } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  APPROVAL_ROLE_LABEL,
  APPROVAL_STATUS,
  APPROVAL_STEP_ROLES,
  CONTRACT_LABEL,
  OFFER_STATUS,
  RECRUITMENT_ADMIN_ROLES,
} from './constants';
import type { Offer } from './types';

export interface OfferDetailModalProps {
  id: string;
  onClose: () => void;
  onEdit: (o: Offer) => void;
}

function Body({ o, onEdit }: { o: Offer; onEdit: (o: Offer) => void }) {
  const notify = useToast();
  const { data: me } = useCurrentUser();
  const role = useCurrentRole();
  const isAdmin = !!role && RECRUITMENT_ADMIN_ROLES.includes(role);
  const act = useOfferAction(o.id);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [link, setLink] = useState('');
  const [negSalary, setNegSalary] = useState('');
  const [negMessage, setNegMessage] = useState('');
  const [negotiating, setNegotiating] = useState(false);

  const st = resolveBadge(OFFER_STATUS, o.status);
  const step =
    o.status === 'IN_APPROVAL'
      ? o.approvals.find(
          (a) => a.step === o.currentStep && a.status === 'PENDING',
        )
      : undefined;
  const canDecide =
    !!step &&
    o.createdById !== me?.id &&
    !!role &&
    APPROVAL_STEP_ROLES[step.role].includes(role) &&
    (!step.approverId || step.approverId === me?.id || isAdmin);

  const run = (v: OfferAction, ok: string, after?: (r: Offer) => void) => {
    setError('');
    act.mutate(v, {
      onSuccess: (r) => {
        notify({ title: ok, intent: 'success' });
        after?.(r);
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível concluir a ação.'),
    });
  };

  const needComment = (action: 'reject' | 'return') => {
    if (!comment.trim())
      return setError('Escreva o motivo/comentário para continuar.');
    run({ action, comment: comment.trim() }, 'Proposta atualizada', () =>
      setComment(''),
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
          {o.application.candidate.fullName}
          {o.application.vacancy ? ` · ${o.application.vacancy.code}` : ''}
        </span>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3 font-body text-sm text-ink">
        <div>
          <dt className="text-xs font-semibold uppercase text-ink-muted">
            Salário base
          </dt>
          <dd>{formatMoney(Number(o.salary), o.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-ink-muted">
            Contrato
          </dt>
          <dd>{o.contractType ? CONTRACT_LABEL[o.contractType] : '—'}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-ink-muted">
            Início / validade
          </dt>
          <dd>
            {o.startDate ? formatDate(o.startDate) : '—'} /{' '}
            {o.validUntil ? formatDate(o.validUntil) : '—'}
          </dd>
        </div>
      </dl>
      {(o.allowances?.length ?? 0) > 0 && (
        <ul className="list-disc pl-5 font-body text-sm text-ink">
          {o.allowances?.map((a) => (
            <li key={a.name}>
              {a.name}: {formatMoney(a.amount, o.currency)}
            </li>
          ))}
        </ul>
      )}
      {(o.benefits?.length ?? 0) > 0 && (
        <p className="font-body text-sm text-ink">
          Benefícios: {o.benefits?.join(', ')}
        </p>
      )}
      {o.specialConditions && (
        <p className="whitespace-pre-wrap font-body text-sm text-ink-muted">
          {o.specialConditions}
        </p>
      )}
      {o.declineReason && (
        <p className="font-body text-sm text-danger-ink">
          Motivo da recusa: {o.declineReason}
        </p>
      )}

      {o.approvals.length > 0 && (
        <div>
          <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Aprovação interna
          </h4>
          <ol className="mt-2 space-y-1.5">
            {o.approvals.map((a) => {
              const b = resolveBadge(APPROVAL_STATUS, a.status);
              return (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center gap-2 font-body text-sm text-ink"
                >
                  {APPROVAL_ROLE_LABEL[a.role]}
                  <span
                    className={`rounded-pill px-2 py-0.5 text-xs font-semibold ${b.cls}`}
                  >
                    {b.label}
                  </span>
                  {a.comment && (
                    <span className="text-ink-muted">— {a.comment}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {o.negotiations.length > 0 && (
        <div>
          <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Negociação
          </h4>
          <ul className="mt-2 space-y-1.5">
            {o.negotiations.map((n) => (
              <li key={n.id} className="font-body text-sm text-ink">
                <strong>
                  {n.party === 'COMPANY' ? 'Empresa' : 'Candidato'}
                </strong>{' '}
                · {formatDate(n.createdAt)}
                {n.salary
                  ? ` · ${formatMoney(Number(n.salary), o.currency)}`
                  : ''}
                {n.message ? ` — ${n.message}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      {o.status === 'ACCEPTED' && (
        <p className="font-body text-sm text-ink">
          {o.hiredUserId
            ? `Colaborador criado (convite enviado)${o.onboardingPlanId ? ' e plano de onboarding atribuído.' : '.'}`
            : 'Contratação por concluir: o colaborador ainda não foi criado.'}
        </p>
      )}

      {link && (
        <div className="flex flex-wrap items-center gap-2 rounded-card bg-info-subtle p-3 font-body text-xs text-info-ink">
          <span className="min-w-0 flex-1 break-all">{link}</span>
          <Button
            size="xs"
            intent="secondary"
            type="button"
            onClick={() =>
              void navigator.clipboard
                .writeText(link)
                .then(() => notify({ title: 'Link copiado', intent: 'info' }))
            }
          >
            <Copy size={12} aria-hidden /> Copiar
          </Button>
        </div>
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

      {canDecide && (
        <Textarea
          aria-label="Comentário"
          rows={2}
          className="w-full"
          maxLength={2000}
          placeholder="Comentário (obrigatório ao devolver ou rejeitar)"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      )}

      {negotiating && (
        <div className="grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
          <Input
            aria-label="Novo salário"
            type="number"
            min={0}
            placeholder="Novo salário"
            value={negSalary}
            onChange={(e) => setNegSalary(e.target.value)}
          />
          <Input
            aria-label="Mensagem"
            placeholder="Mensagem ao candidato (registo)"
            maxLength={2000}
            value={negMessage}
            onChange={(e) => setNegMessage(e.target.value)}
          />
          <Button
            type="button"
            disabled={act.isPending}
            onClick={() =>
              run(
                {
                  action: 'negotiate',
                  salary:
                    negSalary.trim() === '' ? undefined : Number(negSalary),
                  message: negMessage.trim() || undefined,
                },
                'Contraproposta registada',
                () => setNegotiating(false),
              )
            }
          >
            Registar
          </Button>
        </div>
      )}

      <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
        <Button
          intent="ghost"
          type="button"
          onClick={() =>
            void downloadFromApi(`/recruitment/offers/${o.id}/pdf`, {
              filename: `proposta-${o.id}.pdf`,
            }).catch((e: Error) => setError(e.message))
          }
        >
          <Download size={14} aria-hidden /> Carta PDF
        </Button>
        {isAdmin &&
          !['ACCEPTED', 'DECLINED', 'EXPIRED', 'CANCELLED'].includes(
            o.status,
          ) && (
            <Button
              intent="ghostDanger"
              type="button"
              disabled={act.isPending}
              onClick={() => run({ action: 'cancel' }, 'Proposta cancelada')}
            >
              Cancelar
            </Button>
          )}
        {isAdmin && (o.status === 'DRAFT' || o.status === 'NEGOTIATING') && (
          <Button intent="secondary" type="button" onClick={() => onEdit(o)}>
            Editar
          </Button>
        )}
        {isAdmin && o.status === 'DRAFT' && (
          <Button
            type="button"
            disabled={act.isPending}
            onClick={() => run({ action: 'submit' }, 'Submetida à aprovação')}
          >
            Submeter para aprovação
          </Button>
        )}
        {canDecide && (
          <>
            <Button
              intent="danger"
              type="button"
              disabled={act.isPending}
              onClick={() => needComment('reject')}
            >
              Rejeitar
            </Button>
            <Button
              intent="secondary"
              type="button"
              disabled={act.isPending}
              onClick={() => needComment('return')}
            >
              Devolver
            </Button>
            <Button
              intent="success"
              type="button"
              disabled={act.isPending}
              onClick={() =>
                run(
                  { action: 'approve', comment: comment.trim() || undefined },
                  'Passo aprovado',
                )
              }
            >
              Aprovar
            </Button>
          </>
        )}
        {isAdmin &&
          (o.status === 'SENT' || o.status === 'NEGOTIATING') &&
          !negotiating && (
            <Button
              intent="secondary"
              type="button"
              onClick={() => setNegotiating(true)}
            >
              Contraproposta
            </Button>
          )}
        {isAdmin && (o.status === 'APPROVED' || o.status === 'NEGOTIATING') && (
          <Button
            type="button"
            disabled={act.isPending}
            onClick={() =>
              run({ action: 'send' }, 'Proposta enviada ao candidato', (r) =>
                setLink(r.link ?? ''),
              )
            }
          >
            {o.status === 'NEGOTIATING' ? 'Reenviar' : 'Enviar ao candidato'}
          </Button>
        )}
        {isAdmin && o.status === 'ACCEPTED' && !o.hiredUserId && (
          <Button
            type="button"
            disabled={act.isPending}
            onClick={() => run({ action: 'hire' }, 'Colaborador criado')}
          >
            Concluir contratação
          </Button>
        )}
      </div>
    </div>
  );
}

export function OfferDetailModal({
  id,
  onClose,
  onEdit,
}: OfferDetailModalProps) {
  const query = useOffer(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={
          query.data ? `Proposta — ${query.data.positionTitle}` : 'Proposta'
        }
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar a proposta"
        >
          {(o) => <Body o={o} onEdit={onEdit} />}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
