// components/compliance/types.ts
// Tipos do módulo 17 — Conformidade, Auditoria e Governação. Espelham as respostas dos
// controllers em src/compliance/ (backend) e os modelos de Auditoria já existentes.

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export type ComplianceTabId =
  | 'overview'
  | 'my'
  | 'obligations'
  | 'policies'
  | 'labor-law'
  | 'privacy'
  | 'consents'
  | 'audits'
  | 'audit-trail'
  | 'risks'
  | 'retention'
  | 'incidents';

// ─── Painel ───────────────────────────────────────────────────────────────

export interface ComplianceSummary {
  obligations: { overdue: number; dueNext30Days: number; pending: number };
  policies: { published: number; pendingAcceptances: number; drafts: number };
  risks: {
    low: number;
    medium: number;
    high: number;
    critical: number;
    overdueReview: number;
  };
  incidents: {
    open: number;
    authorityPending: number;
    authorityOverdue: number;
    breachNotificationHours: number;
  };
  dataSubjectRequests: { open: number; overdue: number; responseDays: number };
  audits: {
    inProgress: number;
    openActions: number;
    overdueActions: number;
    criticalWithoutRisk: number;
  };
  retention: { marked: number; blocked: number; activeHolds: number };
}

export interface MyComplianceSummary {
  policiesPending: number;
  consentsPending: number;
}

export interface ComplianceSettings {
  id: string;
  requireEvidenceToFulfill: boolean;
  reminderDaysBeforeDue: number;
  dsrResponseDays: number;
  breachNotificationHours: number;
  retentionGraceDays: number;
}

// ─── 17.1 Obrigações ──────────────────────────────────────────────────────

export type ObligationCategory =
  'LABOR' | 'TAX' | 'PRIVACY' | 'SAFETY' | 'OTHER';
export type ObligationFrequency = 'ONCE' | 'MONTHLY' | 'QUARTERLY' | 'YEARLY';
export type ObligationStatus =
  'PENDING' | 'IN_PROGRESS' | 'FULFILLED' | 'OVERDUE';

export interface ObligationEvidence {
  id: string;
  title: string;
  url: string | null;
  note: string | null;
  createdAt: string;
}

export interface Obligation {
  id: string;
  title: string;
  description: string | null;
  category: ObligationCategory;
  legalSource: string | null;
  jurisdiction: string;
  frequency: ObligationFrequency;
  dueDate: string | null;
  status: ObligationStatus;
  ownerId: number | null;
  ownerName: string | null;
  lawItemId: string | null;
  fulfilledAt: string | null;
  _count?: { evidences: number };
  evidences?: ObligationEvidence[];
  lawItem?: { id: string; title: string; reference: string } | null;
}

export interface ObligationStats {
  pending: number;
  inProgress: number;
  fulfilled: number;
  overdue: number;
  dueNext30Days: number;
  total: number;
}

// ─── 17.2 Políticas ───────────────────────────────────────────────────────

export type PolicyCategory =
  'CODE_OF_CONDUCT' | 'PRIVACY' | 'SECURITY' | 'SAFETY' | 'HR' | 'OTHER';
export type PolicyStatus = 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'ARCHIVED';
export type PolicyVersionStatus =
  'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'SUPERSEDED';

export interface PolicyVersion {
  id: string;
  version: number;
  content: string;
  fileUrl: string | null;
  changeNote: string | null;
  status: PolicyVersionStatus;
  publishedAt: string | null;
}

export interface PolicyCoverage {
  audience: number;
  accepted: number;
  pending: number;
}

export interface Policy {
  id: string;
  title: string;
  description: string | null;
  category: PolicyCategory;
  status: PolicyStatus;
  requiresAcceptance: boolean;
  audienceDepartmentIds: number[];
  audienceRoles: string[];
  publishedVersion: number | null;
  coverage: PolicyCoverage | null;
  versions: Pick<PolicyVersion, 'id' | 'version' | 'status' | 'publishedAt'>[];
}

/** O que o formulário precisa para editar uma política (a lista e o detalhe servem os dois). */
export type PolicyFormSource = Pick<
  Policy,
  | 'id'
  | 'title'
  | 'description'
  | 'category'
  | 'requiresAcceptance'
  | 'audienceDepartmentIds'
  | 'audienceRoles'
>;

export interface PolicyDetail extends Omit<Policy, 'versions'> {
  versions: PolicyVersion[];
}

export interface PolicyAcceptanceRow {
  userId: number;
  fullName: string;
  department: string | null;
  acceptedAt: string | null;
}

export interface MyPolicy {
  id: string;
  title: string;
  description: string | null;
  category: PolicyCategory;
  requiresAcceptance: boolean;
  version: number | null;
  publishedAt: string | null;
  acceptedAt: string | null;
}

export interface MyPolicyDetail extends MyPolicy {
  content: string;
  fileUrl: string | null;
}

// ─── 17.3 Legislação laboral ──────────────────────────────────────────────

export type LawTopic =
  | 'VACATION'
  | 'WORKING_HOURS'
  | 'TERMINATION'
  | 'SALARY'
  | 'SAFETY'
  | 'CONTRACTS'
  | 'SOCIAL_SECURITY'
  | 'OTHER';
export type LawStatus = 'IN_FORCE' | 'REVOKED' | 'AMENDING';

export interface LawItem {
  id: string;
  title: string;
  reference: string;
  summary: string;
  jurisdiction: string;
  topic: LawTopic;
  effectiveFrom: string | null;
  status: LawStatus;
  linkedModule: string | null;
  sourceUrl: string | null;
  scope: 'GLOBAL' | 'TENANT';
  _count?: { obligations: number };
}

// ─── 17.4 Privacidade ─────────────────────────────────────────────────────

export type LegalBasis =
  'CONSENT' | 'CONTRACT' | 'LEGAL_OBLIGATION' | 'LEGITIMATE_INTEREST';

export interface PrivacyActivity {
  id: string;
  name: string;
  purpose: string;
  legalBasis: LegalBasis;
  dataCategories: string[];
  dataSubjects: string;
  recipients: string[];
  internationalTransfer: boolean;
  destinationCountry: string | null;
  transferSafeguards: string | null;
  retentionPeriod: string | null;
  securityMeasures: string | null;
  ownerId: number | null;
  active: boolean;
  lastReviewedAt: string | null;
}

export type DsrType =
  'ACCESS' | 'RECTIFICATION' | 'ERASURE' | 'PORTABILITY' | 'OBJECTION';
export type DsrStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';

export interface DataSubjectRequest {
  id: number;
  userId: number | null;
  requesterName: string;
  requesterEmail: string;
  type: DsrType;
  status: DsrStatus;
  details: string | null;
  requestedAt: string;
  dueAt: string;
  daysLeft: number | null;
  overdue: boolean;
}

export interface DsrStats {
  open: number;
  overdue: number;
  responseDays: number;
}

export interface ErasureCheck {
  blocked: boolean;
  linkedUser: boolean;
  holds: {
    id: string;
    reason: string;
    scope: 'TITULAR' | 'GLOBAL';
    activeUntil: string | null;
  }[];
  retentionRules: { id: string; name: string; retentionMonths: number }[];
}

// ─── 17.5 Consentimentos ──────────────────────────────────────────────────

export interface ConsentPurpose {
  id: string;
  code: string;
  title: string;
  description: string;
  required: boolean;
  active: boolean;
  textVersion: number;
  stats: { eligible: number; granted: number; revoked: number; rate: number };
}

export interface MyConsent {
  id: string;
  code: string;
  title: string;
  description: string;
  required: boolean;
  textVersion: number;
  granted: boolean;
  outdated: boolean;
  lastChangeAt: string | null;
}

export interface ConsentRecordRow {
  id: string;
  purposeId: string;
  userId: number;
  userName: string | null;
  action: 'GRANTED' | 'REVOKED';
  textVersion: number;
  channel: string | null;
  createdAt: string;
  purpose: { code: string; title: string };
}

// ─── 17.6 Auditorias de RH ────────────────────────────────────────────────

export interface HrAuditsOverview {
  inProgress: number;
  planned: number;
  awaitingCorrections: number;
  completed: number;
  dueNext30Days: number;
  openActions: number;
  overdueActions: number;
  criticalFindings: number;
  criticalWithoutRisk: number;
}

export interface AuditorAccess {
  id: number;
  fullName: string;
  email: string;
  active: boolean;
  accessExpiresAt: string | null;
  expired: boolean;
  temporary: boolean;
}

// ─── 17.8 Riscos ──────────────────────────────────────────────────────────

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type RiskStatus = 'IDENTIFIED' | 'MITIGATING' | 'ACCEPTED' | 'CLOSED';
export type RiskCategory =
  'LEGAL' | 'OPERATIONAL' | 'PRIVACY' | 'SECURITY' | 'REPUTATION' | 'OTHER';

export interface Risk {
  id: string;
  title: string;
  description: string | null;
  category: RiskCategory;
  probability: number;
  impact: number;
  score: number;
  level: RiskLevel;
  status: RiskStatus;
  ownerId: number | null;
  ownerName: string | null;
  mitigationPlan: string | null;
  reviewDueAt: string | null;
  sourceType: string | null;
  sourceId: string | null;
}

export interface RiskMatrix {
  cells: {
    probability: number;
    impact: number;
    score: number;
    level: RiskLevel;
    count: number;
  }[][];
  totals: {
    low: number;
    medium: number;
    high: number;
    critical: number;
    overdueReview: number;
  };
}

export interface RiskSuggestion {
  sourceType: string;
  sourceId: string;
  title: string;
  severity: RiskLevel;
  reference: string;
  detectedAt: string;
}

export interface RiskSuggestions {
  findings: RiskSuggestion[];
  incidents: RiskSuggestion[];
}

// ─── 17.9 Retenção ────────────────────────────────────────────────────────

export type RetentionTarget = 'DOCUMENT' | 'COMPANY_DOCUMENT';
export type RetentionAction = 'ARCHIVE' | 'DELETE';
export type CandidateStatus = 'MARKED' | 'EXECUTED' | 'RELEASED' | 'BLOCKED';

export interface RetentionRule {
  id: string;
  name: string;
  target: RetentionTarget;
  documentCategory: string | null;
  retentionMonths: number;
  legalBasis: string | null;
  action: RetentionAction;
  active: boolean;
  marked: number;
  blocked: number;
  executed: number;
}

export interface RetentionPreview {
  rule: {
    id: string;
    name: string;
    action: RetentionAction;
    retentionMonths: number;
  };
  cutoff: string;
  toMark: number;
  blockedByHold: number;
  globalHold: boolean;
  queue: Partial<Record<CandidateStatus, number>>;
  sample: { id: string; label: string; createdAt: string }[];
}

export interface RetentionCandidate {
  id: string;
  ruleId: string;
  target: RetentionTarget;
  targetId: string;
  status: CandidateStatus;
  label: string | null;
  markedAt: string;
  executeAfter: string;
  executedAt: string | null;
  blockedReason: string | null;
  rule: { name: string; action: RetentionAction };
}

export interface RetentionLog {
  id: string;
  phase: 'MARK' | 'EXECUTE';
  matched: number;
  marked: number;
  executed: number;
  blocked: number;
  triggeredBy: string;
  result: string;
  runAt: string;
  rule: { name: string } | null;
}

export interface LegalHold {
  id: string;
  reason: string;
  targetType: 'DOCUMENT' | 'COMPANY_DOCUMENT' | 'USER' | null;
  targetId: string | null;
  activeFrom: string;
  activeUntil: string | null;
  releasedAt: string | null;
  inForce: boolean;
}

// ─── 17.10 Incidentes ─────────────────────────────────────────────────────

export type IncidentStatus = 'OPEN' | 'IN_ANALYSIS' | 'MITIGATED' | 'CLOSED';
export type Severity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type ReportType = 'DATA_BREACH' | 'POLICY_BREACH' | 'FRAUD' | 'OTHER';

export interface IncidentAssessment {
  id: string;
  incidentId: number;
  personalDataBreach: boolean;
  authorityNotifyRequired: boolean;
  authorityNotifiedAt: string | null;
  authorityReference: string | null;
  subjectsNotifiedAt: string | null;
  correctiveActions: string | null;
}

export interface ComplianceIncident {
  id: number;
  code: string;
  title: string;
  category: string;
  severity: Severity;
  status: IncidentStatus;
  detectedAt: string;
  sourceLabel: string | null;
  assessment: IncidentAssessment | null;
  authorityDeadline: string | null;
  authorityOverdue: boolean;
}

export interface IncidentDetail {
  incident: {
    id: number;
    code: string;
    title: string;
    description: string | null;
    severity: Severity;
    status: IncidentStatus;
    detectedAt: string;
    resolution: string | null;
  };
  assessment: IncidentAssessment | null;
  breachNotificationHours: number;
  timeline: { id: number; action: string; at: string; by: string | null }[];
}
