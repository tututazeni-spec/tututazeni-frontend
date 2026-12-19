// components/labour-relations/constants.ts
// Navegação, perfis e rótulos (PT) do módulo Relações Laborais. Os perfis espelham
// src/labour-relations/lr.constants.ts — comparar sempre antes de alargar.

import {
  Briefcase,
  EyeOff,
  Gavel,
  HeartHandshake,
  MessageSquareWarning,
  ScrollText,
  Settings2,
  Siren,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import type { Role } from '@/lib/roles';
import { ADMIN_ROLES, AUTHENTICATED_ROLES } from '@/lib/roles';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  LrAppealStatus,
  LrChargeDeliveryMethod,
  LrDecisionOutcome,
  LrDocumentKind,
  LrProposalTarget,
  LrDeadlineKind,
  LrDeadlineRisk,
  LrDeadlineMode,
  LrDiligenceKind,
  LrDisciplinaryOrigin,
  LrDisciplinaryStatus,
  LrHearingStatus,
  LrProposalStatus,
  LrOccurrenceStatus,
  LrParticipantKind,
  LrSanctionKind,
  LrSeverity,
  LrTabId,
  LrTriageDecision,
} from './types';

/** LR_READ_ROLES (backend). */
export const LR_READ_ROLES: readonly Role[] = [
  'ADMIN',
  'RH',
  'DIRECTOR',
  'AUDITOR',
];
/** LR_MANAGE_ROLES (backend). */
export const LR_MANAGE_ROLES: readonly Role[] = ADMIN_ROLES;

export interface LrTab extends PillTabItem {
  id: LrTabId;
  icon: LucideIcon;
  roles: readonly Role[];
}

export const TABS: LrTab[] = [
  {
    id: 'relations',
    label: 'Relações laborais',
    hint: 'Ficha e linha do tempo',
    icon: Users,
    roles: LR_READ_ROLES,
  },
  {
    id: 'disciplinary',
    label: 'Processos disciplinares',
    hint: 'Instrução e decisão',
    icon: Gavel,
    // Aberta a todos os perfis autenticados: o backend só devolve os casos a que cada pessoa tem acesso.
    roles: AUTHENTICATED_ROLES,
  },
  {
    id: 'occurrences',
    label: 'Ocorrências',
    hint: 'Incidentes laborais',
    icon: Siren,
    roles: LR_READ_ROLES,
  },
  {
    id: 'complaints',
    label: 'Reclamações e denúncias',
    hint: 'Canal confidencial',
    icon: EyeOff,
    roles: LR_READ_ROLES,
  },
  {
    id: 'conflicts',
    label: 'Conflitos',
    hint: 'Mediação e acordos',
    icon: HeartHandshake,
    roles: LR_READ_ROLES,
  },
  {
    id: 'union',
    label: 'Gestão sindical',
    hint: 'Matérias coletivas',
    icon: Briefcase,
    roles: LR_READ_ROLES,
  },
  {
    id: 'legal',
    label: 'Processos jurídicos',
    hint: 'Tribunais e custos',
    icon: MessageSquareWarning,
    roles: LR_READ_ROLES,
  },
  {
    id: 'policies',
    label: 'Políticas internas',
    hint: 'Regulamentos e aceites',
    icon: ScrollText,
    roles: LR_READ_ROLES,
  },
  {
    id: 'settings',
    label: 'Configuração',
    hint: 'Prazos, infrações e sanções',
    icon: Settings2,
    roles: LR_MANAGE_ROLES,
  },
];

export const DEADLINE_MODE: Record<LrDeadlineMode, string> = {
  CALENDAR_DAYS: 'Dias corridos',
  BUSINESS_DAYS: 'Dias úteis',
};

export const SEVERITY: Record<LrSeverity, string> = {
  LIGHT: 'Leve',
  SERIOUS: 'Grave',
  VERY_SERIOUS: 'Muito grave',
};

export const SANCTION_KIND: Record<LrSanctionKind, string> = {
  WARNING: 'Advertência',
  REPRIMAND: 'Repreensão',
  SUSPENSION: 'Suspensão',
  FINANCIAL: 'Financeira',
  TERMINATION: 'Cessação',
  OTHER: 'Outra',
};

export const OCCURRENCE_STATUS: StatusBadgeMap<LrOccurrenceStatus> = {
  REPORTED: { label: 'Por triar', cls: 'bg-warning-subtle text-warning-ink' },
  TRIAGE: { label: 'Em triagem', cls: 'bg-info-subtle text-info-ink' },
  MONITORING: {
    label: 'Em acompanhamento',
    cls: 'bg-info-subtle text-info-ink',
  },
  FORWARDED: { label: 'Encaminhada', cls: 'bg-info-subtle text-info-ink' },
  RESOLVED: { label: 'Resolvida', cls: 'bg-success-subtle text-success-ink' },
  CLOSED: { label: 'Só registo', cls: 'bg-surface-sunken text-ink-muted' },
  VOIDED: { label: 'Anulada', cls: 'bg-danger-subtle text-danger-ink' },
};

export const OCCURRENCE_STATUS_ORDER: LrOccurrenceStatus[] = [
  'REPORTED',
  'TRIAGE',
  'MONITORING',
  'FORWARDED',
  'RESOLVED',
  'CLOSED',
  'VOIDED',
];

export const TRIAGE_DECISION: Record<LrTriageDecision, string> = {
  RECORD_ONLY: 'Só registo',
  FOLLOW_UP: 'Acompanhamento',
  CONFLICT: 'Encaminhar para conflito',
  DISCIPLINARY: 'Encaminhar para processo disciplinar',
  COMPLAINT: 'Encaminhar para denúncia',
  SAFETY: 'Encaminhar para Saúde e Segurança',
};

export const PARTICIPANT_KIND: Record<LrParticipantKind, string> = {
  INVOLVED: 'Envolvido',
  WITNESS: 'Testemunha',
  AFFECTED: 'Afetado',
};

// ── 11.2 Processos disciplinares ──
export const DISCIPLINARY_STATUS: StatusBadgeMap<LrDisciplinaryStatus> = {
  OPEN: { label: 'Aberto', cls: 'bg-warning-subtle text-warning-ink' },
  PRELIMINARY: { label: 'Em análise', cls: 'bg-info-subtle text-info-ink' },
  INSTRUCTION: { label: 'Em instrução', cls: 'bg-info-subtle text-info-ink' },
  CHARGE_ISSUED: {
    label: 'Nota de culpa emitida',
    cls: 'bg-warning-subtle text-warning-ink',
  },
  DEFENSE: { label: 'Em defesa', cls: 'bg-warning-subtle text-warning-ink' },
  DECISION: { label: 'Em decisão', cls: 'bg-info-subtle text-info-ink' },
  DECIDED: { label: 'Decidido', cls: 'bg-success-subtle text-success-ink' },
  APPEAL: { label: 'Em recurso', cls: 'bg-warning-subtle text-warning-ink' },
  CLOSED: { label: 'Encerrado', cls: 'bg-surface-sunken text-ink-muted' },
  ARCHIVED: { label: 'Arquivado', cls: 'bg-surface-sunken text-ink-muted' },
  VOIDED: { label: 'Anulado', cls: 'bg-danger-subtle text-danger-ink' },
};

export const DISCIPLINARY_STATUS_ORDER: LrDisciplinaryStatus[] = [
  'OPEN',
  'PRELIMINARY',
  'INSTRUCTION',
  'CHARGE_ISSUED',
  'DEFENSE',
  'DECISION',
  'DECIDED',
  'APPEAL',
  'CLOSED',
  'ARCHIVED',
];

export const DISCIPLINARY_ORIGIN: Record<LrDisciplinaryOrigin, string> = {
  MANAGER: 'Gestor',
  HR: 'Recursos Humanos',
  OCCURRENCE: 'Ocorrência',
  COMPLAINT: 'Denúncia',
};

export const DILIGENCE_KIND: Record<LrDiligenceKind, string> = {
  INTERVIEW: 'Entrevista',
  WITNESS: 'Testemunho',
  INSPECTION: 'Inspeção',
  OTHER: 'Outra',
};

export const HEARING_STATUS: Record<LrHearingStatus, string> = {
  SCHEDULED: 'Agendada',
  HELD: 'Realizada',
  CANCELLED: 'Cancelada',
};

export const PROPOSAL_STATUS: StatusBadgeMap<LrProposalStatus> = {
  PENDING: { label: 'Por decidir', cls: 'bg-warning-subtle text-warning-ink' },
  CONFIRMED: { label: 'Aprovada', cls: 'bg-success-subtle text-success-ink' },
  REJECTED: { label: 'Rejeitada', cls: 'bg-danger-subtle text-danger-ink' },
};

export const DEADLINE_KIND: Record<LrDeadlineKind, string> = {
  PRELIMINARY: 'Análise preliminar',
  CHARGE_RESPONSE: 'Resposta à nota de culpa',
  DECISION: 'Decisão',
  APPEAL: 'Recurso',
  PRESCRIPTION: 'Prescrição',
};

export const DEADLINE_RISK: StatusBadgeMap<LrDeadlineRisk> = {
  DONE: { label: 'Cumprido', cls: 'bg-success-subtle text-success-ink' },
  PAUSED: { label: 'Em pausa', cls: 'bg-surface-sunken text-ink-muted' },
  OVERDUE: { label: 'Ultrapassado', cls: 'bg-danger-subtle text-danger-ink' },
  AT_RISK: { label: 'Em risco', cls: 'bg-warning-subtle text-warning-ink' },
  ON_TRACK: { label: 'Dentro do prazo', cls: 'bg-info-subtle text-info-ink' },
};

// ── 11.2 — Parte 2 ──
export const CHARGE_DELIVERY: Record<LrChargeDeliveryMethod, string> = {
  IN_PERSON: 'Em mão',
  EMAIL: 'Correio eletrónico',
  REGISTERED_MAIL: 'Carta registada',
  PLATFORM: 'Plataforma',
};

export const DECISION_OUTCOME: Record<LrDecisionOutcome, string> = {
  ARCHIVE: 'Arquivar',
  SANCTION: 'Aplicar sanção',
};

export const APPEAL_STATUS: Record<LrAppealStatus, string> = {
  FILED: 'Apresentado',
  UPHELD: 'Decisão mantida',
  REVERSED: 'Decisão revogada',
  WITHDRAWN: 'Retirado',
};

export const PROPOSAL_TARGET: Record<LrProposalTarget, string> = {
  PAYROLL: 'Processamento salarial',
  ATTENDANCE: 'Assiduidade',
};

export const DOCUMENT_KIND: Record<LrDocumentKind, string> = {
  CHARGE: 'Nota de culpa',
  MINUTES: 'Ata de audiência',
  DECISION: 'Decisão',
};
