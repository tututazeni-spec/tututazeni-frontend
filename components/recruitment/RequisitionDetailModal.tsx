// components/recruitment/RequisitionDetailModal.tsx
// Detalhe da requisição: dados, cadeia de aprovação com histórico e as ações permitidas
// ao utilizador (submeter, aprovar, devolver, rejeitar, cancelar, criar vaga).
// As regras de visibilidade dos botões espelham requisitions.service.ts — o backend é
// quem decide de facto (403/409); aqui só se evita mostrar o que seria recusado.

'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { CSSProperties } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  XCircle,
  CornerUpLeft,
} from 'lucide-react';
import {
  useRequisition,
  useRequisitionAction,
  type RequisitionAction,
} from '@/hooks/useRecruitment';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { formatDate, formatMoney } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import { modelBackground } from '@/components/competencies/ModelBanner';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  APPROVAL_ROLE_LABEL,
  APPROVAL_STATUS,
  APPROVAL_STEP_ROLES,
  CONTRACT_LABEL,
  PRIORITY_CLS,
  PRIORITY_LABEL,
  REASON_LABEL,
  RECRUITMENT_ADMIN_ROLES,
  REQUISITION_STATUS,
  WORK_MODE_LABEL,
} from './constants';
import type { Requisition, RequisitionApproval } from './types';

export interface RequisitionDetailModalProps {
  id: string;
  onClose: () => void;
  onEdit: (r: Requisition) => void;
  onCreateVacancy: (r: Requisition) => void;
}

const STEP_ICON = {
  APPROVED: CheckCircle2,
  REJECTED: XCircle,
  RETURNED: CornerUpLeft,
  PENDING: Circle,
  SKIPPED: Circle,
} as const;

/** Visto positivo: entra com "pop" elástico e um anel que se expande uma vez. */
function ApprovedMark() {
  const reduce = useReducedMotion();
  return (
    <span className="relative z-10 mt-[13px] inline-flex h-[18px] w-[18px] shrink-0">
      {!reduce && (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full border-2 border-brand"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 2.2, opacity: 0 }}
          transition={{ duration: 0.9, ease: 'easeOut', delay: 0.15 }}
        />
      )}
      <motion.span
        className="inline-flex"
        initial={reduce ? false : { scale: 0.2, rotate: -25, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 14 }}
      >
        <CheckCircle2
          size={18}
          strokeWidth={1.75}
          className="text-brand"
          aria-hidden
        />
      </motion.span>
    </span>
  );
}

// Mesmo desenho da ficha do detalhe do modelo de competências (ModelBanner).
const NAVY = '#0F1F3D';
const LABEL =
  'font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60';

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className={LABEL}>{label}</div>
      <div className="mt-1 whitespace-pre-wrap break-words font-body text-sm text-[#374151]">
        {value || '—'}
      </div>
    </div>
  );
}

function SideItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="px-4 py-2">
      <div className={LABEL}>{label}</div>
      <div
        className="mt-1 break-words font-body text-sm font-semibold"
        style={{ color: NAVY }}
      >
        {value || '—'}
      </div>
    </div>
  );
}

function Body({
  r,
  onClose,
  onEdit,
  onCreateVacancy,
}: Omit<RequisitionDetailModalProps, 'id'> & { r: Requisition }) {
  const notify = useToast();
  const { data: me } = useCurrentUser();
  const role = useCurrentRole();
  const act = useRequisitionAction(r.id);
  const [comment, setComment] = useState('');
  const [pending, setPending] = useState<RequisitionAction | null>(null);
  const [error, setError] = useState('');

  const isAdmin = !!role && RECRUITMENT_ADMIN_ROLES.includes(role);
  const isOwner = me?.id === r.requesterId;
  const canEdit =
    (isAdmin || isOwner) &&
    (r.status === 'DRAFT' || r.status === 'CHANGES_REQUESTED');
  const canCancel =
    (isAdmin || isOwner) && r.status !== 'CANCELLED' && r.status !== 'REJECTED';

  const step: RequisitionApproval | undefined =
    r.status === 'IN_APPROVAL'
      ? r.approvals.find(
          (a) => a.step === r.currentStep && a.status === 'PENDING',
        )
      : undefined;
  const canDecide =
    !!step &&
    !isOwner &&
    !!role &&
    APPROVAL_STEP_ROLES[step.role].includes(role) &&
    (!step.approverId || step.approverId === me?.id || isAdmin);

  const run = (action: RequisitionAction) => {
    setError('');
    const needsComment =
      action === 'reject' || action === 'return' || action === 'cancel';
    if (needsComment && !comment.trim()) {
      setPending(action);
      setError(
        action === 'cancel'
          ? 'Indique o motivo do cancelamento.'
          : 'Escreva um comentário para continuar.',
      );
      return;
    }
    act.mutate(
      { action, comment: comment.trim() || undefined },
      {
        onSuccess: () => {
          notify({ title: 'Requisição atualizada', intent: 'success' });
          setComment('');
          setPending(null);
          if (action === 'cancel') onClose();
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível concluir a ação.'),
      },
    );
  };

  const st = resolveBadge(REQUISITION_STATUS, r.status);
  const salary =
    r.salaryMin || r.salaryMax
      ? `${r.salaryMin ? formatMoney(Number(r.salaryMin), r.currency) : '…'} – ${r.salaryMax ? formatMoney(Number(r.salaryMax), r.currency) : '…'}`
      : '';

  return (
    <>
      <div className="relative grid md:grid-cols-[210px_1fr]">
        <aside className="space-y-3 px-5 pb-2 pt-14 md:py-10 md:pr-3">
          <SideItem label="Código" value={r.code} />
          <SideItem label="Nº de vagas" value={r.headcount} />
          <SideItem
            label="Data limite"
            value={r.deadline ? formatDate(r.deadline) : ''}
          />
        </aside>

        <div className="relative flex min-w-0 flex-col px-5 pb-6 md:px-8 md:pt-10">
          <div className="relative z-10 md:pr-10">
            <h2 className="break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:text-[34px]">
              {r.title}
            </h2>
            <p className="mt-1 font-body text-[15px] text-[#1F2937]">
              {REASON_LABEL[r.reason]}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span
                className={`rounded-full px-3 py-0.5 font-body text-xs font-medium ${st.cls}`}
              >
                {st.label}
              </span>
              <span
                className={`rounded-full px-3 py-0.5 font-body text-xs font-medium ${PRIORITY_CLS[r.priority]}`}
              >
                Prioridade {PRIORITY_LABEL[r.priority].toLowerCase()}
              </span>
            </div>
          </div>

          <dl className="relative z-10 mt-6 grid gap-5 border-t border-[#0F1F3D]/10 pt-5 md:grid-cols-3 md:gap-y-6">
            <Field label="Localização" value={r.location} />
            <Field label="Centro de custo" value={r.costCenter} />
            <Field
              label="Regime"
              value={r.workMode ? WORK_MODE_LABEL[r.workMode] : ''}
            />
            <Field
              label="Tipo de contrato"
              value={r.contractType ? CONTRACT_LABEL[r.contractType] : ''}
            />
            <Field label="Faixa salarial" value={salary} />
            <Field
              label="Orçamento aprovado"
              value={
                r.approvedBudget
                  ? formatMoney(Number(r.approvedBudget), r.currency)
                  : ''
              }
            />
          </dl>
        </div>
      </div>

      <div className="mx-5 mb-6 space-y-4 border-t border-[#0F1F3D]/10 pt-4 md:mx-8">
        {r.desiredSkills && r.desiredSkills.length > 0 && (
          <div>
            <h4 className={LABEL}>Competências pretendidas</h4>
            <p className="mt-1 font-body text-sm text-[#374151]">
              {r.desiredSkills.join(' · ')}
            </p>
          </div>
        )}

        {r.justification && (
          <div>
            <h4 className={LABEL}>Justificação</h4>
            <p className="mt-1 whitespace-pre-wrap font-body text-sm text-[#374151]">
              {r.justification}
            </p>
          </div>
        )}

        <div>
          <h4 className={LABEL}>Cadeia de aprovação</h4>
          {r.approvals.length === 0 ? (
            <p className="mt-1 font-body text-sm text-ink-muted">
              Ainda não foi submetida.
            </p>
          ) : (
            <ol className="mt-2">
              {r.approvals.map((a, idx) => {
                const Icon = STEP_ICON[a.status];
                const badge = resolveBadge(APPROVAL_STATUS, a.status);
                const isLast = idx === r.approvals.length - 1;
                return (
                  <li
                    key={a.id}
                    className="relative flex items-start gap-3 pb-2 last:pb-0"
                  >
                    {!isLast && (
                      <span
                        aria-hidden
                        className="absolute -bottom-[13px] left-[8.5px] top-[31px] w-px bg-[#0F1F3D]/30"
                      />
                    )}
                    {a.status === 'APPROVED' ? (
                      <ApprovedMark />
                    ) : (
                      <Icon
                        size={18}
                        strokeWidth={1.75}
                        className={`relative z-10 mt-[13px] shrink-0 ${
                          a.status === 'PENDING'
                            ? 'text-ink-muted'
                            : 'text-brand'
                        }`}
                        aria-hidden
                      />
                    )}
                    <div className="min-w-0 flex-1 rounded-card border border-border bg-surface p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-body text-base font-semibold text-ink">
                          {APPROVAL_ROLE_LABEL[a.role]}
                        </span>
                        {a.decidedAt && !a.comment && (
                          <span className="text-xs text-black">
                            {formatDate(a.decidedAt)}
                          </span>
                        )}
                        <span
                          className={`ml-auto rounded-pill px-2 py-0.5 text-xs font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      {a.comment && (
                        <p className="mt-1 flex items-baseline gap-2 font-body text-xs text-black">
                          {a.decidedAt && (
                            <span className="shrink-0">
                              {formatDate(a.decidedAt)}
                            </span>
                          )}
                          <span>{a.comment}</span>
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {r.cancelledReason && (
          <p className="font-body text-sm text-ink-muted">
            Motivo do cancelamento: {r.cancelledReason}
          </p>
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

        {(canDecide || pending) && (
          <div className="space-y-2">
            <label
              htmlFor="rq-comment"
              className="font-body text-sm font-semibold text-ink"
            >
              Comentário
            </label>
            <Textarea
              variant="underline"
              id="rq-comment"
              rows={3}
              className="w-full"
              maxLength={2000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Obrigatório ao devolver, rejeitar ou cancelar."
            />
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {canCancel && (
            <Button
              intent="ghostDanger"
              type="button"
              disabled={act.isPending}
              onClick={() => run('cancel')}
            >
              Cancelar requisição
            </Button>
          )}
          {canEdit && (
            <Button intent="secondary" type="button" onClick={() => onEdit(r)}>
              Editar
            </Button>
          )}
          {canEdit && (
            <Button
              type="button"
              disabled={act.isPending}
              onClick={() => run('submit')}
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
                onClick={() => run('reject')}
              >
                Rejeitar
              </Button>
              <Button
                intent="secondary"
                type="button"
                disabled={act.isPending}
                onClick={() => run('return')}
              >
                Devolver
              </Button>
              <Button
                intent="success"
                type="button"
                disabled={act.isPending}
                onClick={() => run('approve')}
              >
                Aprovar
              </Button>
            </>
          )}
          {r.status === 'APPROVED' && (isAdmin || isOwner) && (
            <Button type="button" onClick={() => onCreateVacancy(r)}>
              Criar vaga
            </Button>
          )}
        </div>
      </div>
    </>
  );
}

export function RequisitionDetailModal({
  id,
  onClose,
  onEdit,
  onCreateVacancy,
}: RequisitionDetailModalProps) {
  const query = useRequisition(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={
          query.data
            ? `${query.data.code} · ${query.data.title}`
            : 'Requisição de vaga'
        }
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md"
        style={
          {
            background: modelBackground(),
            '--color-brand-ink': NAVY,
            '--color-brand': NAVY,
            '--color-brand-hover': NAVY,
            '--color-brand-active': NAVY,
          } as CSSProperties
        }
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar a requisição"
        >
          {(r) => (
            <Body
              r={r}
              onClose={onClose}
              onEdit={onEdit}
              onCreateVacancy={onCreateVacancy}
            />
          )}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
