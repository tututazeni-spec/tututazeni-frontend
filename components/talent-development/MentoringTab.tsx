// components/talent-development/MentoringTab.tsx
// Separador "Mentoria" — grelha de pares mentor/mentee filtrável por
// estado. Dados próprios (useApiQuery) + apresentação. Extraído de
// app/(platform)/talent-development/page.tsx.
//
// MENTOR/MENTEE: par de etiquetas de papel (não estado, não série de
// dados) — mapeadas para as duas cores de marca da fundação (primary/
// accent) só para distinguir visualmente os dois lados do par.

'use client';

import { useState } from 'react';
import { Activity, Clock, Plus } from 'lucide-react';
import { getInitials } from '@/lib/format';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useHasRole } from '@/hooks/useCurrentRole';
import { MGMT_ROLES } from '@/lib/roles';
import { NewMentoringModal } from './NewMentoringModal';
import { MentoringSessionsModal } from './MentoringSessionsModal';
import { apiClient } from '@/lib/apiClient';
import { useApiMutation } from '@/hooks/useApiQuery';
import { useToast } from '@/providers/ToastProvider';
import { STATUS_CFG, STATUS_LABEL } from './constants';
import type { ListMeta, MentoringPair } from './types';

const STATUS_FILTERS = ['DRAFT', 'ACTIVE', 'COMPLETED', 'PAUSED'] as const;

// Cartão horizontal (referência: public/images/mentoria.jpeg): foto do
// mentor à esquerda, dados ao centro, mentorado à direita após divisória.
interface MentoringCardProps {
  m: MentoringPair;
  canManage: boolean;
  publishing: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onPublish: () => void;
}

function MentoringCard({
  m,
  canManage,
  publishing,
  onOpen,
  onEdit,
  onPublish,
}: MentoringCardProps) {
  const isActive = m.status === 'ACTIVE';
  const isDraft = m.status === 'DRAFT';
  const done = (m.sessions ?? []).filter((x) => x.status === 'DONE').length;
  return (
    <div
      role={isDraft ? undefined : 'button'}
      tabIndex={isDraft ? undefined : 0}
      onClick={isDraft ? undefined : onOpen}
      onKeyDown={
        isDraft
          ? undefined
          : (ev) => {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                onOpen();
              }
            }
      }
      className={`relative flex min-h-[10.5rem] overflow-hidden rounded-2xl border border-border bg-gradient-to-r from-white via-[#f3f6fd] to-[#e9f7f3] shadow-md ${isDraft ? '' : 'cursor-pointer'}`}
    >
      {/* Ondas decorativas (fundo) */}
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 h-full w-2/3 opacity-60"
        viewBox="0 0 400 160"
        preserveAspectRatio="none"
        fill="none"
      >
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M0 ${150 - i * 6} C120 ${60 + i * 8}, 240 ${170 - i * 10}, 400 ${40 + i * 10}`}
            stroke="#34d399"
            strokeOpacity={0.35 - i * 0.05}
            strokeWidth="1"
          />
        ))}
      </svg>

      {/* Foto do mentor */}
      <div className="relative w-32 shrink-0 sm:w-44">
        {m.mentor.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={m.mentor.avatarUrl}
            alt={m.mentor.fullName}
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary to-accent font-display text-4xl font-semibold text-canvas">
            {getInitials(m.mentor.fullName)}
          </div>
        )}
        {/* Borda curva azul + verde, a recortar a foto */}
        <svg
          aria-hidden
          className="absolute inset-y-0 -right-px h-full w-8"
          viewBox="0 0 32 100"
          preserveAspectRatio="none"
        >
          <path d="M0 0 H32 V100 H12 C34 70 34 30 0 0 Z" fill="#fff" />
          <path
            d="M0 0 C34 30 34 70 12 100"
            stroke="#0F1F3D"
            strokeWidth="5"
            fill="none"
          />
          <path
            d="M6 0 C40 30 40 70 18 100"
            stroke="#16a34a"
            strokeWidth="1.8"
            fill="none"
          />
        </svg>
      </div>

      {/* Dados */}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-4 py-3">
        <div className="flex items-center gap-2">
          {isActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success px-3.5 py-1 font-body text-sm font-semibold text-white shadow-sm">
              <span className="h-2 w-2 rounded-full bg-canvas" />
              {STATUS_LABEL[m.status] ?? m.status}
            </span>
          ) : (
            <StatusBadge value={m.status} map={STATUS_CFG} />
          )}
          {m.reverseMentoring && <Badge intent="info">Reversa</Badge>}
        </div>
        <p className="truncate font-display text-xl font-bold text-brand">
          {m.mentor.fullName}
        </p>
        <p className="truncate font-body text-base text-ink-muted">
          → {m.mentee.fullName}
        </p>
        {m.objective && (
          <p className="line-clamp-1 font-body text-base italic text-ink-muted">
            &quot;{m.objective}&quot;
          </p>
        )}
        <div className="mt-1 flex items-center gap-3 font-body text-sm font-medium text-ink">
          <span className="flex items-center gap-1.5">
            <Activity size={14} strokeWidth={1.75} />
            {m.totalSessions
              ? isDraft
                ? `${m.totalSessions} sessões`
                : `${done}/${m.totalSessions} feitas`
              : `${m._count?.sessions ?? 0} sessões`}
          </span>
          {m.durationMonths && (
            <>
              <span className="h-4 w-px bg-border" />
              <span className="flex items-center gap-1.5">
                <Clock size={14} strokeWidth={1.75} />
                {m.durationMonths}m
              </span>
            </>
          )}
        </div>
        {isDraft && canManage && (
          <div className="mt-2 flex gap-2">
            <Button size="sm" intent="secondary" onClick={onEdit}>
              Editar
            </Button>
            <Button
              size="sm"
              disabled={publishing || !m.totalSessions}
              title={
                m.totalSessions
                  ? undefined
                  : 'Defina o número de sessões para publicar'
              }
              onClick={onPublish}
            >
              Publicar
            </Button>
          </div>
        )}
      </div>

      {/* Mentorado */}
      <div className="relative my-6 hidden w-36 shrink-0 flex-col items-center justify-center gap-2 border-l border-border sm:flex">
        {m.mentee.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={m.mentee.avatarUrl}
            alt={m.mentee.fullName}
            className="h-14 w-14 rounded-full object-cover shadow-md"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-[#c2751f] to-[#8a4b12] font-display text-xl font-bold text-white shadow-md">
            {getInitials(m.mentee.fullName)}
          </div>
        )}
        <span className="font-body text-xs font-bold tracking-wide text-brand">
          MENTORADO
        </span>
      </div>
    </div>
  );
}

export function MentoringTab() {
  const [status, setStatus] = useState<string>('ACTIVE');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<MentoringPair | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const notify = useToast();
  const publish = useApiMutation(
    (id: number) => apiClient.post(`/talent/mentoring/${id}/publish`, {}),
    {
      invalidateKeys: [queryKeys.talentDevelopment.all],
      onSuccess: () => {
        notify({ title: 'Mentoria publicada', intent: 'success' });
        setStatus('ACTIVE');
      },
      onError: (e) =>
        notify({
          title: 'Não foi possível publicar',
          description: e.message,
          intent: 'danger',
        }),
    },
  );
  const canCreate = useHasRole(MGMT_ROLES);

  const params = { status, limit: 30 };
  const { data, isLoading } = useApiQuery<{
    data: MentoringPair[];
    meta: ListMeta;
  }>(queryKeys.talentDevelopment.mentoring(status), '/talent/mentoring', {
    params,
    staleTime: STALE_TIME.SEMI_STATIC,
  });

  if (isLoading)
    return (
      <Skeleton
        rows={3}
        wrapperClassName="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
        itemClassName="skeleton-shimmer h-40 rounded-card"
      />
    );

  return (
    <div className="space-y-4">
      {creating && (
        <NewMentoringModal
          onClose={() => setCreating(false)}
          onSaved={() => setStatus('DRAFT')}
        />
      )}
      {editing && (
        <NewMentoringModal editing={editing} onClose={() => setEditing(null)} />
      )}
      {openId !== null && (
        <MentoringSessionsModal
          mentoringId={openId}
          onClose={() => setOpenId(null)}
        />
      )}
      {/* Filter */}
      <div className="flex items-center gap-2">
        {STATUS_FILTERS.map((s) => (
          <Button
            key={s}
            size="sm"
            intent={status === s ? 'primary' : 'secondary'}
            onClick={() => setStatus(s)}
          >
            {STATUS_LABEL[s] ?? s}
          </Button>
        ))}
        <span className="ml-auto font-body text-xs text-ink-faint">
          {data?.meta.total ?? 0} mentorias
        </span>
        {canCreate && (
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} strokeWidth={1.75} /> Nova mentoria
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {data?.data.map((m) => (
          <MentoringCard
            key={m.id}
            m={m}
            canManage={canCreate}
            publishing={publish.isPending}
            onOpen={() => setOpenId(m.id)}
            onEdit={() => setEditing(m)}
            onPublish={() => publish.mutate(m.id)}
          />
        ))}

        {(data?.data.length ?? 0) === 0 && (
          <div className="col-span-full">
            <EmptyState
              title="Nenhuma mentoria"
              description={`Não há mentorias no estado ${(
                STATUS_LABEL[status] ?? status
              ).toLowerCase()}.`}
            />
          </div>
        )}
      </div>
    </div>
  );
}
