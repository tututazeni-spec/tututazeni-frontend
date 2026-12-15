// components/competencies/CompetencyDetailModal.tsx
// Abre ao clicar num cartão do catálogo. Leitura aberta a qualquer
// utilizador autenticado — GET /competencies/:id não tem @Roles. As acções
// de gestão no rodapé (Editar / Arquivar / Reactivar) só aparecem quando
// `canManage` (ADMIN/RH), espelhando @Roles(ADMIN, RH) em
// competencies.controller.ts. "Apagar" é mais restrito — só aparece com
// `canDelete` (ADMIN), espelhando @Roles(ADMIN) no DELETE /competencies/:id.
//
// Desenho: igual à ficha do Formador (TrainerDetailModal), via as peças
// partilhadas de ui/DetailCardParts.
//
// Arquivar → PATCH /competencies/:id/archive (status = INACTIVE).
// Reactivar → PUT /competencies/:id { status: 'ACTIVE' } (não há endpoint
// dedicado; o update parcial serve).
// Apagar → DELETE /competencies/:id. É permanente e irreversível (ao
// contrário de arquivar). O backend recusa (400) se houver utilizadores
// associados; o botão já aparece desativado nesse caso, com o toast de erro
// a servir de rede de segurança. Todos invalidam ['competencies'] para o
// catálogo e o dashboard refrescarem.

'use client';

import type { CSSProperties } from 'react';
import { AlertCircle, MoreHorizontal, ArrowRight } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Avatar } from '@/components/ui/Avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { cardSolidColor } from './cardColors';
import {
  FEATURED_FADE_MASK,
  featuredKeyForName,
  featuredVisual,
} from './FeaturedCompetencyCard';
import { CATEGORY_CFG } from './constants';
import type { CompetencyDetail } from './types';

export interface CompetencyDetailModalProps {
  competencyId: number;
  canManage: boolean;
  /** ADMIN: mostra a acção "Apagar" (DELETE /competencies/:id é @Roles(ADMIN)). */
  canDelete: boolean;
  onEdit: () => void;
  onClose: () => void;
}

export function CompetencyDetailModal({
  competencyId,
  canManage,
  canDelete,
  onEdit,
  onClose,
}: CompetencyDetailModalProps) {
  const confirm = useConfirm();
  const toast = useToast();

  const { data, isLoading, error } = useApiQuery<CompetencyDetail>(
    queryKeys.competencies.detail(competencyId),
    `/competencies/${competencyId}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const invalidateKeys = [
    queryKeys.competencies.all,
    queryKeys.competencies.detail(competencyId),
  ];
  const toastError = (e: Error) =>
    toast({ title: e.message, intent: 'danger' });

  const archive = useApiMutation(
    () => apiClient.patch(`/competencies/${competencyId}/archive`),
    {
      invalidateKeys,
      onSuccess: () => {
        toast({ title: 'Competência arquivada.', intent: 'success' });
        onClose();
      },
      onError: toastError,
    },
  );
  const reactivate = useApiMutation(
    () => apiClient.put(`/competencies/${competencyId}`, { status: 'ACTIVE' }),
    {
      invalidateKeys,
      onSuccess: () => {
        toast({ title: 'Competência reactivada.', intent: 'success' });
        onClose();
      },
      onError: toastError,
    },
  );
  const remove = useApiMutation(
    () => apiClient.delete(`/competencies/${competencyId}`),
    {
      invalidateKeys,
      onSuccess: () => {
        toast({ title: 'Competência eliminada.', intent: 'success' });
        onClose();
      },
      onError: toastError,
    },
  );
  const busy = archive.isPending || reactivate.isPending || remove.isPending;

  async function onArchive() {
    const ok = await confirm({
      title: `Arquivar "${data?.name}"?`,
      message:
        'Deixa de aparecer no catálogo activo. Os perfis de utilizadores mantêm-se.',
      confirmLabel: 'Arquivar',
      destructive: true,
    });
    if (ok) archive.mutate(undefined);
  }

  async function onDelete() {
    const ok = await confirm({
      title: `Eliminar "${data?.name}"?`,
      message:
        'A competência é apagada de forma permanente e irreversível. Para a remover do catálogo sem perder o registo, arquive-a em vez de eliminar.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (ok) remove.mutate(undefined);
  }

  const featured = data ? featuredKeyForName(data.name) : undefined;
  const visual = featuredVisual(featured ?? 'adaptability');
  const archived = data?.status === 'INACTIVE';
  const usersAttached = (data?._count.userCompetencies ?? 0) > 0;

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={data?.name ?? 'Competência'}
        hideHeading
        navyClose
        className="max-w-4xl max-h-[90vh] overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md"
        // As peças de DetailCardParts pintam o azul marinho com esta variável:
        // aqui passa a ser a cor do cartão da competência no catálogo.
        style={
          {
            background: visual.t.background,
            '--detail-label': '#0F1F3D',
            '--color-brand-ink': cardSolidColor(competencyId),
            '--color-brand': cardSolidColor(competencyId),
            '--color-brand-hover': cardSolidColor(competencyId),
            '--color-brand-active': cardSolidColor(competencyId),
          } as CSSProperties
        }
      >
        {isLoading ? (
          <div className="mt-5">
            <Skeleton rows={4} />
          </div>
        ) : error || !data ? (
          <div className="mt-5 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
            <AlertCircle size={16} strokeWidth={1.75} />
            Não foi possível carregar a competência.
          </div>
        ) : (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Mais ações"
                  className="absolute right-[3.25rem] top-4 z-20 rounded-full bg-[#0F1F3D] p-1.5 text-white shadow-md hover:bg-[#1A3F8F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <MoreHorizontal size={18} strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={onClose}>Fechar</DropdownMenuItem>
                {canManage && (
                  <DropdownMenuItem disabled={busy} onSelect={onEdit}>
                    Editar
                  </DropdownMenuItem>
                )}
                {canManage &&
                  (archived ? (
                    <DropdownMenuItem
                      disabled={busy}
                      onSelect={() => reactivate.mutate(undefined)}
                    >
                      Reactivar
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem disabled={busy} onSelect={onArchive}>
                      Arquivar
                    </DropdownMenuItem>
                  ))}
                {canManage && canDelete && (
                  <DropdownMenuItem
                    disabled={busy || usersAttached}
                    onSelect={onDelete}
                    className="text-danger"
                  >
                    Apagar
                    {usersAttached && (
                      <span className="mt-0.5 block text-xs text-ink-faint">
                        Tem {data._count.userCompetencies} utilizadores
                        associados — arquive em vez de eliminar.
                      </span>
                    )}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <div className="relative grid md:grid-cols-[210px_1fr]">
              {/* Barra lateral: Código / Família / Responsável */}
              <aside className="space-y-3 px-5 pb-2 pt-14 md:py-10 md:pr-3">
                <div
                  className="rounded-2xl px-4 py-3 text-white shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
                  style={{ background: visual.t.arrowBg }}
                >
                  <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-white/75">
                    Código
                  </div>
                  <div className="mt-1 break-words font-body text-sm font-semibold text-white">
                    {data.code || '—'}
                  </div>
                </div>
                <div className="px-4 py-2">
                  <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60">
                    Família
                  </div>
                  <div className="mt-1 break-words font-body text-sm font-semibold text-[#0F1F3D]">
                    {data.family || '—'}
                  </div>
                </div>
                <div className="px-4 py-2">
                  <div className="font-body text-[11px] font-semibold uppercase leading-tight tracking-wide text-[#0F1F3D]/60">
                    Responsável pela competência
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    {data.owner && (
                      <Avatar
                        name={data.owner.fullName}
                        url={data.owner.avatarUrl ?? undefined}
                        size="lg"
                      />
                    )}
                    <span className="min-w-0 break-words font-body text-sm font-semibold text-[#0F1F3D]">
                      {data.owner?.fullName ?? '—'}
                    </span>
                  </div>
                </div>
              </aside>

              {/* Painel principal */}
              <div className="relative flex min-w-0 flex-col px-5 pb-6 md:px-8 md:pt-10">
                {featured && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-0 hidden h-[250px] md:block"
                    style={{
                      aspectRatio: `${visual.t.art.w} / ${visual.t.art.h}`,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={visual.image}
                      alt=""
                      draggable={false}
                      className="h-full w-full select-none"
                      style={{
                        filter: visual.hueShift
                          ? `hue-rotate(${visual.hueShift}deg)`
                          : undefined,
                        WebkitMaskImage: FEATURED_FADE_MASK,
                        maskImage: FEATURED_FADE_MASK,
                      }}
                    />
                    <span
                      className="absolute flex aspect-square -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white"
                      style={{
                        left: `${visual.t.art.cx}%`,
                        top: `${visual.t.art.cy}%`,
                        width: `${visual.t.art.d}%`,
                        background: visual.t.arrowBg,
                        boxShadow: visual.t.arrowRing
                          ? 'inset 0 0 0 1.5px #fff'
                          : undefined,
                      }}
                    >
                      <ArrowRight size={20} strokeWidth={2.5} />
                    </span>
                  </div>
                )}

                <div className="relative z-10 md:max-w-[55%]">
                  <h2 className="break-words font-display text-[28px] font-extrabold leading-tight text-[#0F1F3D] md:text-[34px]">
                    {data.name}
                  </h2>
                  {visual.t.description && featured && (
                    <p className="mt-3 font-body text-[15px] leading-snug text-[#1F2937]">
                      {visual.t.description}
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#1558B5] px-3 py-0.5 font-body text-xs font-medium text-white">
                      {CATEGORY_CFG[data.category]?.label ?? data.category}
                    </span>
                    {data.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full bg-[#1558B5] px-3 py-0.5 font-body text-xs font-medium text-white"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 mt-6 grid gap-5 border-t border-[#0F1F3D]/10 pt-5 md:mt-[72px] md:grid-cols-3 md:gap-0">
                  <div className="md:pr-4">
                    <div>
                      <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60">
                        Cursos
                      </div>
                      <div className="mt-1 font-body text-2xl font-bold leading-none text-[#0F1F3D]">
                        {data.courses.length}
                      </div>
                    </div>
                  </div>
                  <div className="md:border-l md:border-[#0F1F3D]/10 md:px-4">
                    <div className="min-w-0">
                      <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60">
                        Objetivo
                      </div>
                      <div className="mt-1 whitespace-pre-wrap break-words font-body text-sm text-[#374151]">
                        {data.objective || '—'}
                      </div>
                    </div>
                  </div>
                  <div className="md:border-l md:border-[#0F1F3D]/10 md:pl-4">
                    <div className="min-w-0">
                      <div className="font-body text-[11px] font-semibold uppercase tracking-wide text-[#0F1F3D]/60">
                        Descrição
                      </div>
                      <div className="mt-1 whitespace-pre-wrap break-words font-body text-sm text-[#374151]">
                        {data.description || '—'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
