// components/courses/CourseListCard.tsx
// Cartão de curso (separadores "Cursos", "Meus cursos" e "Gestão") — desenho
// escuro de "card para cursos criados" (public/images): fundo em gradiente na
// cor da paleta de cada curso, título em maiúsculas, imagem recortada no canto
// superior direito, métricas empilhadas, linhas com seta e painel de progresso.
// A imagem vem sempre de `thumbnailUrl`, definida na criação do curso — o
// cartão só a mostra, nunca oferece upload.

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import { Fragment, type ReactNode } from 'react';
import {
  BookOpen,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock,
  MonitorPlay,
  Tag,
  TriangleAlert,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { CourseThumbnail } from './CourseThumbnail';
import {
  COURSE_LEVEL_MAP,
  COURSE_MODALITY_LABELS,
  COURSE_STATUS_MAP,
  COURSE_TYPE_LABELS,
  ENROLLMENT_STATUS_MAP,
  fmtDuration,
} from './shared';
import type {
  CourseLevel,
  CourseModality,
  CourseStatus,
  CourseType,
  EnrollmentStatus,
} from './types';
import { formatDateNumeric } from '@/lib/format';

/** Campos do curso que o cartão usa — comum a `Course` e `MyEnrollment.course`. */
export interface CourseCardData {
  title: string;
  shortDescription?: string | null;
  thumbnailUrl: string | null;
  thumbnailOriginalUrl?: string | null;
  category: string | null;
  workloadHours: number | null;
  level?: CourseLevel;
  modality?: CourseModality | null;
  department?: { id: number; name: string } | null;
  _count?: { enrollments: number };
  // Vista de gestão (separador "Cursos" do admin) — só aparecem se vierem.
  status?: CourseStatus;
  type?: CourseType | null;
  publishedAt?: string | null;
  primaryInstructor?: { fullName: string; avatarUrl: string | null } | null;
}

interface CourseListCardProps {
  /** Identificador do curso — escolhe a cor do cartão. */
  courseId: number;
  course: CourseCardData;
  onSelect: () => void;
  /** Estado da minha inscrição (como `myStatus` no cartão de evento). */
  myStatus?: EnrollmentStatus;
  /** Progresso da minha inscrição, 0–100. Sem valor, a barra não aparece. */
  progress?: number;
  mandatory?: boolean;
  /** Texto do prazo da minha inscrição (já formatado). */
  deadlineLabel?: string;
  overdue?: boolean;
  /** Menu de ações (vista de gestão) — fica sobre a imagem, no canto superior. */
  actions?: ReactNode;
  /** Legenda da barra de progresso (ex.: "Progresso médio"). */
  progressLabel?: string;
}

/** Cada palavra com mais de 3 letras fica na sua linha; as curtas juntam-se à vizinha. */
export function titleLines(title: string): string[] {
  const lines: string[] = [];
  let short: string[] = [];
  for (const word of title.split(/\s+/).filter(Boolean)) {
    if (word.length > 3) {
      lines.push([...short, word].join(' '));
      short = [];
    } else {
      short.push(word);
    }
  }
  if (short.length) {
    if (lines.length) lines[lines.length - 1] += ' ' + short.join(' ');
    else lines.push(short.join(' '));
  }
  return lines;
}

export function Metric({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 text-[15px] font-medium text-white">
      <Icon size={22} strokeWidth={1.5} className="shrink-0 text-white" />
      <span>{children}</span>
    </div>
  );
}

export interface InfoRowProps {
  icon?: LucideIcon;
  /** Substitui o ícone (ex.: avatar do instrutor). */
  leading?: ReactNode;
  children: ReactNode;
}

export function InfoRow({ icon: Icon, leading, children }: InfoRowProps) {
  return (
    <div className="flex items-center gap-3 py-2.5 text-[15px] text-white">
      {leading ??
        (Icon && (
          <Icon size={24} strokeWidth={1.5} className="shrink-0 text-white" />
        ))}
      <span className="min-w-0 flex-1 break-words">{children}</span>
      <ChevronRight
        size={18}
        strokeWidth={1.75}
        className="shrink-0 text-white"
      />
    </div>
  );
}

// Cor do ponto do estado (mesmas cores do cartão do PDI).
const STATUS_DOT: Record<string, string> = {
  PUBLISHED: '#34D399',
  IN_PROGRESS: '#34D399',
  NOT_STARTED: '#9CA3AF',
  DRAFT: '#9CA3AF',
  ARCHIVED: '#9CA3AF',
  COMPLETED: '#60A5FA',
  CANCELLED: '#F04438',
  EXPIRED: '#F04438',
  PAUSED: '#FBBF24',
  PENDING_APPROVAL: '#FBBF24',
};

export function CourseListCard(
  props: ComponentProps<typeof CourseListCardBody>,
) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <CourseListCardBody {...props} />
    </Lift>
  );
}

function CourseListCardBody({
  course: c,
  onSelect,
  myStatus,
  progress,
  mandatory,
  deadlineLabel,
  overdue,
  actions,
  progressLabel,
}: CourseListCardProps) {
  const modality = c.modality ? COURSE_MODALITY_LABELS[c.modality] : null;
  const managing = c.status !== undefined;
  const categoryLine = [c.category, c.level && COURSE_LEVEL_MAP[c.level]?.label]
    .filter(Boolean)
    .join(' · ');
  const pct = Math.max(0, Math.min(100, progress ?? 0));
  const stateKey = myStatus ?? c.status;
  const stateLabel = myStatus
    ? ENROLLMENT_STATUS_MAP[myStatus]?.label
    : c.status
      ? COURSE_STATUS_MAP[c.status]?.label
      : c.department?.name || c.category || 'Curso';
  const levelLabel = c.level ? COURSE_LEVEL_MAP[c.level]?.label : null;
  const alert = overdue && deadlineLabel ? deadlineLabel : null;
  const title = (
    <h3 className="break-normal pr-3 font-body text-xl font-extrabold leading-tight [hyphens:none] [overflow-wrap:normal] [word-break:normal] [text-wrap:pretty]">
      {c.title}
    </h3>
  );

  return (
    <div
      // Com menu de ações o cartão não é um "botão" (botões aninhados): o
      // clique continua a abrir o curso e o título passa a ser o botão.
      role={actions ? undefined : 'button'}
      tabIndex={actions ? undefined : 0}
      onClick={onSelect}
      onKeyDown={(ev) => {
        if (ev.target !== ev.currentTarget) return;
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onSelect();
        }
      }}
      className="relative h-full cursor-pointer overflow-hidden rounded-[22px] bg-[#071433] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50"
    >
      {/* Fundo: imagem do curso à direita, separada do painel por uma diagonal luminosa */}
      <div className="absolute inset-y-0 right-0 w-[calc(36%+2cm)] overflow-hidden bg-white/10">
        <CourseThumbnail
          src={c.thumbnailOriginalUrl || c.thumbnailUrl}
          alt={`Imagem do curso ${c.title}`}
          className="object-cover object-center"
          fallbackClassName="text-white"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#3B82F6]"
        style={{
          clipPath:
            'polygon(0 0, calc(82% - 2cm) 0, calc(70% - 2cm) 100%, 0 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-[#0A1B3F] via-[#0B2352] to-[#071433]"
        style={{
          clipPath:
            'polygon(0 0, calc(81.4% - 2cm) 0, calc(69.4% - 2cm) 100%, 0 100%)',
        }}
      />

      {actions && (
        <div
          className="absolute right-3 top-3 z-20 rounded-full bg-brand/70"
          onClick={(ev) => ev.stopPropagation()}
          onKeyDown={(ev) => ev.stopPropagation()}
        >
          {actions}
        </div>
      )}

      <div className="relative flex h-full w-[calc(70%-2cm)] flex-col py-5 pl-5">
        <span className="flex items-center gap-1.5 font-body text-xs font-bold uppercase tracking-wide text-white">
          {stateKey && (
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: STATUS_DOT[stateKey] ?? '#9CA3AF' }}
            />
          )}
          <span className="line-clamp-1">{stateLabel}</span>
        </span>
        <div className="mt-1.5 min-h-[3.1rem]">
          {actions ? (
            <button type="button" className="block max-w-full text-left">
              {title}
            </button>
          ) : (
            title
          )}
        </div>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] break-normal pr-3 font-body text-sm text-white [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]">
          {c.shortDescription}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-body text-sm text-white">
          <span className="inline-flex min-w-0 items-center gap-2">
            <User size={15} strokeWidth={1.75} className="shrink-0" />
            <span className="break-words">
              {c.primaryInstructor !== undefined
                ? (c.primaryInstructor?.fullName ?? 'Sem instrutor')
                : (c.department?.name ?? 'Curso')}
            </span>
          </span>
          {mandatory && (
            <span className="rounded-full bg-[#DC2626] px-2.5 py-0.5 text-xs font-semibold">
              Obrigatório
            </span>
          )}
          {levelLabel && (
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold">
              Nível {levelLabel.toLowerCase()}
            </span>
          )}
        </div>

        <div className="mt-3 h-px bg-[#2F7BF5]/80" />

        <div className="mt-3 min-h-[2.6rem] pr-3 font-body">
          {progress !== undefined && (
            <>
              <div className="flex items-baseline justify-between text-xs text-white">
                <span>{progressLabel ?? 'Progresso'}</span>
                <span className="text-base font-extrabold text-white">
                  {pct}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15"
              >
                <BarFill
                  className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]"
                  percent={pct}
                />
              </div>
            </>
          )}
        </div>

        <dl className="mt-3 flex flex-nowrap gap-2 pr-3 font-body">
          <Stat
            icon={Clock}
            label="Duração"
            value={fmtDuration(c.workloadHours)}
          />
          {c._count && (
            <Stat
              icon={Users}
              label={managing ? 'Formandos' : 'Inscritos'}
              value={String(c._count.enrollments)}
            />
          )}
          {c.publishedAt !== undefined && (
            <Stat
              icon={CalendarDays}
              label="Publicado"
              value={c.publishedAt ? formatDateNumeric(c.publishedAt) : '—'}
            />
          )}
        </dl>

        <p className="mt-2 flex min-h-4 items-center gap-1.5 font-body text-xs text-white">
          {categoryLine && (
            <>
              <Tag size={12} strokeWidth={1.75} className="shrink-0" />
              <span className="line-clamp-1">{categoryLine}</span>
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
            <ul className="grid min-w-0 flex-1 grid-cols-2 gap-x-3 gap-y-1.5 pr-3 font-body text-sm text-white">
              <Line icon={BookOpen}>
                {c.type ? COURSE_TYPE_LABELS[c.type] : '—'}
              </Line>
              <Line icon={MonitorPlay}>{modality || '—'}</Line>
              {c.primaryInstructor !== undefined && (
                <Line icon={Building2}>{c.department?.name || '—'}</Line>
              )}
              {deadlineLabel && (
                <Line icon={CalendarDays}>{deadlineLabel}</Line>
              )}
            </ul>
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
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="shrink-0 whitespace-nowrap rounded-[12px] bg-white/[0.07] px-3 py-2">
      <dt className="flex items-center gap-1.5 whitespace-nowrap text-[11px] text-white">
        <Icon size={12} strokeWidth={1.75} className="shrink-0" />
        {label}
      </dt>
      <dd className="mt-0.5 whitespace-nowrap text-sm font-bold">{value}</dd>
    </div>
  );
}

function Line({
  icon: Icon,
  children,
}: {
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-2">
      <Icon size={15} strokeWidth={1.75} className="shrink-0 text-white" />
      <span className="line-clamp-1 min-w-0 break-words">{children}</span>
    </li>
  );
}
