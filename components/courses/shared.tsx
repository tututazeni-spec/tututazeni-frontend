// components/courses/shared.tsx
// Helpers e componentes de apresentação partilhados entre CourseCard,
// CatalogView, CourseDetail(View), MyEnrollmentsView e AdminDashboardView —
// todos em app/(platform)/courses/page.tsx, excepto CourseDetailView que
// vive em components/courses/CourseDetailView.tsx.
// Ver memory project_innova_component_separation_audit, item 3.6.
//
// Migrado para a fundação de design: mapas de badge passam a tokens
// semânticos (ver components/enrollments/constants.ts para o mesmo
// padrão), EnrollBadge passa a compor StatusBadge da fundação, skeleton
// local passa a usar as classes de token do Skeleton partilhado.

import {
  AlertTriangle,
  Play,
  FileText,
  PenLine,
  Music,
  BarChart3,
  Link2,
  Package,
  HelpCircle,
  Radio,
  type LucideIcon,
} from 'lucide-react';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import { Skeleton as SharedSkeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type {
  CourseLevel,
  CourseModality,
  CourseStatus,
  CourseType,
  EnrollmentStatus,
  LessonType,
} from './types';

export function fmtDuration(h: number | null, minutes?: number | null): string {
  if (minutes)
    return minutes < 60
      ? `${minutes}min`
      : `${Math.floor(minutes / 60)}h ${minutes % 60}min`;
  if (!h) return '—';
  return `${h}h`;
}

export function isOverdue(deadline: string | null): boolean {
  return !!deadline && new Date() > new Date(deadline);
}

export const COURSE_LEVEL_MAP: StatusBadgeMap<CourseLevel> = {
  BEGINNER: { label: 'Iniciante', cls: 'bg-success-subtle text-success-ink' },
  INTERMEDIATE: {
    label: 'Intermédio',
    cls: 'bg-warning-subtle text-warning-ink',
  },
  ADVANCED: { label: 'Avançado', cls: 'bg-danger-subtle text-danger-ink' },
};

export const COURSE_STATUS_MAP: StatusBadgeMap<CourseStatus> = {
  DRAFT: { label: 'Rascunho', cls: 'bg-surface-sunken text-ink-muted' },
  PUBLISHED: { label: 'Publicado', cls: 'bg-success-subtle text-success-ink' },
  PAUSED: { label: 'Em pausa', cls: 'bg-warning-subtle text-warning-ink' },
  ARCHIVED: { label: 'Arquivado', cls: 'bg-surface-sunken text-ink-faint' },
};

// docs/modulo_courses.md secção 2 ("Tipos"/"Modalidade") — labels PT dos
// dois enums novos (Course.type/modality, ver prisma/schema.prisma).
export const COURSE_TYPE_LABELS: Record<CourseType, string> = {
  OBRIGATORIO: 'Obrigatório',
  OPCIONAL: 'Opcional',
  COMPLIANCE: 'Compliance',
  INTEGRACAO: 'Integração',
  DESENVOLVIMENTO: 'Desenvolvimento',
  TECNICO: 'Técnico',
  COMPORTAMENTAL: 'Comportamental',
  LIDERANCA: 'Liderança',
};

export const COURSE_MODALITY_LABELS: Record<CourseModality, string> = {
  ONLINE: 'Online',
  PRESENCIAL: 'Presencial',
  HIBRIDO: 'Híbrido',
  AO_VIVO: 'Ao vivo',
  AUTOAPRENDIZAGEM: 'Autoaprendizagem',
};

export const ENROLLMENT_STATUS_MAP: StatusBadgeMap<EnrollmentStatus> = {
  PENDING_APPROVAL: {
    label: 'Pendente de aprovação',
    cls: 'bg-warning-subtle text-warning-ink',
  },
  NOT_STARTED: {
    label: 'Não iniciado',
    cls: 'bg-surface-sunken text-ink-muted',
  },
  IN_PROGRESS: { label: 'Em progresso', cls: 'bg-info-subtle text-info-ink' },
  COMPLETED: { label: 'Concluído', cls: 'bg-success-subtle text-success-ink' },
  CANCELLED: { label: 'Cancelado', cls: 'bg-surface-sunken text-ink-faint' },
  EXPIRED: { label: 'Expirado', cls: 'bg-danger-subtle text-danger-ink' },
};

// No cartão e no detalhe do curso cada estado tem a sua própria cor, totalmente preenchida e com
// letras brancas (os mapas de `./shared` ficam para as restantes vistas).
const W = 'text-white';
export const SOLID_COURSE_STATUS_MAP: StatusBadgeMap<CourseStatus> = {
  DRAFT: { label: 'Rascunho', cls: `bg-[#64748B] ${W}` },
  PUBLISHED: { label: 'Publicado', cls: `bg-[#16A34A] ${W}` },
  PAUSED: { label: 'Em pausa', cls: `bg-[#D97706] ${W}` },
  ARCHIVED: { label: 'Arquivado', cls: `bg-[#374151] ${W}` },
};
export const SOLID_COURSE_LEVEL_MAP: StatusBadgeMap<CourseLevel> = {
  BEGINNER: { label: 'Iniciante', cls: `bg-[#0891B2] ${W}` },
  INTERMEDIATE: { label: 'Intermédio', cls: `bg-[#7C3AED] ${W}` },
  ADVANCED: { label: 'Avançado', cls: `bg-[#DC2626] ${W}` },
};
export const SOLID_ENROLLMENT_MAP: StatusBadgeMap<EnrollmentStatus> = {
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

export interface EnrollBadgeProps {
  status: EnrollmentStatus;
  deadline: string | null;
}

export function EnrollBadge({ status, deadline }: EnrollBadgeProps) {
  const overdue = isOverdue(deadline);
  return (
    <div className="flex items-center gap-1.5">
      <StatusBadge value={status} map={SOLID_ENROLLMENT_MAP} variant="pill" />
      {overdue && status !== 'COMPLETED' && (
        <span className="flex items-center gap-1 text-xs font-medium text-danger">
          <AlertTriangle size={12} strokeWidth={1.75} />
          Prazo expirado
        </span>
      )}
    </div>
  );
}

export interface LessonIconProps {
  type: LessonType;
}

export function LessonIcon({ type }: LessonIconProps) {
  const icons: Record<LessonType, LucideIcon> = {
    VIDEO: Play,
    PDF: FileText,
    TEXT: PenLine,
    AUDIO: Music,
    SLIDE: BarChart3,
    LINK: Link2,
    SCORM: Package,
    QUIZ: HelpCircle,
    LIVE: Radio,
  };
  const Icon = icons[type] ?? FileText;
  return <Icon size={14} strokeWidth={1.75} className="inline" />;
}

export interface SkeletonProps {
  rows?: number;
}

export function Skeleton({ rows = 4 }: SkeletonProps) {
  return (
    <SharedSkeleton
      rows={rows}
      wrapperClassName="space-y-3 animate-pulse"
      itemClassName="h-28 bg-surface-sunken rounded-card"
    />
  );
}
