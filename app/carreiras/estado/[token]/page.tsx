'use client';

// Área do candidato (por link pessoal): estado da candidatura, histórico, desistência e
// pedido de eliminação dos dados. O token é segredo — não vai para analytics nem logs de UI.

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Lock } from 'lucide-react';
import { careersFetch } from '@/lib/careersApi';
import { formatDate } from '@/lib/format';
import { APPLICATION_STATUS } from '@/components/recruitment/constants';
import { PublicShell } from '@/components/recruitment/public/PublicShell';
import type { TrackStatus } from '@/components/recruitment/public/types';
import { resolveBadge } from '@/lib/statusBadge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

export default function CandidateTrackingPage() {
  const { token } = useParams<{ token: string }>();
  const qc = useQueryClient();
  const [message, setMessage] = useState('');
  const key = ['careers', 'track', token];
  const path = `/applications/${encodeURIComponent(token)}`;

  const status = useQuery({
    queryKey: key,
    queryFn: () => careersFetch<TrackStatus>(path),
    retry: false,
  });
  const withdraw = useMutation({
    mutationFn: () =>
      careersFetch(`${path}/withdraw`, { method: 'POST', body: {} }),
    onSuccess: () => {
      setMessage('Desistência registada.');
      void qc.invalidateQueries({ queryKey: key });
    },
    onError: (e: Error) => setMessage(e.message),
  });
  const humanReview = useMutation({
    mutationFn: () =>
      careersFetch(`${path}/human-review`, { method: 'POST', body: {} }),
    onSuccess: () =>
      setMessage(
        'Pedido registado. Um recrutador irá rever a sua candidatura e contactá-lo.',
      ),
    onError: (e: Error) => setMessage(e.message),
  });
  const erasure = useMutation({
    mutationFn: () =>
      careersFetch(`${path}/erasure-request`, { method: 'POST', body: {} }),
    onSuccess: () =>
      setMessage(
        'Pedido de eliminação registado. A equipa de RH irá tratá-lo e contactá-lo.',
      ),
    onError: (e: Error) => setMessage(e.message),
  });

  if (status.isError) {
    return (
      <PublicShell>
        <EmptyState
          icon={Lock}
          title="Link inválido"
          description="Não encontrámos nenhuma candidatura para este link."
        />
      </PublicShell>
    );
  }

  const s = status.data;
  const badge = s ? resolveBadge(APPLICATION_STATUS, s.status) : null;
  return (
    <PublicShell>
      {!s ? (
        <Skeleton
          rows={1}
          itemClassName="h-40 w-full rounded-card bg-surface-sunken"
        />
      ) : (
        <>
          <h1 className="font-display text-2xl font-bold text-ink">
            Olá, {s.candidateFirstName}
          </h1>
          <p className="mt-1 font-body text-sm text-ink-muted">
            {s.vacancy
              ? `Candidatura: ${s.vacancy.title}`
              : 'Candidatura espontânea'}{' '}
            · enviada em {formatDate(s.appliedAt)}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {badge && (
              <span
                className={`rounded-pill px-3 py-1 text-sm font-semibold ${badge.cls}`}
              >
                {badge.label}
              </span>
            )}
            {s.stage && (
              <span className="font-body text-sm text-ink">
                Etapa atual: {s.stage}
              </span>
            )}
          </div>

          {s.timeline.length > 0 && (
            <ol className="mt-6 space-y-2" aria-label="Percurso da candidatura">
              {s.timeline.map((t, i) => (
                <li
                  key={`${t.stage}-${i}`}
                  className="flex items-center gap-2 font-body text-sm text-ink"
                >
                  <CheckCircle2 size={16} className="text-brand" aria-hidden />
                  {t.stage}
                  <span className="text-xs text-ink-muted">
                    {formatDate(t.at)}
                  </span>
                </li>
              ))}
            </ol>
          )}

          {s.aiNotice && (
            <div className="mt-6 rounded-card border border-border bg-surface-sunken p-4">
              <p className="font-body text-sm text-ink">{s.aiNotice.text}</p>
              {s.aiNotice.canRequestReview && (
                <Button
                  className="mt-3"
                  intent="secondary"
                  type="button"
                  disabled={humanReview.isPending}
                  onClick={() => humanReview.mutate()}
                >
                  Pedir revisão por uma pessoa
                </Button>
              )}
            </div>
          )}

          {message && (
            <p
              role="status"
              className="mt-6 rounded-card bg-info-subtle p-3 font-body text-sm text-info-ink"
            >
              {message}
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-2 border-t border-border pt-4">
            {(s.status === 'ACTIVE' || s.status === 'TALENT_POOL') && (
              <Button
                intent="secondary"
                type="button"
                disabled={withdraw.isPending}
                onClick={() => withdraw.mutate()}
              >
                Desistir da candidatura
              </Button>
            )}
            <Button
              intent="ghostDanger"
              type="button"
              disabled={erasure.isPending}
              onClick={() => erasure.mutate()}
            >
              Pedir eliminação dos meus dados
            </Button>
          </div>
        </>
      )}
    </PublicShell>
  );
}
