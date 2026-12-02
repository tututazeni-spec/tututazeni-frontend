// components/courses/CourseListCard.tsx
// Cartão de curso (separadores "Cursos", "Meus cursos" e "Gestão") — desenho
// escuro de "card para cursos criados" (public/images): fundo em gradiente na
// cor da paleta de cada curso, título em maiúsculas, imagem recortada no canto
// superior direito, métricas empilhadas, linhas com seta e painel de progresso.
// A imagem vem sempre de `thumbnailUrl`, definida na criação do curso — o
// cartão só a mostra, nunca oferece upload.

'use client';

import { Fragment, type ReactNode } from 'react';
import {
  BookOpen,
  Building2,
  CalendarDays,
  ChevronRight,
  Clock,
  GraduationCap,
  MonitorPlay,
  Tag,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { PALETTE } from '@/components/onboarding/TemplateCard';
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
import type { StatusBadgeMap } from '@/lib/statusBadge';

// No cartão cada estado tem a sua própria cor, totalmente preenchida e com
// letras brancas (os mapas de `./shared` ficam para as restantes vistas).
const W = 'text-white';
const SOLID_STATUS_MAP: StatusBadgeMap<CourseStatus> = {
  DRAFT: { label: 'Rascunho', cls: `bg-[#64748B] ${W}` },
  PUBLISHED: { label: 'Publicado', cls: `bg-[#16A34A] ${W}` },
  PAUSED: { label: 'Em pausa', cls: `bg-[#D97706] ${W}` },
  ARCHIVED: { label: 'Arquivado', cls: `bg-[#374151] ${W}` },
};
const SOLID_LEVEL_MAP: StatusBadgeMap<CourseLevel> = {
  BEGINNER: { label: 'Iniciante', cls: `bg-[#0891B2] ${W}` },
  INTERMEDIATE: { label: 'Intermédio', cls: `bg-[#7C3AED] ${W}` },
  ADVANCED: { label: 'Avançado', cls: `bg-[#DC2626] ${W}` },
};
const SOLID_ENROLLMENT_MAP: StatusBadgeMap<EnrollmentStatus> = {
  PENDING_APPROVAL: {
    label: 'Pendente de aprovação',
    cls: `bg-[#D97706] ${W}`,
  },
  NOT_STARTED: { label: 'Não iniciado', cls: `bg-[#64748B] ${W}` },
  IN_PROGRESS: { label: 'Em progresso', cls: `bg-[#2563EB] ${W}` },
  COMPLETED: { label: 'Concluído', cls: `bg-[#16A34A] ${W}` },
  CANCELLED: { label: 'Cancelado', cls: `bg-[#374151] ${W}` },
  EXPIRED: { label: 'Expirado', cls: `bg-[#DC2626] ${W}` },
};

/** Campos do curso que o cartão usa — comum a `Course` e `MyEnrollment.course`. */
export interface CourseCardData {
  title: string;
  shortDescription?: string | null;
  thumbnailUrl: string | null;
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
      <Icon size={22} strokeWidth={1.5} className="shrink-0 text-[#9DB8E0]" />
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
          <Icon
            size={24}
            strokeWidth={1.5}
            className="shrink-0 text-on-brand-muted"
          />
        ))}
      <span className="min-w-0 flex-1 break-words">{children}</span>
      <ChevronRight
        size={18}
        strokeWidth={1.75}
        className="shrink-0 text-on-brand-muted"
      />
    </div>
  );
}

export function CourseListCard({
  courseId,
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
  // Cor da barra de progresso própria de cada curso, escolhida pelo id.
  const palette = PALETTE[Math.abs(courseId) % PALETTE.length];
  const modality = c.modality ? COURSE_MODALITY_LABELS[c.modality] : null;
  const managing = c.status !== undefined;
  const categoryLine = [c.category, c.level && COURSE_LEVEL_MAP[c.level]?.label]
    .filter(Boolean)
    .join(' · ');
  const title = (
    <h3 className="break-normal pr-3 font-body text-xl font-extrabold leading-tight [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]">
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
      style={{ backgroundColor: palette[2] }}
      className="relative h-[440px] cursor-pointer overflow-hidden rounded-[22px] text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)] transition-all duration-200 ease-out hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50 motion-reduce:hover:scale-100"
    >
      {/* Fundo: imagem do curso à direita, separada do painel por uma diagonal luminosa */}
      <div className="absolute inset-y-0 right-0 w-[36%] overflow-hidden bg-white/10">
        <CourseThumbnail
          src={c.thumbnailUrl}
          alt={`Imagem do curso ${c.title}`}
          className="object-cover"
          fallbackClassName="text-white/60"
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          backgroundColor: palette[0],
          clipPath: 'polygon(0 0, 82% 0, 70% 100%, 0 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${palette[1]} 0%, ${palette[2]} 100%)`,
          clipPath: 'polygon(0 0, 81.4% 0, 69.4% 100%, 0 100%)',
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

      <div className="relative flex h-full w-[70%] flex-col py-5 pl-5">
        <span className="flex items-center gap-1.5 font-body text-xs font-bold uppercase tracking-wide text-white/85">
          <GraduationCap size={14} strokeWidth={1.75} className="shrink-0" />
          <span className="line-clamp-1">
            {c.department?.name || c.category || 'Curso'}
          </span>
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
        {c.shortDescription && (
          <p className="mt-2 line-clamp-2 break-normal pr-3 font-body text-sm text-white/75 [hyphens:none] [overflow-wrap:normal] [text-wrap:pretty]">
            {c.shortDescription}
          </p>
        )}

        <div className="mt-3 flex min-h-[28px] flex-wrap items-center gap-2 pr-3">
          {c.status && (
            <StatusBadge
              variant="pill"
              value={c.status}
              map={SOLID_STATUS_MAP}
            />
          )}
          {mandatory && (
            <Badge
              intent="danger"
              dot={false}
              className="bg-[#DC2626] text-white"
            >
              Obrigatório
            </Badge>
          )}
          {c.level && (
            <StatusBadge variant="pill" value={c.level} map={SOLID_LEVEL_MAP} />
          )}
        </div>

        {c.primaryInstructor !== undefined && (
          <div className="mt-3 flex items-center gap-2 font-body text-sm text-white/90">
            <Avatar
              name={c.primaryInstructor?.fullName ?? '?'}
              url={c.primaryInstructor?.avatarUrl ?? undefined}
              size="sm"
            />
            <span className="line-clamp-1">
              {c.primaryInstructor?.fullName ?? 'Sem instrutor'}
            </span>
          </div>
        )}

        <div className="mt-3 h-px" style={{ backgroundColor: palette[0] }} />

        {(progress !== undefined || myStatus || deadlineLabel) && (
          <div className="mt-3 space-y-1.5 pr-3 font-body">
            {(myStatus || deadlineLabel) && (
              <div className="flex items-center justify-between text-xs">
                {deadlineLabel ? (
                  <span
                    className={cn(
                      'font-medium',
                      overdue ? 'text-[#FF9AA8]' : 'text-white/70',
                    )}
                  >
                    {deadlineLabel}
                  </span>
                ) : (
                  <span />
                )}
                {myStatus && (
                  <StatusBadge
                    variant="pill"
                    value={myStatus}
                    map={SOLID_ENROLLMENT_MAP}
                  />
                )}
              </div>
            )}
            {progress !== undefined && (
              <>
                <div className="flex items-baseline justify-between text-xs text-white/70">
                  <span>{progressLabel ?? 'Progresso'}</span>
                  <span className="text-base font-extrabold tabular-nums text-white">
                    {progress}%
                  </span>
                </div>
                <ProgressBar value={progress} color={palette[3]} />
              </>
            )}
          </div>
        )}

        <dl className="mt-3 flex flex-wrap gap-2 pr-3 font-body">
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

        {/* Linhas sempre presentes (com "—" se vazias) para alinhar os cartões */}
        <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 pr-3 pb-1 font-body text-sm text-white/90">
          {managing && <Line icon={Tag}>{categoryLine || '—'}</Line>}
          <Line icon={BookOpen}>
            {c.type ? COURSE_TYPE_LABELS[c.type] : '—'}
          </Line>
          <Line icon={Building2}>{c.department?.name || '—'}</Line>
          <Line icon={MonitorPlay}>{modality || '—'}</Line>
        </ul>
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
      <dt className="flex items-center gap-1.5 whitespace-nowrap text-[11px] text-white/60">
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
      <Icon size={15} strokeWidth={1.75} className="shrink-0 text-white/60" />
      <span className="line-clamp-1 min-w-0 break-words">{children}</span>
    </li>
  );
}
