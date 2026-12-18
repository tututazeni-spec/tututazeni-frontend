// components/compliance/constants.ts
// Navegação, perfis e rótulos (PT) do módulo Conformidade. Os perfis espelham
// src/compliance/compliance.constants.ts no backend — comparar sempre antes de alargar.

import {
  AlertTriangle,
  Archive,
  BookOpenCheck,
  ClipboardCheck,
  FileSearch,
  Gavel,
  LayoutDashboard,
  Lock,
  Scale,
  ScrollText,
  ShieldAlert,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import type { Role } from '@/lib/roles';
import {
  ADMIN_ROLES,
  AUDIT_GLOBAL_ROLES,
  AUTHENTICATED_ROLES,
} from '@/lib/roles';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  CandidateStatus,
  ComplianceTabId,
  DsrStatus,
  DsrType,
  IncidentStatus,
  LawStatus,
  LawTopic,
  LegalBasis,
  ObligationCategory,
  ObligationFrequency,
  ObligationStatus,
  PolicyCategory,
  PolicyStatus,
  PolicyVersionStatus,
  ReportType,
  RetentionAction,
  RetentionTarget,
  RiskCategory,
  RiskLevel,
  RiskStatus,
  Severity,
} from './types';

/** COMPLIANCE_READ_ROLES (backend): compliance.view. */
export const COMPLIANCE_READ_ROLES: readonly Role[] = [
  'ADMIN',
  'RH',
  'DIRECTOR',
  'AUDITOR',
];
/** COMPLIANCE_MANAGE_ROLES (backend): compliance.manage / publish_policy / retention.manage. */
export const COMPLIANCE_MANAGE_ROLES: readonly Role[] = ADMIN_ROLES;
/** COMPLIANCE_DPO_ROLES (backend): compliance.privacy / incident.manage. */
export const COMPLIANCE_DPO_ROLES: readonly Role[] = ['ADMIN'];
/** COMPLIANCE_AUDIT_ROLES (backend): compliance.audit.read / export. */
export const COMPLIANCE_AUDIT_ROLES: readonly Role[] = AUDIT_GLOBAL_ROLES;

export interface ComplianceTab extends PillTabItem {
  id: ComplianceTabId;
  icon: LucideIcon;
  roles: readonly Role[];
}

export const TABS: ComplianceTab[] = [
  {
    id: 'overview',
    label: 'Painel',
    hint: 'Resumo da conformidade',
    icon: LayoutDashboard,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'my',
    label: 'O meu espaço',
    hint: 'Políticas, consentimentos e reportes',
    icon: UserCheck,
    roles: AUTHENTICATED_ROLES,
  },
  {
    id: 'obligations',
    label: 'Obrigações',
    hint: 'Prazos legais e evidências',
    icon: ClipboardCheck,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'policies',
    label: 'Políticas',
    hint: 'Versões e aceites',
    icon: BookOpenCheck,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'labor-law',
    label: 'Legislação laboral',
    hint: 'Normas e obrigações',
    icon: Scale,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'privacy',
    label: 'Privacidade',
    hint: 'Tratamentos e pedidos de titulares',
    icon: Lock,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'consents',
    label: 'Consentimentos',
    hint: 'Finalidades e prova',
    icon: ScrollText,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'audits',
    label: 'Auditoria de RH',
    hint: 'Internas e externas',
    icon: FileSearch,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'audit-trail',
    label: 'Audit Trail',
    hint: 'Quem fez o quê',
    icon: Gavel,
    roles: COMPLIANCE_AUDIT_ROLES,
  },
  {
    id: 'risks',
    label: 'Riscos',
    hint: 'Matriz de calor',
    icon: AlertTriangle,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'retention',
    label: 'Retenção',
    hint: 'Prazos e legal holds',
    icon: Archive,
    roles: COMPLIANCE_READ_ROLES,
  },
  {
    id: 'incidents',
    label: 'Incidentes',
    hint: 'Registo e tratamento',
    icon: ShieldAlert,
    roles: COMPLIANCE_READ_ROLES,
  },
];

// ─── Rótulos e cores de estado (tokens semânticos) ────────────────────────

const OK = 'bg-success-subtle text-success-ink';
const WARN = 'bg-warning-subtle text-warning-ink';
const BAD = 'bg-danger-subtle text-danger-ink';
const INFO = 'bg-info-subtle text-info-ink';
const NEUTRAL = 'bg-surface-sunken text-ink-muted';

export const OBLIGATION_STATUS: StatusBadgeMap<ObligationStatus> = {
  PENDING: { label: 'Pendente', cls: WARN },
  IN_PROGRESS: { label: 'Em curso', cls: INFO },
  FULFILLED: { label: 'Cumprida', cls: OK },
  OVERDUE: { label: 'Atrasada', cls: BAD },
};
export const OBLIGATION_CATEGORY: Record<ObligationCategory, string> = {
  LABOR: 'Laboral',
  TAX: 'Fiscal',
  PRIVACY: 'Privacidade',
  SAFETY: 'Segurança e saúde',
  OTHER: 'Outra',
};
export const FREQUENCY_LABEL: Record<ObligationFrequency, string> = {
  ONCE: 'Única',
  MONTHLY: 'Mensal',
  QUARTERLY: 'Trimestral',
  YEARLY: 'Anual',
};

export const POLICY_STATUS: StatusBadgeMap<PolicyStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  IN_REVIEW: { label: 'Em revisão', cls: WARN },
  PUBLISHED: { label: 'Publicada', cls: OK },
  ARCHIVED: { label: 'Arquivada', cls: NEUTRAL },
};
export const POLICY_VERSION_STATUS: StatusBadgeMap<PolicyVersionStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  IN_REVIEW: { label: 'Em revisão', cls: WARN },
  PUBLISHED: { label: 'Publicada', cls: OK },
  SUPERSEDED: { label: 'Substituída', cls: NEUTRAL },
};
export const POLICY_CATEGORY: Record<PolicyCategory, string> = {
  CODE_OF_CONDUCT: 'Código de conduta',
  PRIVACY: 'Privacidade',
  SECURITY: 'Segurança da informação',
  SAFETY: 'Segurança e saúde',
  HR: 'Recursos humanos',
  OTHER: 'Outra',
};

export const LAW_TOPIC: Record<LawTopic, string> = {
  VACATION: 'Férias',
  WORKING_HOURS: 'Horário de trabalho',
  TERMINATION: 'Cessação do contrato',
  SALARY: 'Salário',
  SAFETY: 'Segurança e saúde',
  CONTRACTS: 'Contratos',
  SOCIAL_SECURITY: 'Segurança social',
  OTHER: 'Outro',
};
export const LAW_STATUS: StatusBadgeMap<LawStatus> = {
  IN_FORCE: { label: 'Em vigor', cls: OK },
  REVOKED: { label: 'Revogada', cls: NEUTRAL },
  AMENDING: { label: 'Em alteração', cls: WARN },
};

export const LEGAL_BASIS: Record<LegalBasis, string> = {
  CONSENT: 'Consentimento',
  CONTRACT: 'Execução do contrato',
  LEGAL_OBLIGATION: 'Obrigação legal',
  LEGITIMATE_INTEREST: 'Interesse legítimo',
};

export const DSR_TYPE: Record<DsrType, string> = {
  ACCESS: 'Acesso',
  RECTIFICATION: 'Retificação',
  ERASURE: 'Eliminação',
  PORTABILITY: 'Portabilidade',
  OBJECTION: 'Oposição',
};
export const DSR_STATUS: StatusBadgeMap<DsrStatus> = {
  PENDING: { label: 'Pendente', cls: WARN },
  IN_PROGRESS: { label: 'Em análise', cls: INFO },
  COMPLETED: { label: 'Concluído', cls: OK },
  REJECTED: { label: 'Recusado', cls: NEUTRAL },
};

export const RISK_LEVEL: StatusBadgeMap<RiskLevel> = {
  LOW: { label: 'Baixo', cls: OK },
  MEDIUM: { label: 'Médio', cls: INFO },
  HIGH: { label: 'Alto', cls: WARN },
  CRITICAL: { label: 'Crítico', cls: BAD },
};
/** Cor de fundo das células da matriz de calor (tokens do tema). */
export const RISK_CELL_CLS: Record<RiskLevel, string> = {
  LOW: 'bg-success-subtle text-success-ink',
  MEDIUM: 'bg-info-subtle text-info-ink',
  HIGH: 'bg-warning-subtle text-warning-ink',
  CRITICAL: 'bg-danger-subtle text-danger-ink',
};
export const RISK_STATUS: StatusBadgeMap<RiskStatus> = {
  IDENTIFIED: { label: 'Identificado', cls: WARN },
  MITIGATING: { label: 'Em mitigação', cls: INFO },
  ACCEPTED: { label: 'Aceite', cls: NEUTRAL },
  CLOSED: { label: 'Fechado', cls: OK },
};
export const RISK_CATEGORY: Record<RiskCategory, string> = {
  LEGAL: 'Legal',
  OPERATIONAL: 'Operacional',
  PRIVACY: 'Privacidade',
  SECURITY: 'Segurança',
  REPUTATION: 'Reputação',
  OTHER: 'Outra',
};

export const RETENTION_TARGET: Record<RetentionTarget, string> = {
  DOCUMENT: 'Documentos',
  COMPANY_DOCUMENT: 'Documentos da empresa',
};
export const RETENTION_ACTION: Record<RetentionAction, string> = {
  ARCHIVE: 'Arquivar',
  DELETE: 'Eliminar',
};
export const CANDIDATE_STATUS: StatusBadgeMap<CandidateStatus> = {
  MARKED: { label: 'Marcado', cls: WARN },
  BLOCKED: { label: 'Bloqueado', cls: BAD },
  EXECUTED: { label: 'Tratado', cls: OK },
  RELEASED: { label: 'Mantido', cls: NEUTRAL },
};
export const HOLD_TARGET: Record<string, string> = {
  DOCUMENT: 'Documento',
  COMPANY_DOCUMENT: 'Documento da empresa',
  USER: 'Titular (utilizador)',
};
/** Categorias de documento (DocCategoryType) para as regras de retenção. */
export const DOC_CATEGORY: Record<string, string> = {
  PERSONAL: 'Pessoal',
  LABOUR: 'Laboral',
  LEARNING: 'Formação',
  CORPORATE: 'Corporativo',
  RECRUITMENT: 'Recrutamento',
  COMPLIANCE: 'Conformidade',
  HEALTH: 'Saúde',
  PAYROLL: 'Salários',
  LEAVE: 'Férias e ausências',
  POLITICA: 'Política',
  MANUAL: 'Manual',
  PROCEDIMENTO: 'Procedimento',
  FORMULARIO: 'Formulário',
  CONTRATO: 'Contrato',
  REGULAMENTO: 'Regulamento',
  COMUNICADO: 'Comunicado',
  CIRCULAR: 'Circular',
  ORDEM_SERVICO: 'Ordem de serviço',
  LEGISLACAO: 'Legislação',
  INSTRUCAO_TRABALHO: 'Instrução de trabalho',
  MODELO: 'Modelo',
  CODIGO: 'Código',
  DIRETIVA: 'Diretiva',
  OTHER: 'Outro',
};

export const INCIDENT_STATUS: StatusBadgeMap<IncidentStatus> = {
  OPEN: { label: 'Aberto', cls: BAD },
  IN_ANALYSIS: { label: 'Em investigação', cls: WARN },
  MITIGATED: { label: 'Contido', cls: INFO },
  CLOSED: { label: 'Fechado', cls: OK },
};
export const INCIDENT_COLUMNS: IncidentStatus[] = [
  'OPEN',
  'IN_ANALYSIS',
  'MITIGATED',
  'CLOSED',
];
export const SEVERITY: StatusBadgeMap<Severity> = {
  LOW: { label: 'Baixa', cls: NEUTRAL },
  MEDIUM: { label: 'Média', cls: INFO },
  HIGH: { label: 'Alta', cls: WARN },
  CRITICAL: { label: 'Crítica', cls: BAD },
};
export const REPORT_TYPE: Record<ReportType, string> = {
  DATA_BREACH: 'Violação de dados pessoais',
  POLICY_BREACH: 'Incumprimento de política',
  FRAUD: 'Fraude',
  OTHER: 'Outro',
};

/** Perfis que se podem escolher como público-alvo de uma política. */
export const AUDIENCE_ROLES: { value: string; label: string }[] = [
  { value: 'COLABORADOR', label: 'Colaborador' },
  { value: 'LIDER', label: 'Líder' },
  { value: 'GESTOR', label: 'Gestor' },
  { value: 'DIRECTOR', label: 'Diretor' },
  { value: 'RH', label: 'Recursos Humanos' },
  { value: 'ADMIN', label: 'Administrador' },
  { value: 'INSTRUCTOR', label: 'Instrutor' },
];

/** Módulos de RH a que uma norma se pode ligar. */
export const LINKED_MODULES: { value: string; label: string }[] = [
  { value: 'LEAVE', label: 'Férias e ausências' },
  { value: 'ATTENDANCE', label: 'Presenças e horários' },
  { value: 'CONTRACTS', label: 'Contratos' },
  { value: 'PAYROLL', label: 'Folha de salários' },
  { value: 'RECRUITMENT', label: 'Recrutamento' },
];
