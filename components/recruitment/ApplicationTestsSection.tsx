// components/recruitment/ApplicationTestsSection.tsx
// Testes da candidatura: convites enviados e resultados; ADMIN/RH enviam novos convites e
// corrigem as respostas abertas. O link do convite é mostrado uma vez (o token não é guardado).

'use client';

import { useState } from 'react';
import { AlertCircle, Copy } from 'lucide-react';
import {
  useAssessments,
  useGradeInvite,
  useInvites,
  useSendInvite,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import type { AssessmentInvite } from './types';

const INVITE_STATUS: Record<AssessmentInvite['status'], string> = {
  PENDING: 'Enviado',
  STARTED: 'Em curso',
  SUBMITTED: 'Submetido',
  EXPIRED: 'Expirado',
  CANCELLED: 'Cancelado',
};

export interface ApplicationTestsSectionProps {
  applicationId: string;
  canManage: boolean;
}

export function ApplicationTestsSection({
  applicationId,
  canManage,
}: ApplicationTestsSectionProps) {
  const notify = useToast();
  const invites = useInvites(applicationId);
  const active = useAssessments(
    { page: 1, limit: 100, status: 'ACTIVE' },
    canManage,
  );
  const send = useSendInvite();
  const grade = useGradeInvite();
  const [assessmentId, setAssessmentId] = useState('');
  const [link, setLink] = useState('');
  const [points, setPoints] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  if (invites.isError) return null;
  const list = invites.data ?? [];
  if (!canManage && list.length === 0) return null;

  return (
    <section aria-label="Testes">
      <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
        Testes
      </h4>

      {list.length === 0 ? (
        <p className="mt-1 font-body text-sm text-ink-muted">
          Nenhum teste enviado.
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {list.map((inv) => {
            const r = inv.result;
            const needsGrade =
              inv.status === 'SUBMITTED' && r && r.finalScore === null;
            return (
              <li
                key={inv.id}
                className="rounded-card border border-border bg-surface p-3 font-body text-sm text-ink"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <strong>
                    {inv.assessment.title} (v{inv.assessment.version})
                  </strong>
                  <span className="text-xs text-ink-muted">
                    {INVITE_STATUS[inv.status]} · válido até{' '}
                    {formatDate(inv.expiresAt)}
                  </span>
                  {r?.finalScore != null && (
                    <span
                      className={`rounded-pill px-2 py-0.5 text-xs font-semibold ${
                        r.passed === false
                          ? 'bg-danger-subtle text-danger-ink'
                          : 'bg-success-subtle text-success-ink'
                      }`}
                    >
                      {Math.round(Number(r.finalScore))} pts
                      {r.passed === true
                        ? ' · aprovado'
                        : r.passed === false
                          ? ' · reprovado'
                          : ''}
                    </span>
                  )}
                </div>
                {needsGrade && canManage && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-ink-muted">
                      Automático: {Math.round(Number(r.autoScore ?? 0))} pts ·
                      falta corrigir respostas abertas
                    </span>
                    <Input
                      variant="underline"
                      aria-label="Pontos das respostas abertas"
                      type="number"
                      min={0}
                      className="w-28"
                      value={points[inv.id] ?? ''}
                      onChange={(e) =>
                        setPoints((p) => ({ ...p, [inv.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="xs"
                      type="button"
                      disabled={
                        grade.isPending || (points[inv.id] ?? '') === ''
                      }
                      onClick={() => {
                        setError('');
                        grade.mutate(
                          {
                            inviteId: inv.id,
                            manualPoints: Number(points[inv.id]),
                          },
                          {
                            onSuccess: () =>
                              notify({
                                title: 'Correção guardada',
                                intent: 'success',
                              }),
                            onError: (e) =>
                              setError(
                                e.message ||
                                  'Não foi possível guardar a correção.',
                              ),
                          },
                        );
                      }}
                    >
                      Guardar correção
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {canManage && (
        <div className="mt-3 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <NativeSelect
              variant="underline"
              aria-label="Teste a enviar"
              density="sm"
              value={assessmentId}
              onChange={(e) => setAssessmentId(e.target.value)}
            >
              <option value="">Enviar teste…</option>
              {(active.data?.data ?? []).map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} (v{a.version})
                </option>
              ))}
            </NativeSelect>
            <Button
              size="sm"
              intent="secondary"
              type="button"
              disabled={send.isPending || !assessmentId}
              onClick={() => {
                setError('');
                setLink('');
                send.mutate(
                  { assessmentId, applicationId },
                  {
                    onSuccess: (r) => {
                      setLink(r.link);
                      setAssessmentId('');
                      notify({
                        title: 'Convite enviado ao candidato',
                        intent: 'success',
                      });
                    },
                    onError: (e) =>
                      setError(
                        e.message || 'Não foi possível enviar o convite.',
                      ),
                  },
                );
              }}
            >
              Enviar convite
            </Button>
          </div>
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
                    .then(() =>
                      notify({ title: 'Link copiado', intent: 'info' }),
                    )
                }
              >
                <Copy size={12} aria-hidden /> Copiar
              </Button>
            </div>
          )}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="mt-2 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
        >
          <AlertCircle size={16} strokeWidth={1.75} />
          {error}
        </div>
      )}
    </section>
  );
}
