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
