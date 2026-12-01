// components/career/VacancyApplicationsModal.tsx
// Modal "Candidaturas" (RH/Gestor/Admin) — Módulo Career, secção 5.
// Revê/aceita/rejeita candidatos de uma vaga interna
// (GET + PATCH /career/vacancies/:id/applications*). Desenho fiel a
// public/images/candidatura.jpeg: painel azul marinho com ícone e curva
// verde, cartão branco com avatares grandes, selo de estado, botões com
// ícones e link "Fechar".

'use client';

import { useState, type ReactNode } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  ContactRound,
  MessageSquare,
  Star,
  X,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { cn } from '@/lib/cn';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Avatar } from '@/components/ui/Avatar';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { APPLICATION_STATUS_LABEL } from './constants';
import type { VacancyApplication } from './types';

// Selo de estado: fundo claro, ponto colorido e texto escuro a negrito.
const STATUS_PILL: Record<
  VacancyApplication['status'],
  { bg: string; dot: string; text: string }
> = {
  PENDING: { bg: 'bg-[#F5821F]', dot: 'bg-white', text: 'text-white' },
  REVIEWING: { bg: 'bg-[#2563EB]', dot: 'bg-white', text: 'text-white' },
  SHORTLISTED: { bg: 'bg-[#7C3AED]', dot: 'bg-white', text: 'text-white' },
  ACCEPTED: { bg: 'bg-[#1E8E3E]', dot: 'bg-white', text: 'text-white' },
  REJECTED: { bg: 'bg-[#D32027]', dot: 'bg-white', text: 'text-white' },
};

const OUTLINE_BTN =
  'inline-flex h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] border-[1.5px] border-[#A9BAD8] bg-white px-3 font-body text-[13px] font-bold text-[#0F1F3D] transition-colors hover:bg-[#F3F6FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50 disabled:cursor-not-allowed disabled:opacity-60';

export interface VacancyApplicationsModalProps {
  vacancyId: number;
  vacancyTitle: string;
  onClose: () => void;
}

export function VacancyApplicationsModal({
  vacancyId,
  vacancyTitle,
  onClose,
}: VacancyApplicationsModalProps) {
  const {
    data: applications = [],
    isLoading: loading,
    refetch,
  } = useApiQuery<VacancyApplication[]>(
    queryKeys.career.vacancyApplications(vacancyId),
    `/career/vacancies/${vacancyId}/applications`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={`Candidaturas — ${vacancyTitle}`}
        hideHeading
        className="max-w-[883px] overflow-hidden border-0 bg-[#E9EEF8] p-0"
      >
        <div className="flex max-h-[85vh]">
          {/* Painel azul marinho com ícone e curva verde */}
          <div
            aria-hidden="true"
            className="relative hidden w-[104px] shrink-0 overflow-hidden bg-[#0F1F3D] sm:block"
          >
            <ContactRound
              size={44}
              strokeWidth={1.75}
              className="absolute left-1/2 top-12 -translate-x-1/2 text-white"
            />
            <div className="absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-gradient-to-t from-[#1FA64D] to-[#34C463]" />
            <div className="absolute -bottom-20 -left-16 h-52 w-52 rounded-full bg-[#0F1F3D]" />
          </div>

          {/* Cartão branco */}
          <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-[20px] bg-white shadow-[0_4px_24px_rgba(15,31,61,0.12)] sm:-ml-3">
            <h2
              aria-hidden="true"
              className="px-7 pb-4 pr-14 pt-6 font-body text-xl font-extrabold text-[#0F1F3D]"
            >
              Candidaturas — {vacancyTitle}
            </h2>

            <div className="modal-scroll min-h-0 flex-1 overflow-y-auto px-7">
              {loading ? (
                <Skeleton rows={3} />
              ) : applications.length === 0 ? (
                <EmptyState
                  title="Sem candidaturas"
                  description="Ainda ninguém se candidatou a esta vaga."
                />
              ) : (
                <div className="divide-y divide-[#DCE3F0]">
                  {applications.map((app) => (
                    <ApplicationRow
                      key={app.id}
                      app={app}
                      onChanged={() => refetch()}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end px-7 pb-4 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="font-body text-sm font-bold text-[#1D4ED8] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      </ModalContent>
    </Modal>
  );
}

function ApplicationRow({
  app,
  onChanged,
}: {
  app: VacancyApplication;
  onChanged: () => void;
}) {
  const { data: me } = useCurrentUser();
  const [feedback, setFeedback] = useState(app.feedback ?? '');
  const [showFeedback, setShowFeedback] = useState(false);
  const [error, setError] = useState('');

  const updateStatus = useApiMutation(
    (status: VacancyApplication['status']) =>
      apiClient.patch(`/career/vacancies/applications/${app.id}/status`, {
        status,
        feedback: feedback || undefined,
      }),
    {
      onSuccess: () => {
        setShowFeedback(false);
        onChanged();
      },
      onError: (e) => setError(e.message),
    },
  );

  const run = (status: VacancyApplication['status']) => {
    setError('');
    updateStatus.mutate(status);
  };
  const busy = (status: VacancyApplication['status']) =>
    updateStatus.isPending && updateStatus.variables === status;

  const position = app.user.position?.name;
  const department = app.user.department?.name;
  const subtitle = position
    ? department
      ? `${position} · ${department}`
      : position
    : department
      ? `— ${department}`
      : '—';
  const pill = STATUS_PILL[app.status];
  // Quem se candidata não pode avaliar a própria candidatura.
  const isOwn = me?.id === app.user.id;
  const open = app.status !== 'ACCEPTED' && app.status !== 'REJECTED' && !isOwn;

  return (
    <div className="flex items-start gap-4 py-4">
      <Avatar
        name={app.user.fullName}
        url={app.user.avatarUrl ?? undefined}
        className="!h-[76px] !w-[76px] shrink-0 text-xl ring-2 ring-[#E3E9F5]"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate font-body text-[19px] font-extrabold leading-tight text-[#0F1F3D]">
              {app.user.fullName}
            </div>
            <div className="mt-0.5 truncate font-body text-[16px] text-[#6B7A99]">
              {subtitle}
            </div>
          </div>
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-[6px] rounded-full px-[11px] py-1 font-body text-[10px] font-bold',
              pill.bg,
              pill.text,
            )}
          >
            <span
              aria-hidden="true"
              className={cn('h-1.5 w-1.5 rounded-full', pill.dot)}
            />
            {APPLICATION_STATUS_LABEL[app.status]}
          </span>
        </div>

        {app.motivation && (
          <p className="mt-2 font-body text-xs text-[#6B7A99]">
            {app.motivation}
          </p>
        )}

        {error && (
          <div className="mt-2 flex items-center gap-1.5 font-body text-xs text-danger-ink">
            <AlertCircle size={13} strokeWidth={1.75} />
            {error}
          </div>
        )}

        {showFeedback && (
          <Textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Feedback para o candidato (opcional)"
            rows={2}
            className="mt-2 w-full resize-none"
          />
        )}

        {isOwn && (
          <p className="mt-3 font-body text-xs text-[#6B7A99]">
            Esta é a sua candidatura — só outro responsável a pode avaliar.
          </p>
        )}

        {open && (
          <div className="mt-3 flex flex-nowrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowFeedback((v) => !v)}
              className={cn(OUTLINE_BTN, showFeedback && 'border-[#0F1F3D]')}
            >
              <MessageSquare size={15} strokeWidth={1.75} /> Feedback
            </button>
            {app.status === 'PENDING' && (
              <button
                type="button"
                disabled={updateStatus.isPending}
                onClick={() => run('REVIEWING')}
                className={OUTLINE_BTN}
              >
                <Clock size={15} strokeWidth={1.75} />
                {busy('REVIEWING') ? 'A guardar…' : 'Marcar em revisão'}
              </button>
            )}
            <button
              type="button"
              disabled={updateStatus.isPending}
              onClick={() => run('SHORTLISTED')}
              className={OUTLINE_BTN}
            >
              <Star size={15} strokeWidth={1.75} />
              {busy('SHORTLISTED') ? 'A guardar…' : 'Pré-seleccionar'}
            </button>
            <SolidBtn
              tone="success"
              disabled={updateStatus.isPending}
              onClick={() => run('ACCEPTED')}
              icon={<Check size={15} strokeWidth={2.25} />}
            >
              {busy('ACCEPTED') ? 'A guardar…' : 'Aceitar'}
            </SolidBtn>
            <SolidBtn
              tone="danger"
              disabled={updateStatus.isPending}
              onClick={() => run('REJECTED')}
              icon={<X size={15} strokeWidth={2.25} />}
            >
              {busy('REJECTED') ? 'A guardar…' : 'Rejeitar'}
            </SolidBtn>
          </div>
        )}
      </div>
    </div>
  );
}

function SolidBtn({
  tone,
  icon,
  children,
  disabled,
  onClick,
}: {
  tone: 'success' | 'danger';
  icon: ReactNode;
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'inline-flex h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[10px] px-3 font-body text-[13px] font-bold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50 disabled:cursor-not-allowed disabled:opacity-60',
        tone === 'success'
          ? 'bg-[hsl(140,55%,34%)] hover:bg-[hsl(140,55%,29%)]'
          : 'bg-[hsl(358,63%,47%)] hover:bg-[hsl(358,63%,42%)]',
      )}
    >
      {icon}
      {children}
    </button>
  );
}
