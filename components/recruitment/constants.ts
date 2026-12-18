// components/recruitment/constants.ts
// Navegação, perfis e mapas de rótulos/cores do módulo Recrutamento.
// Os perfis espelham src/recruitment/recruitment.constants.ts no backend.

import {
  ClipboardList,
  Briefcase,
  Users,
  KanbanSquare,
  Globe,
  type LucideIcon,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import type { Role } from '@/lib/roles';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  ApplicationStatus,
  ApprovalRole,
  CandidateSource,
  ApprovalStatus,
  ChannelType,
  ContractType,
  Priority,
  RecruitmentTabId,
  RequisitionReason,
  RequisitionStatus,
  VacancyStatus,
  VacancyVisibility,
  WorkMode,
} from './types';

/** RECRUITMENT_ADMIN_ROLES (backend): gestão total. */
export const RECRUITMENT_ADMIN_ROLES: readonly Role[] = ['ADMIN', 'RH'];
/** RECRUITMENT_MANAGER_ROLES (backend): criam requisições e vagas. */
export const RECRUITMENT_MANAGER_ROLES: readonly Role[] = [
  'ADMIN',
  'RH',
  'GESTOR',
  'LIDER',
  'DIRECTOR',
];
/** RECRUITMENT_READ_ROLES (backend): consulta. */
export const RECRUITMENT_READ_ROLES: readonly Role[] = [
  ...RECRUITMENT_MANAGER_ROLES,
  'AUDITOR',
];

export interface RecruitmentTab extends PillTabItem {
  id: RecruitmentTabId;
  icon: LucideIcon;
  roles: readonly Role[];
}

// Só as abas já implementadas — as restantes entram com as suas fases.
export const TABS: RecruitmentTab[] = [
  {
    id: 'requisitions',
    label: 'Requisição de vagas',
    hint: 'Pedidos e aprovação',
    icon: ClipboardList,
    roles: RECRUITMENT_READ_ROLES,
  },
  {
    id: 'vacancies',
    label: 'Gestão de vagas',
    hint: 'Publicação e acompanhamento',
    icon: Briefcase,
    roles: RECRUITMENT_READ_ROLES,
  },
  {
    id: 'candidates',
    label: 'Candidatos',
    hint: 'Perfis e consentimentos',
    icon: Users,
    roles: RECRUITMENT_READ_ROLES,
  },
  {
    id: 'applications',
    label: 'Candidaturas',
    hint: 'Quadro por etapa',
    icon: KanbanSquare,
    roles: RECRUITMENT_READ_ROLES,
  },
  {
    id: 'portal',
    label: 'Portal e definições',
    hint: 'Carreiras, SLA e aprovações',
    icon: Globe,
    roles: RECRUITMENT_ADMIN_ROLES,
  },
];

const OK = 'bg-success-subtle text-success-ink';
const WARN = 'bg-warning-subtle text-warning-ink';
const BAD = 'bg-danger-subtle text-danger-ink';
const INFO = 'bg-info-subtle text-info-ink';
const NEUTRAL = 'bg-surface-sunken text-ink-muted';

export const REQUISITION_STATUS: StatusBadgeMap<RequisitionStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  IN_APPROVAL: { label: 'Em aprovação', cls: INFO },
  CHANGES_REQUESTED: { label: 'Devolvida', cls: WARN },
  APPROVED: { label: 'Aprovada', cls: OK },
  REJECTED: { label: 'Rejeitada', cls: BAD },
  CANCELLED: { label: 'Cancelada', cls: NEUTRAL },
};

/** Filtros em pílula da listagem (spec 2.1). `null` = todas. */
export const REQUISITION_FILTERS: {
  value: RequisitionStatus | 'ALL';
  label: string;
}[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'IN_APPROVAL', label: 'Em aprovação' },
  { value: 'APPROVED', label: 'Aprovadas' },
  { value: 'REJECTED', label: 'Rejeitadas' },
  { value: 'CANCELLED', label: 'Canceladas' },
];

export const VACANCY_STATUS: StatusBadgeMap<VacancyStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  PUBLISHED: { label: 'Publicada', cls: OK },
  PAUSED: { label: 'Pausada', cls: WARN },
  CLOSED: { label: 'Fechada', cls: NEUTRAL },
  FILLED: { label: 'Preenchida', cls: INFO },
};

export const VACANCY_FILTERS: {
  value: VacancyStatus | 'ALL';
  label: string;
}[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'PUBLISHED', label: 'Publicadas' },
  { value: 'PAUSED', label: 'Pausadas' },
  { value: 'CLOSED', label: 'Fechadas' },
  { value: 'FILLED', label: 'Preenchidas' },
];

/** Transições permitidas (espelha TRANSITIONS em vacancies.service.ts). */
export const VACANCY_NEXT: Record<
  VacancyStatus,
  { to: VacancyStatus; label: string }[]
> = {
  DRAFT: [{ to: 'PUBLISHED', label: 'Publicar' }],
  PUBLISHED: [
    { to: 'PAUSED', label: 'Pausar' },
    { to: 'FILLED', label: 'Marcar como preenchida' },
    { to: 'CLOSED', label: 'Fechar' },
  ],
  PAUSED: [
    { to: 'PUBLISHED', label: 'Retomar' },
    { to: 'CLOSED', label: 'Fechar' },
  ],
  CLOSED: [{ to: 'PUBLISHED', label: 'Reabrir' }],
  FILLED: [],
};

export const APPROVAL_STATUS: StatusBadgeMap<ApprovalStatus> = {
  PENDING: { label: 'Pendente', cls: NEUTRAL },
  APPROVED: { label: 'Aprovado', cls: OK },
  REJECTED: { label: 'Rejeitado', cls: BAD },
  RETURNED: { label: 'Devolvido', cls: WARN },
  SKIPPED: { label: 'Ignorado', cls: NEUTRAL },
};

export const APPROVAL_ROLE_LABEL: Record<ApprovalRole, string> = {
  MANAGER: 'Gestor',
  HR: 'Recursos Humanos',
  FINANCE: 'Finanças',
  DIRECTION: 'Direção',
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Média',
  HIGH: 'Alta',
  URGENT: 'Urgente',
};

export const PRIORITY_CLS: Record<Priority, string> = {
  LOW: NEUTRAL,
  MEDIUM: INFO,
  HIGH: WARN,
  URGENT: BAD,
};

export const REASON_LABEL: Record<RequisitionReason, string> = {
  REPLACEMENT: 'Substituição',
  HEADCOUNT_INCREASE: 'Aumento de quadro',
  NEW_POSITION: 'Nova posição',
};

export const CONTRACT_LABEL: Record<ContractType, string> = {
  INDEFINITE: 'Prazo indeterminado',
  FIXED_TERM: 'Prazo certo',
  UNCERTAIN_TERM: 'Prazo incerto',
  APPRENTICESHIP: 'Aprendizagem',
  INTERNSHIP: 'Estágio',
  SERVICE_PROVISION: 'Prestação de serviços',
  TEMPORARY_PLACEMENT: 'Trabalho temporário',
  PART_TIME: 'Tempo parcial',
};

export const WORK_MODE_LABEL: Record<WorkMode, string> = {
  ON_SITE: 'Presencial',
  REMOTE: 'Remoto',
  HYBRID: 'Híbrido',
};

export const VISIBILITY_LABEL: Record<VacancyVisibility, string> = {
  EXTERNAL: 'Externa',
  INTERNAL: 'Interna (só colaboradores)',
};

export const CHANNEL_LABEL: Record<ChannelType, string> = {
  CAREERS_PORTAL: 'Portal de carreiras',
  JOB_BOARD: 'Portal de emprego',
  SOCIAL: 'Redes sociais',
  AGENCY: 'Agência',
  REFERRAL: 'Indicação',
  OTHER: 'Outro',
};

/** Quem pode decidir cada passo (espelha APPROVAL_STEP_ROLES no backend). */
export const APPROVAL_STEP_ROLES: Record<ApprovalRole, readonly Role[]> = {
  MANAGER: ['ADMIN', 'RH', 'GESTOR', 'LIDER'],
  HR: ['ADMIN', 'RH'],
  FINANCE: ['ADMIN', 'RH', 'DIRECTOR'],
  DIRECTION: ['ADMIN', 'DIRECTOR'],
};

export const APPLICATION_STATUS: StatusBadgeMap<ApplicationStatus> = {
  ACTIVE: { label: 'Em curso', cls: INFO },
  HIRED: { label: 'Contratado', cls: OK },
  REJECTED: { label: 'Reprovado', cls: BAD },
  WITHDRAWN: { label: 'Desistiu', cls: NEUTRAL },
  TALENT_POOL: { label: 'Banco de talentos', cls: WARN },
};

export const APPLICATION_FILTERS: {
  value: ApplicationStatus | 'ALL';
  label: string;
}[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'ACTIVE', label: 'Em curso' },
  { value: 'REJECTED', label: 'Reprovadas' },
  { value: 'WITHDRAWN', label: 'Desistências' },
  { value: 'TALENT_POOL', label: 'Banco de talentos' },
];

export const SOURCE_LABEL: Record<CandidateSource, string> = {
  PORTAL: 'Portal de carreiras',
  REFERRAL: 'Indicação',
  HEADHUNTER: 'Headhunter',
  SOCIAL: 'Redes sociais',
  AGENCY: 'Agência',
  JOB_BOARD: 'Portal de emprego',
  INTERNAL: 'Interno',
  SPONTANEOUS: 'Candidatura espontânea',
  MANUAL: 'Registo manual',
  OTHER: 'Outra',
};
