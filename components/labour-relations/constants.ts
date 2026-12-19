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
import { ADMIN_ROLES } from '@/lib/roles';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  LrDeadlineMode,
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
    roles: LR_READ_ROLES,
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
