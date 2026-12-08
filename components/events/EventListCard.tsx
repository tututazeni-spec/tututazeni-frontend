// components/events/EventListCard.tsx
// Cartão de evento da aba "Eventos", no desenho de public/images/card para
// cursos criados.jpeg: a imagem do evento (Event.bannerUrl) ocupa o topo e
// desvanece para azul-marinho; por baixo, data/participantes e
// organizador/local, e o título com barra azul e botão redondo de abrir.
// Sem imagem, o topo mostra o ícone do tipo de evento.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import {
  CalendarDays,
  ChevronRight,
  MapPin,
  MoreVertical,
  Send,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { formatDate as fmtDate } from '@/lib/format';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { PARTICIPANT_STATUS, TYPE_CFG } from './constants';
import {
  EVENT_BADGE_COLORS,
  EVENT_STATUS_ON_DARK,
  EventBadge,
} from './EventBadges';

const PARTICIPANT_BADGE_COLOR: Record<string, string> = {
  PENDING: '#C77D0A',
  CONFIRMED: '#16A765',
  WAITLIST: '#1267B8',
  PRESENT: '#16A765',
  ABSENT: '#C23A52',
  CANCELLED: '#6B7280',
  NO_SHOW: '#C23A52',
  REJECTED: '#C23A52',
};
import type { Event, EventStatus, ParticipantStatus } from './types';

/** Azul-marinho da marca (--color-brand-ink no tema claro). */
const NAVY = '#0F1F3D';

export interface MetricProps {
  icon: LucideIcon;
  iconClassName?: string;
  children: React.ReactNode;
}

export function Metric({
  icon: Icon,
  iconClassName = 'text-brand-muted',
  children,
}: MetricProps) {
  return (
    <div className="flex items-center gap-2 px-3 text-[15px] text-brand first:pl-0 last:pr-0">
      <Icon
        size={22}
        strokeWidth={1.75}
        className={`shrink-0 ${iconClassName}`}
      />
      <span>{children}</span>
    </div>
  );
}

export interface InfoRowProps {
  icon?: LucideIcon;
  /** Substitui o ícone (ex.: avatar do utilizador). */
  leading?: React.ReactNode;
  accent: string;
  children: React.ReactNode;
}

export function InfoRow({
  icon: Icon,
  leading,
  accent,
  children,
}: InfoRowProps) {
  return (
    <div className="flex items-center gap-3 rounded-[14px] bg-brand-soft px-4 py-3 text-[15px] text-brand">
      {leading ??
        (Icon && (
          <Icon
            size={20}
            strokeWidth={1.75}
            className="shrink-0"
            style={{ color: accent }}
          />
        ))}
      <span className="min-w-0 flex-1 break-words">{children}</span>
      <ChevronRight
        size={18}
        strokeWidth={1.75}
        className="shrink-0"
        style={{ color: accent }}
      />
    </div>
  );
}

function Fact({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 text-[15px] font-medium text-white">
      <Icon size={22} strokeWidth={1.5} className="shrink-0" aria-hidden />
      <span className="line-clamp-1 break-words">{children}</span>
    </div>
  );
}

export interface EventListCardProps {
  event: Event;
  onOpen: () => void;
  /** Itens do menu de acções (DropdownMenuItem); omitido = sem menu. */
  menu?: React.ReactNode;
  /** Estado do próprio utilizador no evento (colaborador: catálogo e meus eventos). */
  myStatus?: ParticipantStatus;
  /** Rascunho: mostra o botão "Publicar" no cartão. */
  onPublish?: () => void;
  publishing?: boolean;
}

export function EventListCard(props: ComponentProps<typeof EventListCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <EventListCardBody {...props} />
    </Lift>
  );
}

function EventListCardBody({
  event: e,
  onOpen,
  menu,
  myStatus,
  onPublish,
  publishing,
}: EventListCardProps) {
  const typeCfg = TYPE_CFG[e.type] ?? TYPE_CFG.CORPORATE;
  const place = e.location ?? (e.modalidade === 'ONLINE' ? 'Online' : null);
  const subtitle = [
    e.category ?? typeCfg.label,
    e.department?.name,
    e.unit?.name,
  ]
    .filter(Boolean)
    .join(' - ');

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(ev) => {
        if (ev.target !== ev.currentTarget) return;
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onOpen();
        }
      }}
      className="relative flex cursor-pointer flex-col overflow-hidden rounded-[20px] text-white shadow-[0_4px_14px_rgba(21,47,89,0.25)] transition-all duration-200 ease-out hover:shadow-[0_10px_24px_rgba(21,47,89,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      style={{ background: NAVY }}
    >
      {/* Topo: imagem do evento a desvanecer para o azul-marinho */}
      <div className="relative h-[230px] shrink-0">
        {e.bannerUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={e.bannerUrl}
            alt={`Imagem do evento ${e.title}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${NAVY}00 40%, ${NAVY}D9 80%, ${NAVY} 100%)`,
          }}
        />
        <div className="absolute right-4 top-4 flex items-center gap-2">
          {e.mandatory && (
            <EventBadge color={EVENT_BADGE_COLORS.mandatory}>
              Obrigatório
            </EventBadge>
          )}
          {myStatus && (
            <EventBadge color={PARTICIPANT_BADGE_COLOR[myStatus] ?? '#1267B8'}>
              {PARTICIPANT_STATUS[myStatus]?.label ?? myStatus}
            </EventBadge>
          )}
          <EventBadge
            color={
              (
                EVENT_STATUS_ON_DARK[e.status as EventStatus] ??
                EVENT_STATUS_ON_DARK.PUBLISHED
              ).color
            }
          >
            {
              (
                EVENT_STATUS_ON_DARK[e.status as EventStatus] ??
                EVENT_STATUS_ON_DARK.PUBLISHED
              ).label
            }
          </EventBadge>
          {menu && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Acções do evento"
                  onClick={(ev) => ev.stopPropagation()}
                  onKeyDown={(ev) => ev.stopPropagation()}
                  className="rounded-full bg-brand p-2.5 text-white shadow-sm hover:bg-[#162B52]"
                >
                  <MoreVertical size={18} strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">{menu}</DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-4 px-6 pt-1">
        <Fact icon={CalendarDays}>{fmtDate(e.startAt)}</Fact>
        <Fact icon={Users}>
          {e.confirmedCount ?? 0}/{e._count.participants} - {e.maxCapacity}
        </Fact>
        <Fact icon={User}>{e.organizer.fullName}</Fact>
        {place ? <Fact icon={MapPin}>{place}</Fact> : <span />}
      </div>

      <div
        className={`mt-6 flex flex-1 items-center gap-4 px-6 ${onPublish ? 'pb-4' : 'pb-6'}`}
      >
        <span
          aria-hidden
          className="h-16 w-1 shrink-0 self-stretch rounded-full"
          style={{ background: '#FFFFFF' }}
        />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 font-display text-[24px] font-semibold leading-tight">
            {e.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-[15px] text-on-brand-muted">
            {subtitle}
          </p>
        </div>
        <span
          aria-hidden
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white"
          style={{ color: NAVY }}
        >
          <ChevronRight size={26} strokeWidth={2} />
        </span>
      </div>

      {onPublish && (
        <div className="px-6 pb-6">
          <button
            type="button"
            disabled={publishing}
            onClick={(ev) => {
              ev.stopPropagation();
              onPublish();
            }}
            onKeyDown={(ev) => ev.stopPropagation()}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-3 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-60"
            style={{ color: NAVY }}
          >
            <Send size={18} strokeWidth={1.75} aria-hidden />
            {publishing ? 'A publicar…' : 'Publicar'}
          </button>
        </div>
      )}
    </div>
  );
}
