// components/career/plans/constants.ts
// Configuração visual de readiness e tipos de meta de carreira.
// Extraído de app/(platform)/career/page.tsx (módulo "Carreira" fundido).

import {
  Award,
  BookOpen,
  Briefcase,
  Target,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { CareerPlanStatus, GoalType, ReadinessLevel } from './types';

// Cor da barra de progresso deixou de existir aqui — o ProgressBar da
// fundação é mono-cor (bg-accent); o sentido (pronto/em desenvolvimento/
// início) é comunicado só por `label`/`color` no texto adjacente, mesmo
// padrão usado em AnalyticsTab/OverviewTab do engagement.
export const READINESS_CONFIG: Record<
  ReadinessLevel,
  { label: string; color: string; bg: string }
> = {
  READY: {
    label: 'Pronto',
    color: 'text-success-ink',
    bg: 'bg-success-subtle border-success',
  },
  DEVELOPING: {
    label: 'Em Desenvolvimento',
    color: 'text-warning-ink',
    bg: 'bg-warning-subtle border-warning',
  },
  STARTING: {
    label: 'Início',
    color: 'text-danger-ink',
    bg: 'bg-danger-subtle border-danger',
  },
};

// Estados do plano de carreira (enum CareerPlanStatus do backend).
export const CAREER_PLAN_STATUS_LABEL: Record<CareerPlanStatus, string> = {
  DRAFT: 'Rascunho',
  ACTIVE: 'Activo',
  COMPLETED: 'Concluído',
  PAUSED: 'Em pausa',
  ARCHIVED: 'Arquivado',
};

// Cor sólida (letras brancas) de cada estado do plano de carreira.
export const CAREER_PLAN_STATUS_BG: Record<CareerPlanStatus, string> = {
  DRAFT: 'bg-[#64748B]',
  ACTIVE: 'bg-[#1E8E3E]',
  COMPLETED: 'bg-[#2563EB]',
  PAUSED: 'bg-[#F5821F]',
  ARCHIVED: 'bg-[#D32027]',
};

export function careerPlanStatusLabel(status: string): string {
  return CAREER_PLAN_STATUS_LABEL[status as CareerPlanStatus] ?? status;
}

export const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  COURSE: 'Curso',
  PROJECT: 'Projecto',
  MENTORING: 'Mentoria',
  CERTIFICATION: 'Certificação',
  SKILL: 'Habilidades',
  OTHER: 'Outro',
};

export const GOAL_TYPE_ICONS: Record<GoalType, LucideIcon> = {
  COURSE: BookOpen,
  PROJECT: Briefcase,
  MENTORING: Users,
  CERTIFICATION: Award,
  SKILL: Zap,
  OTHER: Target,
};
