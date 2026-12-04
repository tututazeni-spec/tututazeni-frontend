// components/trainings/TrainingHeaderBar.tsx
// Cabeçalho da formação (ao abrir "Gerir") no desenho de public/images/
// formadores.jpeg: faixa azul em gradiente, quadrado branco com ícone à
// esquerda, título, etiquetas com ponto (cor própria, letra branca), linha de
// indicadores separados por traços e a imagem da formação a desvanecer à direita.

'use client';

import {
  CalendarDays,
  Clock,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { EVENT_BADGE_COLORS } from '@/components/events/EventBadges';
import { LEVEL_CFG, STATUS_CFG, TYPE_CFG } from './constants';
import { LEVEL_TONE, STATUS_TONE, TONE_COLOR } from './trainingTones';
import { fmtDate, fmtHours } from './utils';
import type { Training } from './types';

function Pill({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-body text-sm font-semibold text-white ring-1 ring-white/40"
      style={{ background: color }}
    >
      <span aria-hidden className="h-2 w-2 rounded-full bg-white" />
      {children}
    </span>
  );
}

function Meta({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-2 px-3 text-[15px] font-medium text-white first:pl-0">
      <Icon size={18} strokeWidth={1.75} className="shrink-0" aria-hidden />
      <span className="break-words">{children}</span>
    </span>
  );
}

export function TrainingHeaderBar({ training: t }: { training: Training }) {
  const instructor =
    t.instructor?.fullName ?? t.externalInstructor?.name ?? null;
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
      {t.thumbnailUrl && (
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 w-[40%]"
          style={{
            backgroundImage: `url(${t.thumbnailUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            opacity: 0.45,
            maskImage: 'linear-gradient(90deg, transparent, #000 60%)',
            WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 60%)',
          }}
        />
      )}
      <div className="relative flex items-center gap-5 px-5 py-5">
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="break-words font-display text-2xl font-bold leading-tight">
              {t.title}
            </h1>
            <Pill color={TONE_COLOR[STATUS_TONE[t.status]]}>
              {STATUS_CFG[t.status].label}
            </Pill>
            <Pill color={TONE_COLOR[LEVEL_TONE[t.level]]}>
              {LEVEL_CFG[t.level].label}
            </Pill>
            <Pill color={EVENT_BADGE_COLORS.type}>
              {TYPE_CFG[t.type]?.label ?? t.type}
            </Pill>
            {t.code && <Pill color="#64748B">{t.code}</Pill>}
            {t.requiresApproval && (
              <Pill color="#F28C28">Inscrições requerem aprovação</Pill>
            )}
          </div>
          {(t.shortDescription ?? t.thematicArea) && (
            <p className="break-words text-sm text-white/80">
              {t.shortDescription ?? t.thematicArea}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-y-2 divide-x divide-white/30">
            <Meta icon={Clock}>{fmtHours(t.workloadHours)}</Meta>
            <Meta icon={CalendarDays}>
              {t.startDate ? fmtDate(t.startDate) : '—'}
              {t.endDate ? ` até ${fmtDate(t.endDate)}` : ''}
            </Meta>
            <Meta icon={Users}>{t._count.participants} inscritos</Meta>
            <Meta icon={UserCheck}>
              {instructor ? `Formador: ${instructor}` : 'Sem formador'}
            </Meta>
          </div>
        </div>
      </div>
    </div>
  );
}
