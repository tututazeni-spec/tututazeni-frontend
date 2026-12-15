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
import {
  AlertCircle,
  Archive,
  ArrowRight,
  BookOpen,
  FileText,
  Pencil,
  Target,
  Trophy,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { detailTint } from '@/components/ui/DetailCardParts';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { cardSolidColor } from './cardColors';
import {
  FEATURED_FADE_MASK,
  featuredKeyForName,
  featuredVisual,
} from './FeaturedCompetencyCard';
import { CATEGORY_CFG } from './constants';
import type { CompetencyDetail } from './types';

// Botões do card: letra branca, sem efeito ao passar o cursor.
const NAVY_BTN =
  'border border-[#0F1F3D] bg-[#0F1F3D] text-white hover:bg-[#0F1F3D] hover:text-white';
const RED_BTN =
  'border border-[#DC2626] bg-[#DC2626] text-white hover:bg-[#DC2626] hover:text-white disabled:opacity-100';
const OUTLINE_BTN =
  'border-[1.5px] border-[#1A3F8F] bg-white/70 text-[#0F1F3D] hover:bg-white hover:text-[#0F1F3D]';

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
        className="max-w-4xl max-h-[90vh] overflow-y-auto p-0"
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
            <div className="relative grid md:grid-cols-[210px_1fr]">
              {/* Barra lateral: Código / Família / Responsável */}
              <aside className="space-y-3 px-5 pb-2 pt-14 md:py-10 md:pr-3">
                <div
                  className="rounded-2xl px-4 py-3 text-white shadow-[0_6px_16px_rgba(15,42,92,0.28)]"
                  style={{ background: visual.t.arrowBg }}
                >
                  <div className="flex items-center gap-2.5 font-body text-sm font-semibold">
                    <Trophy size={18} strokeWidth={2} aria-hidden="true" />
                    Código
                  </div>
                  <div className="mt-0.5 break-words pl-[26px] font-body text-xs text-white/90">
                    {data.code || '—'}
                  </div>
                </div>
                <div className="px-4 py-2">
                  <div className="flex items-center gap-2.5 font-body text-sm font-semibold text-[#0F1F3D]">
                    <Users size={18} strokeWidth={2} style={{ color: visual.t.footerFg }} aria-hidden="true" />
                    Família
                  </div>
                  <div className="mt-0.5 break-words pl-[26px] font-body text-xs text-[#374151]">
                    {data.family || '—'}
                  </div>
                </div>
                <div className="px-4 py-2">
                  <div className="flex items-center gap-2.5 font-body text-sm font-semibold leading-tight text-[#0F1F3D]">
                    <UserCircle size={18} strokeWidth={2} className="shrink-0" style={{ color: visual.t.footerFg }} aria-hidden="true" />
                    Responsável pela competência
                  </div>
                  <div className="mt-0.5 break-words pl-[26px] font-body text-xs text-[#374151]">
                    {data.owner?.fullName ?? '—'}
                  </div>
                </div>
              </aside>

              {/* Painel principal */}
              <div className="relative flex min-w-0 flex-col px-5 pb-6 md:px-8 md:pt-10">
                {featured && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 top-0 hidden h-[250px] md:block"
                    style={{ aspectRatio: `${visual.t.art.w} / ${visual.t.art.h}` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={visual.image}
                      alt=""
                      draggable={false}
                      className="h-full w-full select-none"
                      style={{
                        filter: visual.hueShift ? `hue-rotate(${visual.hueShift}deg)` : undefined,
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
                        boxShadow: visual.t.arrowRing ? 'inset 0 0 0 1.5px #fff' : undefined,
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
                    <StatusBadge value={data.category} map={CATEGORY_CFG} />
                    {data.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-full px-3 py-0.5 text-xs text-ink"
                        style={{ backgroundColor: detailTint(8) }}
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 mt-6 grid gap-5 border-t border-[#0F1F3D]/10 pt-5 md:mt-[72px] md:grid-cols-3 md:gap-0">
                  <div className="flex items-start gap-3 md:pr-4">
                    <BookOpen size={24} strokeWidth={1.75} className="mt-0.5 shrink-0" style={{ color: visual.t.footerFg }} aria-hidden="true" />
                    <div>
                      <div className="font-body text-sm font-semibold text-[#0F1F3D]">Cursos</div>
                      <div className="mt-1 font-body text-sm font-bold text-[#0F1F3D]">{data.courses.length}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 md:border-l md:border-[#0F1F3D]/10 md:px-4">
                    <Target size={24} strokeWidth={1.75} className="mt-0.5 shrink-0" style={{ color: visual.t.footerFg }} aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-body text-sm font-semibold text-[#0F1F3D]">Objetivo</div>
                      <div className="mt-1 whitespace-pre-wrap break-words font-body text-sm text-[#374151]">{data.objective || '—'}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 md:border-l md:border-[#0F1F3D]/10 md:pl-4">
                    <FileText size={24} strokeWidth={1.75} className="mt-0.5 shrink-0" style={{ color: visual.t.footerFg }} aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="font-body text-sm font-semibold text-[#0F1F3D]">Descrição</div>
                      <div className="mt-1 whitespace-pre-wrap break-words font-body text-sm text-[#374151]">{data.description || '—'}</div>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 mt-6 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    {canManage && canDelete && (
                      <>
                        <Button
                          intent="secondary"
                          className={RED_BTN}
                          onClick={onDelete}
                          loading={remove.isPending}
                          disabled={busy || usersAttached}
                        >
                          Apagar
                        </Button>
                        {usersAttached && (
                          <p className="mt-1.5 max-w-[16rem] font-body text-xs text-ink-faint">
                            Tem {data._count.userCompetencies} utilizadores
                            associados — arquive em vez de eliminar.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <Button intent="secondary" className={OUTLINE_BTN} onClick={onClose}>
                      <X size={16} strokeWidth={2} aria-hidden="true" /> Fechar
                    </Button>
                    {canManage && (
                      <>
                        <Button className={NAVY_BTN} onClick={onEdit} disabled={busy}>
                          <Pencil size={16} strokeWidth={2} aria-hidden="true" /> Editar
                        </Button>
                        {archived ? (
                          <Button
                            intent="secondary"
                            className={OUTLINE_BTN}
                            onClick={() => reactivate.mutate(undefined)}
                            loading={reactivate.isPending}
                            disabled={busy}
                          >
                            Reactivar
                          </Button>
                        ) : (
                          <Button
                            intent="secondary"
                            className={OUTLINE_BTN}
                            onClick={onArchive}
                            loading={archive.isPending}
                            disabled={busy}
                          >
                            <Archive size={16} strokeWidth={2} aria-hidden="true" /> Arquivar
                          </Button>
                        )}
                      </>
                    )}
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
