// components/talent-development/MentoringSessionsModal.tsx
// Sessões de uma mentoria ativa. O mentor assina a sessão como feita; o
// mentorado assinala-a como feita e o mentor aprova.

'use client';

import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useHasRole } from '@/hooks/useCurrentRole';
import { MGMT_ROLES } from '@/lib/roles';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SESSION_STATUS_CFG } from './constants';
import type { MentoringDetail } from './types';

export interface MentoringSessionsModalProps {
  mentoringId: number;
  onClose: () => void;
}

export function MentoringSessionsModal({
  mentoringId,
  onClose,
}: MentoringSessionsModalProps) {
  const notify = useToast();
  const { data: me } = useCurrentUser();
  const [error, setError] = useState('');
  const { data, isLoading } = useApiQuery<MentoringDetail>(
    queryKeys.talentDevelopment.mentoringDetail(mentoringId),
    `/talent/mentoring/${mentoringId}`,
  );

  const act = useApiMutation(
    (v: { sessionId: number; action: 'complete' | 'approve' | 'reject' }) =>
      apiClient.post(
        `/talent/mentoring/${mentoringId}/sessions/${v.sessionId}/${v.action}`,
        {},
      ),
    {
      invalidateKeys: [queryKeys.talentDevelopment.all],
      onSuccess: (_d, v) => {
        setError('');
        notify({
          title:
            v.action === 'approve'
              ? 'Sessão aprovada'
              : v.action === 'reject'
                ? 'Sessão devolvida ao mentorado'
                : 'Sessão assinalada',
          intent: 'success',
        });
      },
      onError: (e) => setError(e.message || 'Não foi possível guardar.'),
    },
  );

  const isMentor = !!me && data?.mentor.id === me.id;
  const isMentee = !!me && data?.mentee.id === me.id;
  const sessions = data?.sessions ?? [];
  const done = sessions.filter((s) => s.status === 'DONE').length;
  const canFinish =
    useHasRole(MGMT_ROLES) &&
    data?.status === 'ACTIVE' &&
    sessions.length > 0 &&
    done === sessions.length;
  const finish = useApiMutation(
    () => apiClient.post(`/talent/mentoring/${mentoringId}/complete`, {}),
    {
      invalidateKeys: [queryKeys.talentDevelopment.all],
      onSuccess: () => {
        notify({ title: 'Mentoria concluída', intent: 'success' });
        onClose();
      },
      onError: (e) => setError(e.message || 'Não foi possível concluir.'),
    },
  );

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title="Sessões da mentoria"
        description={
          data
            ? `${data.mentor.fullName} → ${data.mentee.fullName} · ${done}/${sessions.length} feitas`
            : undefined
        }
        // Mesmas cores do cartão da aba Mentoria.
        className="max-h-[90vh] max-w-lg overflow-y-auto bg-gradient-to-r from-white via-[#f3f6fd] to-[#e6ebf5] [&_h2]:text-brand"
      >
        {/* Ondas decorativas (fundo) */}
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 -z-10 h-full w-2/3 opacity-60"
          viewBox="0 0 400 160"
          preserveAspectRatio="none"
          fill="none"
        >
          {[0, 1, 2, 3, 4].map((i) => (
            <path
              key={i}
              d={`M0 ${150 - i * 6} C120 ${60 + i * 8}, 240 ${170 - i * 10}, 400 ${40 + i * 10}`}
              stroke="#0F1F3D"
              strokeOpacity={0.35 - i * 0.05}
              strokeWidth="1"
            />
          ))}
        </svg>
        <span
          aria-hidden
          className="mt-3 block h-0.5 rounded-pill bg-gradient-to-r from-brand via-brand to-transparent"
        />
        <div className="mt-5 space-y-2">
          {error && (
            <div className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}
          {isLoading && <Skeleton rows={3} itemClassName="h-12 rounded-card" />}
          {!isLoading && sessions.length === 0 && (
            <p className="text-sm text-ink-muted">Sem sessões.</p>
          )}
          {sessions.map((s, i) => (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-card border border-l-4 border-border border-l-brand bg-white/80 px-3 py-2 shadow-sm"
            >
              <span className="w-20 text-sm font-semibold text-brand">
                Sessão {s.number ?? i + 1}
              </span>
              <StatusBadge value={s.status} map={SESSION_STATUS_CFG} />
              <span className="ml-auto flex gap-2">
                {s.status === 'PENDING' && (isMentor || isMentee) && (
                  <Button
                    size="sm"
                    disabled={act.isPending}
                    onClick={() =>
                      act.mutate({ sessionId: s.id, action: 'complete' })
                    }
                  >
                    {isMentor ? 'Assinar como feita' : 'Marcar como feita'}
                  </Button>
                )}
                {s.status === 'AWAITING_APPROVAL' && isMentor && (
                  <Button
                    size="sm"
                    intent="secondary"
                    disabled={act.isPending}
                    onClick={() =>
                      act.mutate({ sessionId: s.id, action: 'reject' })
                    }
                  >
                    Devolver
                  </Button>
                )}
                {s.status === 'AWAITING_APPROVAL' && isMentor && (
                  <Button
                    size="sm"
                    disabled={act.isPending}
                    onClick={() =>
                      act.mutate({ sessionId: s.id, action: 'approve' })
                    }
                  >
                    Aprovar
                  </Button>
                )}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
          {canFinish && (
            <Button
              disabled={finish.isPending}
              onClick={() => finish.mutate(undefined)}
            >
              Concluir mentoria
            </Button>
          )}
          <Button intent="ghost" onClick={onClose}>
            Fechar
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
