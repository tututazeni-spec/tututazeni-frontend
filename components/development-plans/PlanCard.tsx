// components/development-plans/PlanCard.tsx
// Cartão de plano de desenvolvimento (lista "Os meus PDIs") — mesmo desenho
// do cartão de posição crítica da Sucessão (public/images/sucess.jpeg):
// painel azul-marinho com diagonal luminosa, foto PDIS.jpeg à direita,
// estado com ponto, resumo, progresso e faixa branca de alerta.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import {
  CalendarDays,
  ClipboardList,
  Target,
  Trash2,
  TriangleAlert,
  User,
} from 'lucide-react';
import {
  PALETTE,
  headerBackground,
} from '@/components/onboarding/TemplateCard';
import { formatDate as fmtDate } from '@/lib/format';
import { STATUS_CFG, PRIORITY_CFG } from './constants';
import { isOverdue } from './utils';
import type { Plan } from './types';
import { Button } from '@/components/ui/Button';

// Cor própria do PDI (mesma do cartão e do detalhe), escolhida pelo
// utilizador e pelo id — estável entre renders.
export function planPalette(plan: PlanCardData) {
  return PALETTE[Math.abs((plan.user?.id ?? 0) * 3 + plan.id) % PALETTE.length];
}

// Fundo em fachada de vidro — usado no cartão lateral do detalhe.
export function planHeaderBackground(plan: PlanCardData) {
  return headerBackground(planPalette(plan));
}

/** Dados mínimos do cartão — a lista pessoal e a vista da equipa partilham-no. */
export type PlanCardData = Pick<Plan, 'id' | 'name' | 'status'> &
  Partial<
    Pick<
      Plan,
      | 'goal'
      | 'priority'
      | 'period'
      | 'endDate'
      | 'overallProgress'
      | 'actionProgress'
      | 'overdueActions'
      | 'imageUrl'
      | '_count'
    >
  > & { user?: Pick<Plan['user'], 'id' | 'fullName'> };

interface PlanCardProps {
  plan: PlanCardData;
  onClick: () => void;
  onDelete?: () => void;
}

// Cor do ponto do estado.
const STATUS_DOT: Record<string, string> = {
  ACTIVE: '#34D399',
  DRAFT: '#9CA3AF',
  COMPLETED: '#60A5FA',
  CANCELLED: '#F04438',
  PENDING_APPROVAL: '#FBBF24',
};

export function PlanCard(props: ComponentProps<typeof PlanCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <PlanCardBody {...props} />
    </Lift>
  );
}

function PlanCardBody({ plan, onClick, onDelete }: PlanCardProps) {
  const pct = Math.max(
    0,
    Math.min(100, plan.actionProgress ?? plan.overallProgress ?? 0),
  );
  const overdue = plan.overdueActions ?? 0;
  const statusLabel = STATUS_CFG[plan.status]?.label ?? plan.status;
  const priorityLabel = plan.priority
    ? (PRIORITY_CFG[plan.priority]?.label ?? plan.priority)
    : null;
  const endOverdue = !!plan.endDate && isOverdue(plan.endDate, plan.status);
  const alert =
    overdue > 0
      ? `${overdue} acção(ões) atrasada(s)`
      : endOverdue
        ? 'Prazo do PDI ultrapassado'
        : null;

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className="relative h-full cursor-pointer overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50"
    >
      {/* Fundo: foto à direita, separada do painel por uma diagonal luminosa */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 w-[36%] bg-cover"
        style={{
          backgroundImage: 'url(/images/PDIS.jpeg)',
          backgroundPosition: '30% center',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#3B82F6]"
        style={{ clipPath: 'polygon(0 0, 82% 0, 70% 100%, 0 100%)' }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433]"
        style={{ clipPath: 'polygon(0 0, 81.4% 0, 69.4% 100%, 0 100%)' }}
      />

      {onDelete && (
        <span
          className="absolute bottom-3 right-3 z-10"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            intent="onDarkGhost"
            size="icon"
            aria-label="Apagar PDI"
            title="Apagar PDI"
            onClick={onDelete}
          >
            <Trash2 size={15} strokeWidth={1.75} />
          </Button>
        </span>
      )}

      <div className="relative flex h-full w-[70%] flex-col py-5 pl-5">
        <span className="flex items-center gap-1.5 font-body text-xs font-bold uppercase tracking-wide text-white/85">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: STATUS_DOT[plan.status] ?? '#9CA3AF' }}
          />
          {statusLabel}
        </span>
        <div className="mt-1.5 min-h-[3.1rem] break-normal pr-3 font-body text-xl font-extrabold leading-tight [hyphens:none] [overflow-wrap:normal] [word-break:normal] [text-wrap:pretty]">
          {plan.name}
        </div>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] break-normal pr-3 font-body text-sm text-white/75 [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]">
          {plan.goal}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-body text-sm text-white/90">
          <span className="inline-flex min-w-0 items-center gap-2">
            <User size={15} strokeWidth={1.75} className="shrink-0" />
            <span className="break-words">{plan.user?.fullName ?? 'PDI'}</span>
          </span>
          {priorityLabel && (
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold">
              Prioridade {priorityLabel.toLowerCase()}
            </span>
          )}
        </div>

        <div className="mt-3 h-px bg-[#2F7BF5]/80" />

        <div className="mt-3 pr-3 font-body">
          <div className="flex items-baseline justify-between text-xs text-white/70">
            <span>Progresso</span>
            <span className="text-base font-extrabold text-white">{pct}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
            <BarFill
              className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]"
              percent={pct}
            />
          </div>
        </div>

        <dl className="mt-3 flex flex-nowrap gap-2 pr-3 font-body">
          <Stat
            icon={ClipboardList}
            label="Acções"
            value={String(plan._count?.actions ?? 0)}
          />
          <Stat
            icon={Target}
            label="Metas"
            value={String(plan._count?.goals ?? 0)}
          />
          <Stat
            icon={CalendarDays}
            label="Termina em"
            value={plan.endDate ? fmtDate(plan.endDate) : '—'}
          />
        </dl>

        <p className="mt-2 flex min-h-4 items-center gap-1.5 font-body text-xs text-white/60">
          {plan.period && (
            <>
              <CalendarDays size={12} strokeWidth={1.75} className="shrink-0" />
              Período: {plan.period}
            </>
          )}
        </p>

        <div className="mt-auto flex min-h-[3rem] items-center gap-2 pt-4">
          {alert ? (
            <div
              className="-ml-5 flex min-w-0 flex-1 items-center gap-3 bg-white py-3 pl-5 pr-6 font-body text-base font-bold text-[#A11A1A]"
              style={{
                clipPath:
                  'polygon(0 0, 100% 0, calc(100% - 14px) 100%, 0 100%)',
              }}
            >
              <TriangleAlert
                size={24}
                strokeWidth={2}
                className="shrink-0 text-[#D32027]"
              />
              <span className="break-words">{alert}</span>
            </div>
          ) : (
            <span className="flex-1" />
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Target;
  label: string;
  value: string;
}) {
  return (
    <div className="shrink-0 whitespace-nowrap rounded-[12px] bg-white/[0.07] px-3 py-2">
      <dt className="flex items-center gap-1.5 whitespace-nowrap text-[11px] text-white/60">
        <Icon size={12} strokeWidth={1.75} className="shrink-0" />
        {label}
      </dt>
      <dd className="mt-0.5 whitespace-nowrap text-sm font-bold">{value}</dd>
    </div>
  );
}
