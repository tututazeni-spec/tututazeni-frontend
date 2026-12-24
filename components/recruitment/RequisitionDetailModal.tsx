// components/recruitment/RequisitionDetailModal.tsx
// Detalhe da requisição: dados, cadeia de aprovação com histórico e as ações permitidas
// ao utilizador (submeter, aprovar, devolver, rejeitar, cancelar, criar vaga).
// As regras de visibilidade dos botões espelham requisitions.service.ts — o backend é
// quem decide de facto (403/409); aqui só se evita mostrar o que seria recusado.

'use client';

import { useState } from 'react';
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

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </dt>
      <dd className="mt-0.5 font-body text-sm text-ink">{value || '—'}</dd>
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
    <div className="mt-4 space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}
        >
          {st.label}
        </span>
        <span
          className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${PRIORITY_CLS[r.priority]}`}
        >
          Prioridade {PRIORITY_LABEL[r.priority].toLowerCase()}
        </span>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <Field label="Motivo" value={REASON_LABEL[r.reason]} />
        <Field label="Nº de vagas" value={r.headcount} />
        <Field
          label="Data limite"
          value={r.deadline ? formatDate(r.deadline) : ''}
        />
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

      {r.desiredSkills && r.desiredSkills.length > 0 && (
        <div>
          <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Competências pretendidas
          </h4>
          <p className="mt-1 font-body text-sm text-ink">
            {r.desiredSkills.join(' · ')}
          </p>
        </div>
      )}

      {r.justification && (
        <div>
          <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Justificação
          </h4>
          <p className="mt-1 whitespace-pre-wrap font-body text-sm text-ink">
            {r.justification}
          </p>
        </div>
      )}

      <div>
        <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Cadeia de aprovação
        </h4>
        {r.approvals.length === 0 ? (
          <p className="mt-1 font-body text-sm text-ink-muted">
            Ainda não foi submetida.
          </p>
        ) : (
          <ol className="mt-2 space-y-2">
            {r.approvals.map((a) => {
              const Icon = STEP_ICON[a.status];
              const badge = resolveBadge(APPROVAL_STATUS, a.status);
              return (
                <li
                  key={a.id}
                  className="flex items-start gap-3 rounded-card border border-border bg-surface p-3"
                >
                  <Icon
                    size={18}
                    strokeWidth={1.75}
                    className={
                      a.status === 'PENDING' ? 'text-ink-muted' : 'text-brand'
                    }
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-body text-sm font-semibold text-ink">
                        {APPROVAL_ROLE_LABEL[a.role]}
                      </span>
                      <span
                        className={`rounded-pill px-2 py-0.5 text-xs font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      {a.decidedAt && (
                        <span className="text-xs text-ink-muted">
                          {formatDate(a.decidedAt)}
                        </span>
                      )}
                    </div>
                    {a.comment && (
                      <p className="mt-1 font-body text-sm text-ink-muted">
                        {a.comment}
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
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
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
