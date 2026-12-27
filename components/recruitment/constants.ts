// components/recruitment/constants.ts
// Navegação, perfis e mapas de rótulos/cores do módulo Recrutamento.
// Os perfis espelham src/recruitment/recruitment.constants.ts no backend.

import {
  ClipboardList,
  Briefcase,
  Users,
  KanbanSquare,
  Globe,
  CalendarClock,
  ClipboardCheck,
  FileSignature,
  Star,
  Gift,
  BarChart3,
  type LucideIcon,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import { ADMIN_ROLES, EVAL_CREATOR_ROLES, type Role } from '@/lib/roles';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  CheckKind,
  CheckStatus,
  CheckVerdict,
  OfferStatus,
  AssessmentStatus,
  AssessmentType,
  InterviewMode,
  InterviewStatus,
  InterviewType,
  QuestionType,
  Recommendation,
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

/** RECRUITMENT_ADMIN_ROLES (backend): gestão total — ADMIN e RH. */
export const RECRUITMENT_ADMIN_ROLES: readonly Role[] = ADMIN_ROLES;
/** RECRUITMENT_MANAGER_ROLES (backend): criam requisições e vagas — ADMIN, RH, GESTOR, LIDER, DIRECTOR. */
export const RECRUITMENT_MANAGER_ROLES: readonly Role[] = EVAL_CREATOR_ROLES;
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
    id: 'interviews',
    label: 'Entrevistas',
    hint: 'Agenda e avaliações',
    icon: CalendarClock,
    roles: RECRUITMENT_READ_ROLES,
  },
  {
    id: 'assessments',
    label: 'Testes',
    hint: 'Biblioteca e resultados',
    icon: ClipboardCheck,
    roles: [...RECRUITMENT_ADMIN_ROLES, 'AUDITOR'],
  },
  {
    id: 'offers',
    label: 'Propostas',
    hint: 'Ofertas e contratação',
    icon: FileSignature,
    roles: [...RECRUITMENT_ADMIN_ROLES, 'DIRECTOR', 'AUDITOR'],
  },
  {
    id: 'talent',
    label: 'Banco de talentos',
    hint: 'Pools, retenção e campanhas',
    icon: Star,
    roles: RECRUITMENT_ADMIN_ROLES,
  },
  {
    id: 'referrals',
    label: 'Indicações',
    hint: 'Programa de referral',
    icon: Gift,
    roles: RECRUITMENT_MANAGER_ROLES,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    hint: 'Tempos, custos e funil',
    icon: BarChart3,
    roles: [...RECRUITMENT_ADMIN_ROLES, 'DIRECTOR', 'AUDITOR'],
  },
  {
    id: 'portal',
    label: 'Portal e definições',
    hint: 'Carreiras, SLA e aprovações',
    icon: Globe,
    roles: RECRUITMENT_ADMIN_ROLES,
  },
];

const OK = 'bg-success text-white';
const WARN = 'bg-warning text-white';
const BAD = 'bg-danger text-white';
const INFO = 'bg-info text-white';
const NEUTRAL = 'bg-ink-faint text-white';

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

/** Finalidades de consentimento gravadas pelo backend como código; texto livre passa igual. */
const CONSENT_PURPOSE_LABEL: Record<string, string> = {
  RECRUITMENT_PROCESS: 'Processo de recrutamento',
  REFERENCE_CHECK: 'Verificação de referências',
};

export const consentPurposeLabel = (purpose: string): string =>
  CONSENT_PURPOSE_LABEL[purpose] ?? purpose;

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

export const INTERVIEW_TYPE_LABEL: Record<InterviewType, string> = {
  HR: 'Entrevista RH',
  TECHNICAL: 'Entrevista técnica',
  MANAGER: 'Entrevista com o gestor',
  PANEL: 'Painel',
};

export const INTERVIEW_MODE_LABEL: Record<InterviewMode, string> = {
  ONSITE: 'Presencial',
  ZOOM: 'Zoom',
  TEAMS: 'Teams',
  PHONE: 'Telefone',
  OTHER: 'Outra',
};

export const INTERVIEW_STATUS: StatusBadgeMap<InterviewStatus> = {
  SCHEDULED: { label: 'Agendada', cls: INFO },
  COMPLETED: { label: 'Concluída', cls: OK },
  CANCELLED: { label: 'Cancelada', cls: NEUTRAL },
  NO_SHOW: { label: 'Faltou', cls: BAD },
};

export const RECOMMENDATION_LABEL: Record<Recommendation, string> = {
  ADVANCE: 'Avança',
  MAYBE: 'Talvez',
  NO_ADVANCE: 'Não avança',
};

export const ASSESSMENT_TYPE_LABEL: Record<AssessmentType, string> = {
  TECHNICAL: 'Técnico',
  PSYCHOMETRIC: 'Psicométrico',
  BEHAVIORAL: 'Comportamental',
  LANGUAGE: 'Idiomas',
  APTITUDE: 'Lógica / aptidão',
};

export const ASSESSMENT_STATUS: StatusBadgeMap<AssessmentStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  ACTIVE: { label: 'Ativo', cls: OK },
  ARCHIVED: { label: 'Arquivado', cls: WARN },
};

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  SINGLE: 'Escolha única',
  MULTIPLE: 'Escolha múltipla',
  TRUE_FALSE: 'Verdadeiro/Falso',
  SHORT: 'Resposta curta',
  CODE: 'Código / caso prático',
};

export const OFFER_STATUS: StatusBadgeMap<OfferStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  IN_APPROVAL: { label: 'Em aprovação', cls: INFO },
  APPROVED: { label: 'Aprovada', cls: OK },
  SENT: { label: 'Enviada', cls: INFO },
  NEGOTIATING: { label: 'Em negociação', cls: WARN },
  ACCEPTED: { label: 'Aceite', cls: OK },
  DECLINED: { label: 'Recusada', cls: BAD },
  EXPIRED: { label: 'Expirada', cls: NEUTRAL },
  CANCELLED: { label: 'Cancelada', cls: NEUTRAL },
};

export const CHECK_KIND_LABEL: Record<CheckKind, string> = {
  PROFESSIONAL_REFERENCE: 'Referência profissional',
  IDENTITY: 'Validação de identidade',
  EDUCATION: 'Validação de formação',
  CRIMINAL_RECORD: 'Cadastro criminal',
  PREVIOUS_EMPLOYMENT: 'Empregos anteriores',
};

export const CHECK_STATUS: StatusBadgeMap<CheckStatus> = {
  PENDING: { label: 'Pendente', cls: NEUTRAL },
  IN_PROGRESS: { label: 'Em curso', cls: INFO },
  COMPLETED: { label: 'Concluída', cls: OK },
  NO_RESPONSE: { label: 'Sem resposta', cls: WARN },
};

export const CHECK_VERDICT_LABEL: Record<CheckVerdict, string> = {
  POSITIVE: 'Positivo',
  RESERVATIONS: 'Com reservas',
  NEGATIVE: 'Negativo',
};

export const REFERRAL_STATUS_LABEL: Record<string, string> = {
  SUBMITTED: 'Indicado',
  IN_REVIEW: 'Em análise',
  HIRED: 'Contratado',
  NOT_HIRED: 'Não contratado',
};

export const POOL_KIND_LABEL: Record<string, string> = {
  AREA: 'Área',
  SKILL: 'Competência',
  PROJECT: 'Projeto',
};
