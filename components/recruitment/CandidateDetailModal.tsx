// components/recruitment/CandidateDetailModal.tsx
// Perfil do candidato: dados, consentimentos (revogar/renovar), candidaturas, duplicados
// (fusão), exportação e anonimização. Ações de gestão só para ADMIN/RH — o backend decide.

'use client';

import { useState } from 'react';
import { AlertCircle, Download, ShieldAlert } from 'lucide-react';
import {
  useCandidate,
  useCandidateAction,
  useCandidateDuplicates,
} from '@/hooks/useRecruitment';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { downloadFromApi } from '@/lib/download';
import { formatDate, formatMoney } from '@/lib/format';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  APPLICATION_STATUS,
  RECRUITMENT_ADMIN_ROLES,
  SOURCE_LABEL,
} from './constants';
import type { CandidateDetail } from './types';

export interface CandidateDetailModalProps {
  id: string;
  onClose: () => void;
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <dt className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </dt>
      <dd className="mt-0.5 break-words font-body text-sm text-ink">
        {value || '—'}
      </dd>
    </div>
  );
}

function Body({ c, onClose }: { c: CandidateDetail; onClose: () => void }) {
  const notify = useToast();
  const role = useCurrentRole();
  const isAdmin = !!role && RECRUITMENT_ADMIN_ROLES.includes(role);
  const act = useCandidateAction(c.id);
  const dups = useCandidateDuplicates(c.id, isAdmin && !c.anonymizedAt);
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const [confirming, setConfirming] = useState(false);

  const activeConsent = c.consents.some(
    (k) =>
      !k.revokedAt &&
      (!k.retentionUntil || new Date(k.retentionUntil) > new Date()),
  );

  const run = (
    v: Parameters<typeof act.mutate>[0],
    success: string,
    after?: () => void,
  ) => {
    setError('');
    act.mutate(v, {
      onSuccess: () => {
        notify({ title: success, intent: 'success' });
        after?.();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível concluir a ação.'),
    });
  };

  return (
    <div className="mt-4 space-y-5">
      {c.anonymizedAt && (
        <div className="flex items-center gap-2 rounded-card bg-warning-subtle p-3 text-sm text-warning-ink">
          <ShieldAlert size={16} strokeWidth={1.75} /> Perfil anonimizado em{' '}
          {formatDate(c.anonymizedAt)}. Os dados pessoais foram removidos.
        </div>
      )}

      <dl className="grid gap-4 sm:grid-cols-3">
        <Field label="E-mail" value={c.email} />
        <Field label="Telefone" value={c.phone} />
        <Field label="Residência" value={c.residence} />
        <Field label="Nacionalidade" value={c.nationality} />
        <Field
          label="Nascimento"
          value={c.birthDate ? formatDate(c.birthDate) : ''}
        />
        <Field
          label="BI / Passaporte"
          value={isAdmin ? c.documentNumber : 'Restrito ao RH'}
        />
        <Field
          label="Pretensão salarial"
          value={
            c.expectedSalary
              ? formatMoney(Number(c.expectedSalary), c.currency)
              : ''
          }
        />
        <Field label="Disponibilidade" value={c.availability} />
        <Field label="Origem" value={SOURCE_LABEL[c.source]} />
      </dl>

      {c.summary && (
        <p className="whitespace-pre-wrap font-body text-sm text-ink">
          {c.summary}
        </p>
      )}

      {(c.skills.length > 0 || c.tags.length > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {c.skills.map((s) => (
            <span
              key={`s-${s}`}
              className="rounded-pill bg-info-subtle px-2.5 py-0.5 text-xs font-semibold text-info-ink"
            >
              {s}
            </span>
          ))}
          {c.tags.map((t) => (
            <span
              key={`t-${t}`}
              className="rounded-pill bg-surface-sunken px-2.5 py-0.5 text-xs font-semibold text-ink-muted"
            >
              #{t}
            </span>
          ))}
        </div>
      )}

      <div>
        <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Consentimento
        </h4>
        {!c.anonymizedAt && !activeConsent && (
          <p className="mt-1 font-body text-sm text-danger-ink">
            Sem consentimento válido — não é possível inscrever o candidato em
            vagas.
          </p>
        )}
        <ul className="mt-2 space-y-2">
          {c.consents.map((k) => (
            <li
              key={k.id}
              className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface p-3"
            >
              <div className="min-w-0 flex-1 font-body text-sm text-ink">
                {k.purpose}
                <span className="ml-2 text-xs text-ink-muted">
                  desde {formatDate(k.grantedAt)}
                  {k.retentionUntil
                    ? ` · retenção até ${formatDate(k.retentionUntil)}`
                    : ''}
                  {k.revokedAt
                    ? ` · revogado em ${formatDate(k.revokedAt)}`
                    : ''}
                </span>
              </div>
              {isAdmin && !k.revokedAt && !c.anonymizedAt && (
                <Button
                  size="xs"
                  intent="ghostDanger"
                  type="button"
                  disabled={act.isPending}
                  onClick={() =>
                    run(
                      { action: 'revoke-consent', consentId: k.id },
                      'Consentimento revogado',
                    )
                  }
                >
                  Revogar
                </Button>
              )}
            </li>
          ))}
        </ul>
        {isAdmin && !c.anonymizedAt && (
          <Button
            className="mt-2"
            size="sm"
            intent="secondary"
            type="button"
            disabled={act.isPending}
            onClick={() =>
              run(
                { action: 'renew-consent', purpose: 'RECRUITMENT_PROCESS' },
                'Consentimento renovado',
              )
            }
          >
            Registar novo consentimento
          </Button>
        )}
      </div>

      <div>
        <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
          Candidaturas
        </h4>
        {c.applications.length === 0 ? (
          <p className="mt-1 font-body text-sm text-ink-muted">
            Sem candidaturas.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {c.applications.map((a) => {
              const st = resolveBadge(APPLICATION_STATUS, a.status);
              return (
                <li
                  key={a.id}
                  className="flex flex-wrap items-center gap-3 rounded-card border border-border bg-surface p-3"
                >
                  <span className="min-w-0 flex-1 font-body text-sm text-ink">
                    {a.vacancy
                      ? `${a.vacancy.code} · ${a.vacancy.title}`
                      : 'Candidatura espontânea'}
                    {a.stage && (
                      <span className="ml-2 text-xs text-ink-muted">
                        {a.stage.name}
                      </span>
                    )}
                  </span>
                  <span
                    className={`rounded-pill px-2 py-0.5 text-xs font-semibold ${st.cls}`}
                  >
                    {st.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {isAdmin && dups.data && dups.data.length > 0 && (
        <div className="rounded-card border border-warning bg-warning-subtle p-3">
          <h4 className="font-body text-sm font-semibold text-warning-ink">
            Possíveis duplicados
          </h4>
          <ul className="mt-2 space-y-2">
            {dups.data.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-3">
                <span className="min-w-0 flex-1 font-body text-sm text-ink">
                  {d.fullName} · {d.email}
                </span>
                <Button
                  size="xs"
                  intent="secondary"
                  type="button"
                  disabled={act.isPending}
                  onClick={() =>
                    run({ action: 'merge', sourceId: d.id }, 'Perfis fundidos')
                  }
                >
                  Fundir neste perfil
                </Button>
              </li>
            ))}
          </ul>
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

      {isAdmin && !c.anonymizedAt && (
        <div className="space-y-3 border-t border-border pt-4">
          {confirming && (
            <div className="space-y-2">
              <label
                htmlFor="cd-anon"
                className="font-body text-sm font-semibold text-ink"
              >
                Motivo da anonimização (irreversível)
              </label>
              <Textarea
                id="cd-anon"
                rows={2}
                className="w-full"
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ex.: pedido de eliminação do titular."
              />
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              intent="secondary"
              type="button"
              onClick={() =>
                void downloadFromApi(`/recruitment/candidates/${c.id}/export`, {
                  filename: `candidato-${c.id}.json`,
                }).catch((e: Error) => setError(e.message))
              }
            >
              <Download size={14} strokeWidth={1.75} aria-hidden /> Exportar
              dados
            </Button>
            {!confirming ? (
              <Button
                intent="ghostDanger"
                type="button"
                onClick={() => setConfirming(true)}
              >
                Anonimizar / eliminar dados
              </Button>
            ) : (
              <Button
                intent="danger"
                type="button"
                disabled={act.isPending}
                onClick={() => {
                  if (!reason.trim())
                    return setError('Indique o motivo da anonimização.');
                  run(
                    { action: 'anonymize', reason: reason.trim() },
                    'Perfil anonimizado',
                    onClose,
                  );
                }}
              >
                Confirmar anonimização
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function CandidateDetailModal({
  id,
  onClose,
}: CandidateDetailModalProps) {
  const query = useCandidate(id);
  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={query.data ? query.data.fullName : 'Candidato'}
        description={query.data?.headline ?? undefined}
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
      >
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar o candidato"
        >
          {(c) => <Body c={c} onClose={onClose} />}
        </QueryBoundary>
      </ModalContent>
    </Modal>
  );
}
