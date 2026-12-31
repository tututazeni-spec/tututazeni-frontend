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
import { formatDate, formatOfficial } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Avatar } from '@/components/ui/Avatar';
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
import {
  CARD,
  Chips,
  FICHA_CLASS,
  Field,
  Group,
  Panel,
  Stat,
  TextBlock,
  fichaStyle,
} from './ficha';
import {
  CAREER_PROGRESSION_OPTIONS,
  COMPANY_OFFER_OPTIONS,
} from './vacancyOptions';
import type { Offer } from './types';

export interface OfferDetailModalProps {
  id: string;
  onClose: () => void;
  onEdit: (o: Offer) => void;
}

function Body({
  o,
  onEdit,
  onClose,
}: {
  o: Offer;
  onEdit: (o: Offer) => void;
  onClose: () => void;
}) {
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

  // A proposta guarda uma só lista; separa-se nos grupos do formulário.
  const saved = o.benefits ?? [];
  const inList = (list: { value: string }[]) =>
    saved.filter((x) => list.some((l) => l.value === x));
  const companyOffer = inList(COMPANY_OFFER_OPTIONS);
  const progression = inList(CAREER_PROGRESSION_OPTIONS);
  const benefits = saved.filter(
    (x) => !companyOffer.includes(x) && !progression.includes(x),
  );
  const date = (d: string | null) => (d ? formatDate(d) : '—');

  return (
    <>
      <header className="px-5 pb-6 pt-14 md:px-8 md:pt-9">
        <div className="flex flex-wrap items-center gap-2 md:pr-10">
          {o.application.vacancy && (
            <span className="rounded-pill border border-[#0F1F3D]/20 bg-white/70 px-2.5 py-0.5 font-body text-xs font-semibold tracking-wide text-[#0F1F3D]">
              {o.application.vacancy.code}
            </span>
          )}
          <span
            className={`rounded-full px-3 py-0.5 font-body text-xs font-medium ${st.cls}`}
          >
            {st.label}
          </span>
        </div>
        <h2 className="mt-3 break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:pr-10 md:text-[34px]">
          {o.positionTitle}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="font-body text-[15px] leading-relaxed text-[#374151]">
            Proposta para {o.application.candidate.fullName}
          </p>
          <Avatar
            name={o.application.candidate.fullName}
            url={o.application.candidate.photoUrl ?? undefined}
            size="lg"
            className="h-16 w-16 shrink-0 text-lg"
          />
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            label="Salário base"
            value={formatOfficial(Number(o.salary), o.currency)}
            small
          />
          <Stat
            label="Contrato"
            value={o.contractType ? CONTRACT_LABEL[o.contractType] : '—'}
            small
          />
          <Stat label="Início" value={date(o.startDate)} small />
          <Stat label="Válida até" value={date(o.validUntil)} small />
        </dl>
      </header>

      <div className="space-y-7 border-t border-[#0F1F3D]/10 px-5 py-6 md:px-8">
        {(o.allowances?.length ?? 0) > 0 && (
          <Group title="Subsídios">
            <Panel>
              {o.allowances?.map((a) => (
                <Field
                  key={a.name}
                  label={a.name}
                  value={formatOfficial(a.amount, o.currency)}
                />
              ))}
            </Panel>
          </Group>
        )}

        {(saved.length > 0 || o.specialConditions) && (
          <Group title="O que oferecemos">
            <div className={`${CARD} empty:hidden`}>
              <Chips plain title="Benefícios" items={benefits} />
              <Chips
                plain
                title="O que a empresa oferece"
                items={companyOffer}
              />
              <Chips plain title="Progressão na carreira" items={progression} />
            </div>
            <TextBlock title="Condições especiais" text={o.specialConditions} />
          </Group>
        )}

        {o.declineReason && (
          <TextBlock title="Motivo da recusa" text={o.declineReason} />
        )}

        {o.approvals.length > 0 && (
          <Group title="Aprovação interna">
            <ol className={`${CARD} !space-y-1.5`}>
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
          </Group>
        )}

        {o.negotiations.length > 0 && (
          <Group title="Negociação">
            <ul className={`${CARD} !space-y-1.5`}>
              {o.negotiations.map((n) => (
                <li key={n.id} className="font-body text-sm text-ink">
                  <strong>
                    {n.party === 'COMPANY' ? 'Empresa' : 'Candidato'}
                  </strong>{' '}
                  · {formatDate(n.createdAt)}
                  {n.salary
                    ? ` · ${formatOfficial(Number(n.salary), o.currency)}`
                    : ''}
                  {n.message ? ` — ${n.message}` : ''}
                </li>
              ))}
            </ul>
          </Group>
        )}

        {o.status === 'ACCEPTED' && (
          <p className="font-body text-sm text-ink">
            {o.hiredUserId
              ? `Colaborador criado (convite enviado)${o.onboardingPlanId ? ' e plano de onboarding atribuído.' : '.'}`
              : 'Contratação por concluir: o colaborador ainda não foi criado.'}
          </p>
        )}
      </div>

      <footer className="sticky bottom-0 z-10 space-y-2 border-t border-[#0F1F3D]/10 bg-white/85 px-5 py-3 backdrop-blur md:px-8">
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
            variant="underline"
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
              variant="underline"
              aria-label="Novo salário"
              type="number"
              min={0}
              placeholder="Novo salário"
              value={negSalary}
              onChange={(e) => setNegSalary(e.target.value)}
            />
            <Input
              variant="underline"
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

        <div className="flex flex-wrap justify-end gap-2">
          <Button size="sm" intent="ghost" type="button" onClick={onClose}>
            Fechar
          </Button>
          <Button
            size="sm"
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
                size="sm"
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
              size="sm"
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
                size="sm"
                intent="danger"
                type="button"
                disabled={act.isPending}
                onClick={() => needComment('reject')}
              >
                Rejeitar
              </Button>
              <Button
                size="sm"
                intent="secondary"
                type="button"
                disabled={act.isPending}
                onClick={() => needComment('return')}
              >
                Devolver
              </Button>
              <Button
                size="sm"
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
                size="sm"
                intent="secondary"
                type="button"
                onClick={() => setNegotiating(true)}
              >
                Contraproposta
              </Button>
            )}
          {isAdmin &&
            (o.status === 'APPROVED' || o.status === 'NEGOTIATING') && (
              <Button
                size="sm"
                type="button"
                disabled={act.isPending}
                onClick={() =>
                  run(
                    { action: 'send' },
                    'Proposta enviada ao candidato',
                    (r) => setLink(r.link ?? ''),
                  )
                }
              >
                {o.status === 'NEGOTIATING'
                  ? 'Reenviar'
                  : 'Enviar ao candidato'}
              </Button>
            )}
          {isAdmin && o.status === 'ACCEPTED' && !o.hiredUserId && (
            <Button
              size="sm"
              type="button"
              disabled={act.isPending}
              onClick={() => run({ action: 'hire' }, 'Colaborador criado')}
            >
              Concluir contratação
            </Button>
          )}
        </div>
      </footer>
    </>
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
        hideHeading
        navyClose
        // Desenho da ficha da vaga, com a largura deste cartão.
        className={`${FICHA_CLASS} !max-w-2xl`}
        style={fichaStyle()}
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar a proposta"
        >
          {(o) => <Body o={o} onEdit={onEdit} onClose={onClose} />}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
