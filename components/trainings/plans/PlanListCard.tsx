// components/trainings/plans/PlanListCard.tsx
// Cartão do Plano de Formação no desenho do cartão da aba "Eventos": imagem do
// plano no topo a desvanecer para azul-marinho, etiquetas coloridas (letra
// branca) no canto, quatro factos por baixo e o título com barra branca e
// botão redondo de abrir.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  Clock,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import {
  EVENT_BADGE_COLORS,
  EventBadge,
} from '@/components/events/EventBadges';
import { formatKz } from '@/lib/format';
import {
  PLAN_PERIOD_LABEL,
  PLAN_STATUS_CFG,
  PRIORITY_CFG,
  TYPE_CFG,
} from '../constants';
import { TONE_COLOR } from '../trainingTones';
import type { TrainingPlan } from '../types';
import { PLAN_TONE, PRIORITY_TONE } from './planTones';

/** Azul-marinho da marca. */
const NAVY = '#0F1F3D';

function Fact({
  icon: Icon,
  children,
  wide,
}: {
  icon: LucideIcon;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`flex min-w-0 items-start gap-3 text-[15px] font-medium leading-snug text-white ${wide ? 'col-span-2' : ''}`}
    >
      <Icon
        size={22}
        strokeWidth={1.5}
        className="h-[22px] w-[22px] shrink-0"
        aria-hidden
      />
      <span className="break-words">{children}</span>
    </div>
  );
}

interface PlanListCardProps {
  plan: TrainingPlan;
  onOpen: () => void;
  /** Menu de acções (canto superior direito). */
  actions?: ReactNode;
  /** Botões por baixo do título (submeter, aprovar, publicar…). */
  footer?: ReactNode;
}

export function PlanListCard(props: ComponentProps<typeof PlanListCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <PlanListCardBody {...props} />
    </Lift>
  );
}

function PlanListCardBody({
  plan: p,
  onOpen,
  actions,
  footer,
}: PlanListCardProps) {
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
      className="relative flex h-full cursor-pointer flex-col overflow-hidden rounded-[20px] text-white shadow-[0_4px_14px_rgba(21,47,89,0.25)] transition-all duration-200 ease-out hover:shadow-[0_10px_24px_rgba(21,47,89,0.4)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
      style={{ background: NAVY }}
    >
      <div className="relative h-[230px] shrink-0">
        {p.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={p.imageUrl}
            alt={`Imagem do plano ${p.name}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div
            aria-hidden
            className="absolute inset-0 flex items-center justify-center text-white/30"
          >
            <ClipboardList size={64} strokeWidth={1.25} />
          </div>
        )}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, ${NAVY}00 40%, ${NAVY}D9 80%, ${NAVY} 100%)`,
          }}
        />
        <div
          className="absolute right-4 top-4 flex flex-wrap items-center justify-end gap-2"
          onClick={(ev) => ev.stopPropagation()}
          onKeyDown={(ev) => ev.stopPropagation()}
        >
          <EventBadge color={TONE_COLOR[PRIORITY_TONE[p.priority]]}>
            {PRIORITY_CFG[p.priority].label}
          </EventBadge>
          <EventBadge color={TONE_COLOR[PLAN_TONE[p.status]]}>
            {PLAN_STATUS_CFG[p.status].label}
          </EventBadge>
          {p.modality && (
            <EventBadge color={EVENT_BADGE_COLORS.modality}>
              {TYPE_CFG[p.modality]?.label ?? p.modality}
            </EventBadge>
          )}
          {actions}
        </div>
      </div>

      <div className="grid grid-cols-2 items-start gap-x-6 gap-y-4 px-6 pt-1">
        <Fact icon={CalendarDays}>
          {p.year} · {PLAN_PERIOD_LABEL[p.period] ?? p.period}
        </Fact>
        <Fact icon={BookOpen}>Formações: {p._count?.trainings ?? 0}</Fact>
        <Fact icon={Users}>Participantes: {p.expectedParticipants ?? '—'}</Fact>
        <Fact icon={Clock}>Horas: {p.expectedHours ?? '—'}</Fact>
        <Fact icon={Wallet} wide>
          {p.plannedBudget != null ? formatKz(p.plannedBudget) : 'Orçamento —'}
        </Fact>
      </div>

      <div
        className={`mt-6 flex flex-1 items-center gap-4 px-6 ${footer ? 'pb-4' : 'pb-6'}`}
      >
        <span
          aria-hidden
          className="h-16 w-1 shrink-0 self-stretch rounded-full bg-white"
        />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-display text-[24px] font-semibold leading-tight">
            {p.name}
          </h3>
          <p className="mt-1 break-words text-[15px] text-on-brand-muted">
            {p.code ?? `Plano ${p.year}`}
            {p.description ? ` - ${p.description}` : ''}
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

      {footer && (
        <div
          className="flex flex-wrap items-center gap-2 px-6 pb-6"
          onClick={(ev) => ev.stopPropagation()}
        >
          {footer}
        </div>
      )}
    </div>
  );
}
