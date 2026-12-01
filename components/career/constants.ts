// components/career/constants.ts
// Mapas de badges e navegação do módulo de carreira. Cores mapeadas para
// os tokens semânticos da fundação de design (Fase A) — os tipos de vaga
// (PROMOTION/LATERAL/...) são categorias decorativas, não estados, por
// isso repetem tokens onde não há uma correspondência 1:1. Extraído de
// app/(platform)/career/page.tsx.

import type { BadgeProps } from '@/components/ui/Badge';
import type { View } from './types';

export const VACANCY_TYPE: Record<
  string,
  { label: string; intent: NonNullable<BadgeProps['intent']> }
> = {
  PROMOTION: { label: 'Promoção', intent: 'success' },
  LATERAL: { label: 'Lateral', intent: 'info' },
  GIG_PROJECT: { label: 'Projecto Temporário', intent: 'warning' },
  JOB_ROTATION: { label: 'Rotação de Funções', intent: 'neutral' },
  SHADOWING: { label: 'Acompanhamento Profissional', intent: 'neutral' },
};

export const CAREER_PATH_TYPE: Record<string, string> = {
  LINEAR: 'Linear',
  Y_SHAPED: 'Em Y (ramificado)',
  T_SHAPED: 'Em T (especialista com amplitude)',
  W_SHAPED: 'Em W (alternado)',
  LATTICE: 'Em treliça (multidirecional)',
};

// 'cls' deixou de existir aqui — no ficheiro original só `.label` era
// consumido (DashboardView), a cor nunca chegava a ser lida por ninguém.
export const READINESS_CFG: Record<string, { label: string }> = {
  READY_NOW: { label: 'Pronto agora' },
  READY_12M: { label: 'Pronto em 12m' },
  READY_24M: { label: 'Pronto em 24m' },
  NOT_READY: { label: 'Não pronto' },
};

export const NAV = [
  { id: 'dashboard', label: 'Minha Carreira' },
  { id: 'paths', label: 'Trilhas' },
  { id: 'vacancies', label: 'Vagas Internas' },
  { id: 'plan', label: 'Meu Plano' },
] as const;

export const TITLES: Record<View, string> = {
  dashboard: 'Gestão de Carreira',
  paths: 'Trilhas de Carreira',
  vacancies: 'Vagas Internas',
  plan: 'Plano de Carreira',
  succession: 'Planeamento de Sucessão',
};

export type ApplicationStatus =
  'PENDING' | 'REVIEWING' | 'SHORTLISTED' | 'ACCEPTED' | 'REJECTED';

export const APPLICATION_STATUS_INTENT: Record<
  ApplicationStatus,
  'success' | 'warning' | 'info' | 'neutral' | 'danger'
> = {
  PENDING: 'neutral',
  REVIEWING: 'info',
  SHORTLISTED: 'warning',
  ACCEPTED: 'success',
  REJECTED: 'danger',
};

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  PENDING: 'Pendente',
  REVIEWING: 'Em revisão',
  SHORTLISTED: 'Pré-seleccionado',
  ACCEPTED: 'Aceite',
  REJECTED: 'Rejeitado',
};

// Cor sólida (letras brancas) de cada estado da candidatura — a mesma no
// modal de candidaturas, no card das Oportunidades e no Histórico.
export const APPLICATION_STATUS_BG: Record<ApplicationStatus, string> = {
  PENDING: 'bg-[#F5821F]',
  REVIEWING: 'bg-[#2563EB]',
  SHORTLISTED: 'bg-[#7C3AED]',
  ACCEPTED: 'bg-[#1E8E3E]',
  REJECTED: 'bg-[#D32027]',
};

// Movimentações organizacionais (enum OrgChangeType do backend).
export const ORG_CHANGE_LABEL: Record<string, string> = {
  PROMOTION: 'Promoção',
  TRANSFER: 'Transferência',
  RESTRUCTURE: 'Reestruturação',
  HIRE: 'Contratação',
  TERMINATION: 'Cessação',
  MANAGER_CHANGE: 'Mudança de gestor',
};
export const ORG_CHANGE_BG: Record<string, string> = {
  PROMOTION: 'bg-[#1E8E3E]',
  TRANSFER: 'bg-[#2563EB]',
  RESTRUCTURE: 'bg-[#7C3AED]',
  HIRE: 'bg-[#0E9F9F]',
  TERMINATION: 'bg-[#D32027]',
  MANAGER_CHANGE: 'bg-[#F5821F]',
};

// Tipo de certificado (enum CertificateType do backend).
export const CERTIFICATE_TYPE_LABEL: Record<string, string> = {
  COURSE: 'Curso',
  TRAINING: 'Formação',
  LEADERSHIP: 'Liderança',
  DEVELOPMENT: 'Desenvolvimento',
};
