// components/labour-relations/types.ts
// Tipos do módulo 11 — Relações Laborais. Espelham os modelos Prisma Lr* e os DTOs em
// src/labour-relations/.

export type LrTabId =
  | 'relations'
  | 'disciplinary'
  | 'occurrences'
  | 'complaints'
  | 'conflicts'
  | 'union'
  | 'legal'
  | 'policies'
  | 'settings';

export type LrDeadlineMode = 'CALENDAR_DAYS' | 'BUSINESS_DAYS';
export type LrSeverity = 'LIGHT' | 'SERIOUS' | 'VERY_SERIOUS';
export type LrSanctionKind =
  | 'WARNING'
  | 'REPRIMAND'
  | 'SUSPENSION'
  | 'FINANCIAL'
  | 'TERMINATION'
  | 'OTHER';

/** Prazos legais a null = ainda por configurar (validar com jurista). */
export interface LrSettings {
  id: string;
  unionModuleEnabled: boolean;
  anonymousChannelEnabled: boolean;
  deadlineMode: LrDeadlineMode;
  reminderDaysBeforeDue: number;
  aggregateMinGroupSize: number;
  preliminaryAnalysisDays: number | null;
  chargeResponseDays: number | null;
  decisionDays: number | null;
  appealDays: number | null;
  prescriptionDays: number | null;
  recidivismRelevanceMonths: number | null;
  complaintAckDays: number | null;
  complaintConclusionDays: number | null;
  retentionMonths: number | null;
}

export type LrSettingsPatch = Partial<Omit<LrSettings, 'id'>>;

export interface LrInfractionType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  severity: LrSeverity;
  prescriptionDays: number | null;
  legalBasis: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface LrSanctionType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  kind: LrSanctionKind;
  maxDurationDays: number | null;
  relevanceMonths: number | null;
  generatesPayrollProposal: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface CreateInfractionBody {
  code: string;
  name: string;
  description?: string;
  severity: LrSeverity;
  prescriptionDays?: number;
  legalBasis?: string;
}

export interface CreateSanctionBody {
  code: string;
  name: string;
  description?: string;
  kind: LrSanctionKind;
  maxDurationDays?: number;
  relevanceMonths?: number;
  generatesPayrollProposal: boolean;
}

// ── 11.3 Ocorrências ──
export type LrOccurrenceStatus =
  | 'REPORTED'
  | 'TRIAGE'
  | 'MONITORING'
  | 'FORWARDED'
  | 'RESOLVED'
  | 'CLOSED'
  | 'VOIDED';
export type LrTriageDecision =
  | 'RECORD_ONLY'
  | 'FOLLOW_UP'
  | 'CONFLICT'
  | 'DISCIPLINARY'
  | 'COMPLAINT'
  | 'SAFETY';
export type LrParticipantKind = 'INVOLVED' | 'WITNESS' | 'AFFECTED';

export interface LrOccurrenceType {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  sortOrder: number;
}

/** Linha de lista/kanban/fila: sem descrição nem participantes (minimização). */
export interface LrOccurrenceSummary {
  id: string;
  reference: string;
  type: { name: string; code: string };
  status: LrOccurrenceStatus;
  severity: LrSeverity;
  occurredAt: string;
  location: string | null;
  departmentId: number | null;
  createdAt: string;
}

export interface LrOccurrenceList {
  data: LrOccurrenceSummary[];
  total: number;
  page: number;
  limit: number;
}

export type LrOccurrenceBoard = Record<
  LrOccurrenceStatus,
  LrOccurrenceSummary[]
>;

export interface LrOccurrenceParticipant {
  id: string;
  kind: LrParticipantKind;
  userId: number | null;
  externalName: string | null;
  /** Só vem para quem vê o tratamento interno. */
  statement?: string | null;
  informedAt: string | null;
}

export interface LrOccurrenceFollowUp {
  id: string;
  action: string;
  responsibleId: number | null;
  dueDate: string | null;
  doneAt: string | null;
  outcome: string | null;
}

export interface LrOccurrenceLink {
  id: string;
  targetType: string;
  targetId: string;
  note: string | null;
}

export interface LrOccurrenceDetail {
  id: string;
  reference: string;
  type: { name: string; code: string };
  status: LrOccurrenceStatus;
  severity: LrSeverity;
  occurredAt: string;
  location: string | null;
  departmentId: number | null;
  description: string;
  reportedById: number;
  triageDecision: LrTriageDecision | null;
  triagedAt: string | null;
  resolvedAt: string | null;
  voidReason: string | null;
  createdAt: string;
  participants: LrOccurrenceParticipant[];
  links: LrOccurrenceLink[];
  /** Só para quem vê o tratamento interno (responsável do caso). */
  triageNotes?: string | null;
  resolutionNotes?: string | null;
  followUps?: LrOccurrenceFollowUp[];
}

export interface LrTimelineEvent {
  at: string;
  kind: string;
  label: string;
}

export interface LrCountByLabel {
  label: string;
  count: number;
}

export interface LrOccurrenceKpis {
  monthCount: number;
  total: number;
  avgResolutionHours: number | null;
  forwardedToDisciplinaryPct: number;
  byType: LrCountByLabel[];
  byDepartment: LrCountByLabel[];
}

export interface LrOccurrenceFilters {
  status?: LrOccurrenceStatus;
  typeId?: string;
  severity?: LrSeverity;
  page?: number;
}

export interface CreateOccurrenceBody {
  typeId: string;
  occurredAt: string;
  location?: string;
  severity: LrSeverity;
  description: string;
  participants?: {
    kind: LrParticipantKind;
    userId?: number;
    externalName?: string;
  }[];
}

export interface TriageBody {
  decision: LrTriageDecision;
  notes: string;
  severity?: LrSeverity;
}

export interface CreateFollowUpBody {
  action: string;
  responsibleId?: number;
  dueDate?: string;
}
