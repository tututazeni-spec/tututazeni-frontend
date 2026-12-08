// components/live-classes/ClassCard.tsx
// Cartão de aula ao vivo no separador "Aulas" — mesmo desenho do cartão de
// cursos (LiveListCard / CourseListCard), com todas as informações da aula.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import {
  Ban,
  BookOpen,
  CalendarClock,
  CalendarDays,
  Clapperboard,
  Clock,
  Copy,
  Hourglass,
  MonitorPlay,
  MoreVertical,
  Play,
  Radio,
  Trash2,
  UserPlus,
  Users,
  type LucideIcon,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import {
  LIVE_BTN_PRIMARY,
  LIVE_BTN_SECONDARY,
  LiveListCard,
} from './LiveListCard';
import { getStatus } from './utils';
import { MODALITY_CFG, STATUS_CFG, STATUS_DOT, TYPE_CFG } from './constants';
import { formatDateNumeric, formatTime as fmtTime } from '@/lib/format';
import type { LiveClass, LiveClassStatus } from './types';

export interface ClassCardProps {
  lc: LiveClass;
  canManage: boolean;
  onOpen: (id: number) => void;
  onViewRecording: (lc: LiveClass) => void;
  onDelete: (lc: LiveClass) => void;
  onStart: (lc: LiveClass) => void;
  /** Publica uma aula em rascunho (EM_PREPARACAO → AGENDADA). */
  onPublish?: (lc: LiveClass) => void;
  onPostpone: (lc: LiveClass) => void;
  onCancel: (lc: LiveClass) => void;
  onDuplicate: (lc: LiveClass) => void;
  onAddInstructor: (lc: LiveClass) => void;
}

/** "sábado, 31/10/2026" */
function weekdayDate(iso: string): string {
  const weekday = new Date(iso).toLocaleDateString('pt-PT', {
    weekday: 'long',
  });
  return `${weekday}, ${formatDateNumeric(iso)}`;
}

export function ClassCard(props: ComponentProps<typeof ClassCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <ClassCardBody {...props} />
    </Lift>
  );
}

function ClassCardBody({
  lc,
  canManage,
  onOpen,
  onViewRecording,
  onDelete,
  onStart,
  onPublish,
  onPostpone,
  onCancel,
  onDuplicate,
  onAddInstructor,
}: ClassCardProps) {
  const status = getStatus(lc.scheduledAt, lc.duration);
  const isLive = status === 'live';
  const typeLabel = TYPE_CFG[lc.type]?.label ?? lc.type;
  const isDraft = lc.status === 'EM_PREPARACAO';
  // Estado mostrado: cancelada/adiada e rascunho vêm da aula; o resto do tempo.
  const stateKey: LiveClassStatus =
    lc.status === 'CANCELADA' || lc.status === 'ADIADA'
      ? lc.status
      : isDraft
        ? 'EM_PREPARACAO'
        : isLive
          ? 'EM_CURSO'
          : status === 'past'
            ? 'CONCLUIDA'
            : 'AGENDADA';
  const statusLabel = isDraft
    ? 'Rascunho'
    : (STATUS_CFG[stateKey]?.label ?? 'Agendada');
  const stateColor = STATUS_DOT[stateKey];
  const stateIcon: LucideIcon = CalendarDays;

  return (
    <LiveListCard
      onSelect={() => onOpen(lc.id)}
      stateLabel={isLive ? 'Ao vivo' : statusLabel}
      stateColor={stateColor}
      stateExtra={
        lc.recordingUrl ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold">
            <Clapperboard size={11} strokeWidth={1.75} /> Gravação
          </span>
        ) : null
      }
      title={lc.topic}
      subtitle={lc.course?.title}
      thumbnailUrl={lc.thumbnailUrl}
      imageAlt={`Imagem da aula ${lc.topic}`}
      person={lc.instructor?.name ?? 'Sem formador'}
      chips={[typeLabel]}
      headline={{ icon: stateIcon, text: weekdayDate(lc.scheduledAt) }}
      stats={[
        { icon: Clock, label: 'Hora', value: fmtTime(lc.scheduledAt) },
        { icon: Hourglass, label: 'Duração', value: `${lc.duration} min` },
        {
          icon: Users,
          label: 'Presenças',
          value: String(lc._count?.attendances ?? 0),
        },
      ]}
      lines={[
        { icon: BookOpen, text: lc.course?.title ?? '—' },
        {
          icon: MonitorPlay,
          text: MODALITY_CFG[lc.modality]?.label ?? lc.modality,
        },
      ]}
      menu={
        canManage ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Mais ações"
                className="rounded-full p-2 text-white hover:bg-white/15"
              >
                <MoreVertical size={18} strokeWidth={2} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {!isDraft && (
                <DropdownMenuItem onSelect={() => onStart(lc)}>
                  <Play size={13} strokeWidth={1.75} className="mr-2 inline" />
                  Iniciar aula
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => onAddInstructor(lc)}>
                <UserPlus
                  size={13}
                  strokeWidth={1.75}
                  className="mr-2 inline"
                />
                Adicionar formador
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onPostpone(lc)}>
                <CalendarClock
                  size={13}
                  strokeWidth={1.75}
                  className="mr-2 inline"
                />
                Adiar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onDuplicate(lc)}>
                <Copy size={13} strokeWidth={1.75} className="mr-2 inline" />
                Duplicar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onCancel(lc)}>
                <Ban size={13} strokeWidth={1.75} className="mr-2 inline" />
                Cancelar
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onDelete(lc)}>
                <Trash2 size={13} strokeWidth={1.75} className="mr-2 inline" />
                Eliminar
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : undefined
      }
      footer={
        <>
          {isDraft && canManage && onPublish ? (
            <button
              type="button"
              onClick={() => onPublish(lc)}
              className={LIVE_BTN_PRIMARY}
            >
              Publicar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpen(lc.id)}
              className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold text-white shadow-[0_4px_12px_rgba(249,115,22,0.45)] hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={{
                background: 'linear-gradient(90deg, #F97316 0%, #EA580C 100%)',
              }}
            >
              <Radio size={16} strokeWidth={2} />
              {isLive ? 'Entrar agora' : 'Abrir sala'}
            </button>
          )}
          {lc.recordingUrl && (
            <button
              type="button"
              onClick={() => onViewRecording(lc)}
              className={LIVE_BTN_SECONDARY}
            >
              <Clapperboard size={15} strokeWidth={1.75} /> Ver
            </button>
          )}
        </>
      }
    />
  );
}
