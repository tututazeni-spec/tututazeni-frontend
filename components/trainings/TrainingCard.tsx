// components/trainings/TrainingCard.tsx
// Cartão de treinamento (Catálogo, Gestão e "As minhas formações") no desenho
// do cartão "Os meus PDIs": painel azul-marinho com diagonal luminosa, imagem
// da formação à direita, estado com ponto, resumo, indicadores e botões.
// As etiquetas (EventBadge) mantêm a sua cor própria, com letra branca.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import {
  CalendarDays,
  Clock,
  GraduationCap,
  Star,
  Trophy,
  Users,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import {
  EVENT_BADGE_COLORS,
  EventBadge,
} from '@/components/events/EventBadges';
import { Avatar } from '@/components/ui/Avatar';
import { LEVEL_CFG, STATUS_CFG, TYPE_CFG } from './constants';
import { LEVEL_TONE, TONE_COLOR } from './trainingTones';
import { fmtDate, fmtHours } from './utils';
import type { TrainingCardData } from './types';

interface TrainingCardProps {
  training: TrainingCardData;
  onClick: () => void;
  /** Gestão: mostra o estado da formação e permite acções/rodapé. */
  showStatus?: boolean;
  /** Botões redondos no canto superior direito (editar, arquivar, eliminar…). */
  actions?: ReactNode;
  /** Botões principais por baixo dos indicadores (gerir, publicar, concluir…). */
  footer?: ReactNode;
  /** "As minhas formações": estado, data da sessão e nota do próprio utilizador. */
  mine?: {
    badge: ReactNode;
    sessionDate?: string | null;
    finalScore?: number | null;
  };
}

// Cor do ponto do estado (mesmas do cartão do PDI).
const STATUS_DOT: Record<string, string> = {
  PUBLISHED: '#34D399',
  DRAFT: '#9CA3AF',
  COMPLETED: '#60A5FA',
  CANCELLED: '#F04438',
  ARCHIVED: '#9CA3AF',
};

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock;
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

export function TrainingCard(props: ComponentProps<typeof TrainingCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <TrainingCardBody {...props} />
    </Lift>
  );
}

function TrainingCardBody({
  training,
  onClick,
  showStatus = false,
  actions,
  footer,
  mine,
}: TrainingCardProps) {
  const typeCfg = TYPE_CFG[training.type];
  const [imageFailed, setImageFailed] = useState(false);
  const status = training.status;
  const statusLabel = status ? STATUS_CFG[status].label : null;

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
      className="relative h-full min-h-[300px] cursor-pointer overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50"
    >
      {/* Fundo: imagem à direita, separada do painel por uma diagonal luminosa */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 right-0 flex w-[36%] items-center justify-center bg-[#0B2352] text-white/40"
      >
        {training.thumbnailUrl && !imageFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={training.thumbnailUrl}
            alt=""
            className="h-full w-full object-cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <GraduationCap size={64} strokeWidth={1.25} />
        )}
      </div>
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

      {actions && (
        <div
          className="absolute right-3 top-3 z-20 flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {actions}
        </div>
      )}

      <div className="relative flex h-full w-[70%] flex-col py-5 pl-5">
        <span className="flex items-center gap-1.5 font-body text-xs font-bold uppercase tracking-wide text-white/85">
          {showStatus && status ? (
            <>
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: STATUS_DOT[status] ?? '#9CA3AF' }}
              />
              {statusLabel}
            </>
          ) : (
            <span className="line-clamp-1">
              {training.category ?? typeCfg?.label ?? 'Formação'}
            </span>
          )}
        </span>
        <div className="mt-1.5 min-h-[3.1rem] break-normal pr-3 font-body text-xl font-extrabold leading-tight [hyphens:none] [overflow-wrap:normal] [word-break:normal] [text-wrap:pretty]">
          {training.title}
        </div>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] break-normal pr-3 font-body text-sm text-white/75 [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]">
          {training.shortDescription}
        </p>

        {/* Etiquetas: cor própria e letra branca */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 pr-3">
          {mine?.badge}
          {training.level && (
            <EventBadge color={TONE_COLOR[LEVEL_TONE[training.level]]}>
              {LEVEL_CFG[training.level].label}
            </EventBadge>
          )}
          {typeCfg && (
            <EventBadge color={EVENT_BADGE_COLORS.type}>
              {typeCfg.label}
            </EventBadge>
          )}
          {training.mandatory && (
            <EventBadge color={EVENT_BADGE_COLORS.mandatory}>
              Obrigatório
            </EventBadge>
          )}
          {training.issueCertificate && (
            <EventBadge color={EVENT_BADGE_COLORS.certificate}>
              Certificado
            </EventBadge>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2 pr-3 font-body text-sm text-white/90">
          {training.instructor ? (
            <Avatar
              name={training.instructor.fullName}
              url={training.instructor.avatarUrl ?? undefined}
              size="sm"
            />
          ) : (
            <Users size={15} strokeWidth={1.75} className="shrink-0" />
          )}
          <span className="line-clamp-1 break-words">
            {training.instructor
              ? `Formador: ${training.instructor.fullName}`
              : 'Sem formador'}
          </span>
        </div>

        <div className="mt-3 h-px bg-[#2F7BF5]/80" />

        <dl className="mt-3 flex flex-wrap gap-2 pr-3 font-body">
          <Stat
            icon={Clock}
            label="Carga"
            value={fmtHours(training.workloadHours)}
          />
          {mine?.sessionDate && (
            <Stat
              icon={CalendarDays}
              label="Sessão"
              value={fmtDate(mine.sessionDate)}
            />
          )}
          {mine?.finalScore != null && (
            <Stat icon={Trophy} label="Nota" value={`${mine.finalScore}%`} />
          )}
          {training._count && (
            <Stat
              icon={Users}
              label="Inscritos"
              value={String(training._count.participants)}
            />
          )}
          {training._count && (
            <Stat
              icon={Star}
              label="Avaliação"
              value={
                training.avgRating != null
                  ? `${training.avgRating.toFixed(1)} / 5`
                  : '—'
              }
            />
          )}
        </dl>

        <div
          className="mt-auto flex min-h-[3rem] flex-wrap items-center gap-2 pr-3 pt-4"
          onClick={(e) => e.stopPropagation()}
        >
          {footer}
        </div>
      </div>
    </div>
  );
}
