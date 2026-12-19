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

// ── 11.2 Processos disciplinares ──
export type LrDisciplinaryStatus =
  | 'OPEN'
  | 'PRELIMINARY'
  | 'INSTRUCTION'
  | 'CHARGE_ISSUED'
  | 'DEFENSE'
  | 'DECISION'
  | 'DECIDED'
  | 'APPEAL'
  | 'CLOSED'
  | 'ARCHIVED'
  | 'VOIDED';
export type LrDisciplinaryOrigin =
  'MANAGER' | 'HR' | 'OCCURRENCE' | 'COMPLAINT';
export type LrPreliminaryOutcome = 'INSTRUCT' | 'ARCHIVE';
export type LrDiligenceKind = 'INTERVIEW' | 'WITNESS' | 'INSPECTION' | 'OTHER';
export type LrHearingStatus = 'SCHEDULED' | 'HELD' | 'CANCELLED';
export type LrDecisionOutcome = 'ARCHIVE' | 'SANCTION';
export type LrDeadlineKind =
  'PRELIMINARY' | 'CHARGE_RESPONSE' | 'DECISION' | 'APPEAL' | 'PRESCRIPTION';
export type LrDeadlineRisk =
  'DONE' | 'PAUSED' | 'OVERDUE' | 'AT_RISK' | 'ON_TRACK';
export type LrProposalStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED';
export type LrEvidenceSource = 'INSTRUCTION' | 'DEFENSE';

/** Linha de lista/fila: sem factos nem notas (minimização). */
export interface LrDisciplinarySummary {
  id: string;
  reference: string;
  status: LrDisciplinaryStatus;
  severity: LrSeverity;
  origin: LrDisciplinaryOrigin;
  employeeId: number;
  employeeName: string | null;
  departmentId: number | null;
  instructorId: number | null;
  createdAt: string;
}

export interface LrDisciplinaryList {
  data: LrDisciplinarySummary[];
  total: number;
  page: number;
  limit: number;
}

export interface LrDisciplinaryKpis {
  active: number;
  byPhase: Partial<Record<LrDisciplinaryStatus, number>>;
  averageDaysToConclude: number | null;
  deadlinesAtRisk: number;
  decisionsBySanction: LrCountByLabel[];
  appealRate: number | null;
}

export interface LrDisciplinaryFilters {
  status?: LrDisciplinaryStatus;
  page?: number;
}

export interface LrDiligence {
  id: string;
  kind: LrDiligenceKind;
  description: string;
  personName: string | null;
  performedAt: string;
}

export interface LrEvidence {
  id: string;
  source: LrEvidenceSource;
  name: string;
  description: string | null;
  fileUrl: string | null;
  fileId: string | null;
  mimeType: string | null;
  sha256: string | null;
  sharedWithParty: boolean;
  uploadedById: number;
  createdAt: string;
  voidedAt: string | null;
  voidReason: string | null;
}

export interface LrHearingParticipant {
  userId?: number;
  externalName?: string;
  role: string;
}

export interface LrHearing {
  id: string;
  scheduledAt: string;
  location: string | null;
  status: LrHearingStatus;
  minutes: string | null;
  participants: LrHearingParticipant[] | null;
  heldAt: string | null;
}

export interface LrOpinion {
  id: string;
  text: string;
  fileUrl: string | null;
  createdAt: string;
}

export interface LrSuspension {
  id: string;
  reason: string;
  startDate: string;
  endDate: string | null;
  status: LrProposalStatus;
  proposedById: number;
  decidedAt: string | null;
  endedAt: string | null;
}

/** Peças das fases seguintes (parte 2); aqui só o que a ficha precisa de mostrar. */
export interface LrCharge {
  id: string;
  factsText: string;
  violatedRules: string;
  issuedAt: string;
  deliveryMethod: LrChargeDeliveryMethod | null;
  deliveredAt: string | null;
  receiptProof: string | null;
  acknowledgedAt: string | null;
  responseDueAt: string | null;
}
export type LrChargeDeliveryMethod =
  'IN_PERSON' | 'EMAIL' | 'REGISTERED_MAIL' | 'PLATFORM';

export interface LrResponse {
  id: string;
  text: string;
  requestedEvidence: string | null;
  submittedAt: string;
}

export interface LrReport {
  id: string;
  findings: string;
  proposedOutcome: LrDecisionOutcome;
  proposedSanctionTypeId: string | null;
  submittedAt: string;
}

export interface LrDecision {
  id: string;
  outcome: LrDecisionOutcome;
  sanctionTypeId: string | null;
  sanctionName?: string | null;
  durationDays: number | null;
  justification: string;
  decidedAt: string;
  communicatedAt: string | null;
  appealDueAt: string | null;
}

export interface LrAppeal {
  id: string;
  grounds: string;
  status: 'FILED' | 'UPHELD' | 'REVERSED' | 'WITHDRAWN';
  filedAt: string;
  resolution: string | null;
  resolvedAt: string | null;
}

/**
 * Detalhe: quem tem a vista interna recebe tudo; o colaborador visado só o que lhe diz
 * respeito; o requerente apenas os factos. Por isso quase tudo é opcional.
 */
export interface LrDisciplinaryDetail extends LrDisciplinarySummary {
  factsSummary?: string;
  decisionMakerId?: number | null;
  infractionTypeId?: string | null;
  knowledgeAt?: string;
  prescriptionDate?: string | null;
  preliminaryOutcome?: LrPreliminaryOutcome | null;
  preliminaryNotes?: string | null;
  archiveReason?: string | null;
  voidReason?: string | null;
  charge?: LrCharge | null;
  response?: LrResponse | null;
  report?: LrReport | null;
  decision?: LrDecision | null;
  appeal?: LrAppeal | null;
  evidences?: LrEvidence[];
  diligences?: LrDiligence[];
  hearings?: LrHearing[];
  opinions?: LrOpinion[];
  suspensions?: LrSuspension[];
}

export interface LrDeadline {
  id: string;
  kind: LrDeadlineKind;
  dueAt: string;
  originalDueAt: string;
  pausedAt: string | null;
  pauseReason: string | null;
  extensionReason: string | null;
  doneAt: string | null;
  risk: LrDeadlineRisk;
}

export interface LrRecidivism {
  windowConfigured: boolean;
  previous: {
    reference: string;
    decidedAt: string;
    severity: LrSeverity;
    sanction: { name: string; kind: LrSanctionKind } | null;
    withinRelevance: boolean | null;
  }[];
}

export interface CreateDisciplinaryBody {
  employeeId: number;
  origin: LrDisciplinaryOrigin;
  originOccurrenceId?: string;
  infractionTypeId?: string;
  severity?: LrSeverity;
  factsSummary: string;
  knowledgeAt?: string;
}

export interface PreliminaryBody {
  outcome: LrPreliminaryOutcome;
  notes: string;
  infractionTypeId?: string;
  severity?: LrSeverity;
}

export interface CreateDiligenceBody {
  kind: LrDiligenceKind;
  description: string;
  personName?: string;
  performedAt: string;
}

export interface CreateEvidenceBody {
  name: string;
  description?: string;
  fileId?: string;
  fileUrl?: string;
  mimeType?: string;
  sha256?: string;
  sharedWithParty?: boolean;
}

export interface CreateHearingBody {
  scheduledAt: string;
  location?: string;
  participants?: LrHearingParticipant[];
}

export interface UpdateHearingBody {
  status?: LrHearingStatus;
  minutes?: string;
}

export interface ProposeSuspensionBody {
  reason: string;
  startDate: string;
  endDate?: string;
}

export interface LrUploadedFile {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  sha256?: string;
}

// ── 11.2 — Parte 2: nota de culpa, defesa, decisão, recurso, propostas e documentos ──
export type LrProposalTarget = 'PAYROLL' | 'ATTENDANCE';
export type LrAppealStatus = 'FILED' | 'UPHELD' | 'REVERSED' | 'WITHDRAWN';
export type LrDocumentKind = 'CHARGE' | 'MINUTES' | 'DECISION';

export interface LrProposal {
  id: string;
  target: LrProposalTarget;
  payload: {
    kind?: string;
    durationDays?: number | null;
    sanctionCode?: string;
  };
  effectiveFrom: string | null;
  effectiveTo: string | null;
  status: LrProposalStatus;
  note: string | null;
  createdAt: string;
}

export interface LrDisciplinaryDocument {
  id: string;
  kind: LrDocumentKind;
  hearingId: string | null;
  sha256: string;
  createdAt: string;
}

export interface IssueChargeBody {
  factsText: string;
  violatedRules: string;
}

export interface DeliverChargeBody {
  method: LrChargeDeliveryMethod;
  deliveredAt?: string;
  receiptProof?: string;
}

export interface SubmitResponseBody {
  text: string;
  requestedEvidence?: string;
}

export interface FinalReportBody {
  findings: string;
  proposedOutcome: LrDecisionOutcome;
  proposedSanctionTypeId?: string;
}

export interface DecideBody {
  outcome: LrDecisionOutcome;
  sanctionTypeId?: string;
  durationDays?: number;
  justification: string;
}

export interface ResolveAppealBody {
  status: Exclude<LrAppealStatus, 'FILED'>;
  resolution: string;
}

export interface ResolveProposalBody {
  proposalId: string;
  confirm: boolean;
  note?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
}
