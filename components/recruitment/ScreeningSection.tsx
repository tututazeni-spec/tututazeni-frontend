// components/recruitment/ScreeningSection.tsx
// Triagem de CV assistida por IA, no detalhe da candidatura. A IA APOIA, nunca decide:
// mostra pontuação sugerida com justificação; o recrutador pode corrigi-la (motivo
// obrigatório) e só ele move/reprova a candidatura.

'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Sparkles } from 'lucide-react';
import { useScreeningAction } from '@/hooks/useRecruitment';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import type { Screening } from './types';

export interface ScreeningSectionProps {
  applicationId: string;
  screening: Screening | null;
  hasVacancy: boolean;
  canManage: boolean;
}

export function ScreeningSection({
  applicationId,
  screening,
  hasVacancy,
  canManage,
}: ScreeningSectionProps) {
  const notify = useToast();
  const qc = useQueryClient();
  const act = useScreeningAction();
  const [error, setError] = useState('');
  const [score, setScore] = useState('');
  const [reason, setReason] = useState('');
  const [overriding, setOverriding] = useState(false);

  // Enquanto a análise corre em segundo plano, volta a pedir a candidatura de 3 em 3 s.
  const pending = screening?.status === 'PENDING';
  useEffect(() => {
    if (!pending) return;
    const t = setInterval(
      () =>
        void qc.invalidateQueries({
          queryKey: queryKeys.recruitment.application(applicationId),
        }),
      3000,
    );
    return () => clearInterval(t);
  }, [pending, qc, applicationId]);

  if (!canManage && !screening) return null;
  if (!hasVacancy) return null;

  const run = (
    v: Parameters<typeof act.mutate>[0],
    ok: string,
    after?: () => void,
  ) => {
    setError('');
    act.mutate(v, {
      onSuccess: () => {
        notify({ title: ok, intent: 'success' });
        after?.();
      },
      onError: (e) =>
        setError(e.message || 'Não foi possível concluir a ação.'),
    });
  };

  return (
    <section
      aria-label="Triagem de CV por IA"
      className="rounded-card border border-border bg-surface-sunken p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="inline-flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
          <Sparkles size={13} aria-hidden /> Triagem de CV (apoio de IA)
        </h4>
        {canManage && (!screening || screening.status === 'FAILED') && (
          <Button
            size="xs"
            intent="secondary"
            type="button"
            disabled={act.isPending}
            onClick={() =>
              screening
                ? run(
                    { kind: 'retry', id: screening.id },
                    'Nova análise iniciada',
                  )
                : run({ kind: 'start', applicationId }, 'Análise iniciada')
            }
          >
            {screening ? 'Repetir análise' : 'Analisar CV'}
          </Button>
        )}
      </div>

      {pending && (
        <p className="mt-2 font-body text-sm text-ink-muted">
          A analisar o CV…
        </p>
      )}
      {screening?.status === 'FAILED' && (
        <p className="mt-2 font-body text-sm text-danger-ink">
          {screening.error ?? 'A análise falhou.'}
        </p>
      )}

      {screening?.status === 'COMPLETED' && (
        <div className="mt-2 space-y-2 font-body text-sm text-ink">
          <p>
            Pontuação sugerida: <strong>{screening.score}/100</strong>
            {screening.overriddenScore !== null && (
              <>
                {' · '}corrigida pelo recrutador:{' '}
                <strong>{screening.overriddenScore}/100</strong>
                {screening.overrideReason
                  ? ` (${screening.overrideReason})`
                  : ''}
              </>
            )}
          </p>
          {screening.summary && <p>{screening.summary}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {(screening.strengths?.length ?? 0) > 0 && (
              <div>
                <div className="text-xs font-semibold text-success-ink">
                  Pontos fortes
                </div>
                <ul className="list-disc pl-5">
                  {screening.strengths?.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
            {(screening.gaps?.length ?? 0) > 0 && (
              <div>
                <div className="text-xs font-semibold text-warning-ink">
                  Lacunas
                </div>
                <ul className="list-disc pl-5">
                  {screening.gaps?.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          <p className="text-xs text-ink-muted">
            Gerado por {screening.modelProvider ?? 'IA'} (
            {screening.modelName ?? '—'}). É apenas uma sugestão: a decisão é
            sempre do recrutador.
          </p>

          {canManage && (
            <div className="space-y-2">
              {overriding && (
                <div className="grid gap-2 sm:grid-cols-[7rem_1fr_auto]">
                  <Input
                    variant="underline"
                    aria-label="Nova pontuação"
                    type="number"
                    min={0}
                    max={100}
                    placeholder="0–100"
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                  />
                  <Textarea
                    variant="underline"
                    aria-label="Motivo da correção"
                    rows={1}
                    maxLength={1000}
                    placeholder="Motivo da correção (obrigatório)"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                  />
                  <Button
                    size="sm"
                    type="button"
                    disabled={act.isPending}
                    onClick={() => {
                      const n = Number(score);
                      if (!Number.isInteger(n) || n < 0 || n > 100) {
                        return setError(
                          'A pontuação deve ser um inteiro entre 0 e 100.',
                        );
                      }
                      if (!reason.trim())
                        return setError('Indique o motivo da correção.');
                      run(
                        {
                          kind: 'override',
                          id: screening.id,
                          score: n,
                          reason: reason.trim(),
                        },
                        'Pontuação corrigida',
                        () => setOverriding(false),
                      );
                    }}
                  >
                    Guardar
                  </Button>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                {!overriding && (
                  <Button
                    size="xs"
                    intent="secondary"
                    type="button"
                    onClick={() => setOverriding(true)}
                  >
                    Corrigir pontuação
                  </Button>
                )}
                <Button
                  size="xs"
                  intent="ghost"
                  type="button"
                  disabled={act.isPending}
                  onClick={() =>
                    run(
                      { kind: 'apply-profile', id: screening.id },
                      'Perfil do candidato atualizado',
                    )
                  }
                >
                  Preencher perfil com os dados do CV
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-2 flex items-center gap-2 rounded-card bg-danger-subtle p-2 text-sm text-danger-ink"
        >
          <AlertCircle size={14} strokeWidth={1.75} />
          {error}
        </div>
      )}
    </section>
  );
}
