// components/trainings/ResourceDetailModal.tsx
// Ficha completa da sala / recurso — mesmo desenho da ficha do Formador
// (TrainerDetailModal): fotografia (recursos.jpeg) com curva verde à esquerda,
// dados principais à direita e painéis de igual dimensão. Mostra todos os
// dados preenchidos em "Nova sala / recurso" (ResourceFormModal) e as
// reservas activas. Abre ao clicar na linha da tabela.

'use client';

import { formatAmount, platformCurrency } from '@/lib/format';
import type { ReactNode } from 'react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { STALE_TIME } from '@/lib/queryClient';
import { queryKeys } from '@/lib/queryKeys';
import { useToast } from '@/providers/ToastProvider';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { RESOURCE_KIND_LABEL, RESOURCE_STATUS_CFG } from './constants';
import { fmtDate } from './utils';
import type { TrainingResourceItem } from './types';

export interface ResourceDetailModalProps {
  resource: TrainingResourceItem;
  onClose: () => void;
  onEdit: (resource: TrainingResourceItem) => void;
}

const GREEN = '#16A34A';
const RESOURCE_IMAGE = '/images/recursos.jpeg';
const PANEL = 'rounded-2xl border border-white/15 bg-white/5 p-4';

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-base font-semibold leading-tight">{label}</div>
      <div className="break-words text-sm text-white/90">{children}</div>
    </div>
  );
}

function InfoPanel({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={PANEL}>
      <div className="mb-2 font-display text-base font-bold">{label}</div>
      <div className="text-sm text-white/90">{children}</div>
    </div>
  );
}

export function ResourceDetailModal({
  resource: base,
  onClose,
  onEdit,
}: ResourceDetailModalProps) {
  const toast = useToast();
  const { data: detail } = useApiQuery<TrainingResourceItem>(
    ['training-resources', 'detail', base.id],
    `/training-resources/${base.id}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const r = { ...base, ...(detail ?? {}) };
  const bookings = detail?.bookings ?? [];
  const statusCfg = RESOURCE_STATUS_CFG[r.status];
  const active = r.status === 'AVAILABLE';
  const isRoom = r.kind === 'ROOM';

  const release = useApiMutation(
    (bookingId: number) =>
      apiClient.post(`/training-resources/bookings/${bookingId}/release`, {}),
    {
      invalidateKeys: [
        queryKeys.trainingResources.all,
        ['training-resources', 'detail', base.id],
      ],
      onSuccess: () =>
        toast({ title: 'Recurso libertado.', intent: 'success' }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={r.name}
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto !border-0 !bg-[#0F1F3D] !p-0 text-white"
      >
        <div className="flex min-h-[340px] flex-col md:flex-row">
          <div className="relative min-h-[260px] md:w-[42%] md:shrink-0">
            <div
              aria-hidden
              className="absolute inset-y-0 left-0 w-[106%]"
              style={{
                background: GREEN,
                clipPath: 'ellipse(100% 125% at 0% 0%)',
              }}
            />
            <div
              className="absolute inset-y-0 left-0 w-[103%] bg-slate-200"
              style={{ clipPath: 'ellipse(100% 125% at 0% 0%)' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={RESOURCE_IMAGE}
                alt={r.name}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-3 py-6 pl-8 pr-14">
            <span
              className="inline-flex w-fit items-center rounded-full px-4 py-1.5 text-base font-semibold text-white"
              style={{ background: GREEN }}
            >
              {isRoom ? 'Sala' : 'Recurso'}
            </span>
            <h2 className="break-words font-display text-4xl font-extrabold leading-tight">
              {r.name}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold text-white">
                {RESOURCE_KIND_LABEL[r.kind]}
              </span>
              <span className="inline-flex items-center gap-1.5 px-1 py-1.5 text-sm font-semibold text-white">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${
                    active ? 'bg-emerald-300' : 'bg-white/60'
                  }`}
                />
                {statusCfg.label}
              </span>
            </div>
            <div className="my-1 h-px w-full bg-white/20">
              <div className="h-px w-1/6" style={{ background: GREEN }} />
            </div>
            <div className="space-y-3">
              <InfoRow label="Código">{r.code || '—'}</InfoRow>
              <InfoRow label={isRoom ? 'Tipo de sala' : 'Categoria'}>
                {r.category || '—'}
              </InfoRow>
              <InfoRow label="Localização / Unidade">
                {r.location || '—'}
              </InfoRow>
              {isRoom ? (
                <InfoRow label="Capacidade">{r.capacity ?? '—'}</InfoRow>
              ) : (
                <InfoRow label="Quantidade">{r.quantity}</InfoRow>
              )}
            </div>
          </div>
        </div>

        <div className="grid auto-rows-fr gap-3 px-6 pt-2 md:grid-cols-3 [&>div]:min-h-[120px]">
          <InfoPanel label={`Custo (${platformCurrency()})`}>
            {r.cost != null ? formatAmount(r.cost) : '—'}
          </InfoPanel>
          <InfoPanel label="Responsável">
            {r.responsible?.fullName ?? '—'}
          </InfoPanel>
          <InfoPanel label="Equipamentos disponíveis">
            {r.equipment.length === 0 ? (
              '—'
            ) : (
              <ul className="space-y-0.5">
                {r.equipment.map((e) => (
                  <li key={e}>• {e}</li>
                ))}
              </ul>
            )}
          </InfoPanel>
          <InfoPanel label="Observações">
            <span className="whitespace-pre-wrap">{r.notes || '—'}</span>
          </InfoPanel>
        </div>

        <div className="px-6 pt-3">
          <InfoPanel label="Reservas activas">
            {bookings.length === 0 ? (
              'Sem reservas activas'
            ) : (
              <div className="space-y-2">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <span>
                      {b.training?.title ?? `Sessão #${b.sessionId}`} —{' '}
                      {fmtDate(b.startAt)} – {fmtDate(b.endAt)}
                    </span>
                    <button
                      type="button"
                      disabled={release.isPending && release.variables === b.id}
                      onClick={() => release.mutate(b.id)}
                      className="rounded-full border border-white/70 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-50"
                    >
                      Libertar
                    </button>
                  </div>
                ))}
              </div>
            )}
          </InfoPanel>
        </div>

        <div className="flex gap-3 p-6">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-full border border-white/70 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={() => onEdit(r)}
            className="flex-1 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0F1F3D] transition-colors hover:bg-white/90"
          >
            Editar
          </button>
        </div>
      </ModalContent>
    </Modal>
  );
}
