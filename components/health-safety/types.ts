// components/health-safety/types.ts
// Tipos da API do módulo 10 — Saúde, Segurança e Bem-estar (backend: src/health-safety/).
// Decimal chega SEMPRE como string («12.50»); datas como ISO UTC.

export type HsTabId =
  | 'occupational'
  | 'exams'
  | 'safety'
  | 'incidents'
  | 'risks'
  | 'ppe'
  | 'training'
  | 'wellbeing'
  | 'indicators'
  | 'settings';

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export type HsFitness =
  'FIT' | 'FIT_WITH_RESTRICTIONS' | 'TEMP_UNFIT' | 'UNFIT';
export type HsExamKind =
  | 'ADMISSION'
  | 'PERIODIC'
  | 'RETURN_TO_WORK'
  | 'ROLE_CHANGE'
  | 'DISMISSAL'
  | 'RISK_SPECIFIC';
export type HsExamStatus = 'SCHEDULED' | 'DONE' | 'MISSED' | 'CANCELLED';
export type HsRiskCategory =
  | 'PHYSICAL'
  | 'CHEMICAL'
  | 'BIOLOGICAL'
  | 'ERGONOMIC'
  | 'PSYCHOSOCIAL'
  | 'MECHANICAL'
  | 'ELECTRICAL'
  | 'FIRE'
  | 'OTHER';
export type HsRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type HsControlHierarchy =
  'ELIMINATE' | 'SUBSTITUTE' | 'ENGINEERING' | 'ADMINISTRATIVE' | 'PPE';
export type HsActionStatus =
  'OPEN' | 'IN_PROGRESS' | 'DONE' | 'VERIFIED' | 'CANCELLED';
export type HsPolicyKind = 'POLICY' | 'PROCEDURE' | 'EMERGENCY_PLAN';
export type HsPolicyStatus = 'DRAFT' | 'IN_REVIEW' | 'PUBLISHED' | 'ARCHIVED';
export type HsInspectionStatus = 'PLANNED' | 'DONE' | 'CANCELLED';
export type HsIncidentKind =
  | 'LOST_TIME_ACCIDENT'
  | 'NO_LOST_TIME_ACCIDENT'
  | 'NEAR_MISS'
  | 'HAZARD'
  | 'SUSPECTED_OCCUPATIONAL_DISEASE'
  | 'COMMUTING_ACCIDENT';
export type HsIncidentStatus =
  | 'REPORTED'
  | 'UNDER_ANALYSIS'
  | 'INVESTIGATING'
  | 'ACTIONS_IN_PROGRESS'
  | 'CLOSED';
export type HsPersonRole = 'INJURED' | 'WITNESS' | 'INVOLVED';
export type HsPpeCategory =
  | 'HEAD'
  | 'EYES'
  | 'HEARING'
  | 'RESPIRATORY'
  | 'HANDS'
  | 'FEET'
  | 'FALL'
  | 'CLOTHING'
  | 'OTHER';
export type HsPpeAssignmentStatus = 'ACTIVE' | 'RETURNED' | 'REPLACED' | 'LOST';
export type HsWellbeingCategory =
  | 'PHYSICAL_ACTIVITY'
  | 'NUTRITION'
  | 'MENTAL_HEALTH'
  | 'STRESS'
  | 'ERGONOMICS'
  | 'PREVENTION'
  | 'FAMILY_SUPPORT';
export type HsTrainingStatus = 'VALID' | 'EXPIRING' | 'EXPIRED' | 'NEVER';
export type HsSemaphore = 'GREEN' | 'AMBER' | 'RED' | 'NONE';
export type HsStaffRole =
  'OCCUPATIONAL_DOCTOR' | 'SAFETY_TECHNICIAN' | 'COMMITTEE_MEMBER';

/** Funções efetivas do utilizador no módulo (GET /health-safety/settings/me). */
export interface HsProfile {
  userId: number;
  roleName: string;
  isAdmin: boolean;
  isReader: boolean;
  isAuditor: boolean;
  isManager: boolean;
  isDoctor: boolean;
  isTechnician: boolean;
  isCommittee: boolean;
}

export interface HsSettings {
  id: string;
  expiryAlertDays: number[];
  riskScaleSize: number;
  riskMediumFrom: number | null;
  riskHighFrom: number | null;
  riskCriticalFrom: number | null;
  estimatedHoursPerWorkerMonth: number | null;
  wellbeingMinGroupSize: number;
  blockUntrainedAssignment: boolean;
  policyApprovalProcessId: number | null;
  requireHealthConsent: boolean;
  retentionMonths: number | null;
  kpiTargets: Record<string, number> | null;
}

export type HsSettingsPatch = Partial<
  Omit<HsSettings, 'id' | 'kpiTargets'> & { kpiTargets: Record<string, number> }
>;

export interface HsStaff {
  id: string;
  userId: number;
  userName: string;
  role: HsStaffRole;
  isActive: boolean;
}

export interface HsProvider {
  id: string;
  name: string;
  kind: string;
  phone: string | null;
  email: string | null;
  contractEnd: string | null;
  isActive: boolean;
}

export interface HsNotifiableEntity {
  id: string;
  name: string;
  kind: string;
  deadlineHours: number | null;
  incidentKinds: HsIncidentKind[];
  isActive: boolean;
}

// ── 10.1 Saúde ocupacional ──
export type OccView = 'ALL' | 'FIT' | 'RESTRICTED' | 'UNFIT' | 'PENDING';
export type OccStatus = 'NONE' | 'OVERDUE' | 'EXPIRING' | 'OK';

export interface OccRow {
  userId: number;
  fullName: string;
  department: string | null;
  position: string | null;
  fitness: HsFitness | null;
  lastExamAt: string | null;
  validUntil: string | null;
  nextDueAt: string | null;
  genericRestrictions: string | null;
  restrictionsUntil: string | null;
  returnToWorkPending: boolean;
  status: OccStatus;
}

export interface OccKpis {
  fit: number;
  restricted: number;
  unfit: number;
  overdue: number;
  evaluationsMonth: number;
  pending: number;
}

export interface OccDetail {
  user: {
    id: number;
    fullName: string;
    department: string | null;
    position: string | null;
  };
  record: {
    fitness: HsFitness | null;
    lastExamAt: string | null;
    validUntil: string | null;
    genericRestrictions: string | null;
    returnToWorkPending: boolean;
  } | null;
  certificates: {
    id: string;
    seq: number;
    kind: HsExamKind;
    result: HsFitness;
    issuedAt: string;
    validUntil: string | null;
    genericRestrictions: string | null;
  }[];
  upcomingExams: {
    id: string;
    scheduledAt: string;
    location: string | null;
    examType: { name: string; kind: HsExamKind };
  }[];
  consent: 'NOT_REQUIRED' | 'GRANTED' | 'MISSING';
}

export interface Consultation {
  id: string;
  consultedAt: string;
  doctorId: number;
  referral: string | null;
  notes: string | null;
}

// ── 10.2 Exames ──
export interface ExamType {
  id: string;
  code: string;
  name: string;
  kind: HsExamKind;
  periodicityMonths: number | null;
  positionIds?: number[];
  riskCategories?: HsRiskCategory[];
  isActive: boolean;
}

export interface ExamRow {
  id: string;
  userId: number;
  fullName: string;
  department: string | null;
  examName: string;
  kind: HsExamKind;
  scheduledAt: string;
  location: string | null;
  status: HsExamStatus;
  fitness: HsFitness | null;
  validUntil: string | null;
  completedAt: string | null;
}

export interface ExamKpis {
  scheduledMonth: number;
  overdue: number;
  complianceRatePct: number | null;
  expiringNext: number;
}

export interface DueExam {
  userId: number;
  fullName: string;
  departmentId: number | null;
  examTypeId: string;
  examName: string;
  kind: HsExamKind;
  dueAt: string;
  overdue: boolean;
}

// ── 10.3 Segurança ──
export interface PolicyRow {
  id: string;
  code: string;
  title: string;
  kind: HsPolicyKind;
  category: string | null;
  status: HsPolicyStatus;
  currentVersion: number;
  publishedVersion: number | null;
  acknowledged: boolean;
  reviewDate: string | null;
}

export interface PolicyDetail extends PolicyRow {
  approval?: PolicyApproval | null;
  versions: {
    id: string;
    version: number;
    content: string;
    changeNote: string | null;
    publishedAt: string | null;
    fileId: string | null;
  }[];
}

export interface PolicyAckReport {
  version: number | null;
  applicable: number;
  acknowledged: number;
  ratePct: number | null;
  missing: { userId: number; fullName: string }[];
}

export interface InspectionRow {
  id: string;
  seq: number;
  title: string;
  location: string | null;
  plannedAt: string;
  performedAt: string | null;
  status: HsInspectionStatus;
  findingsTotal: number;
  findingsOpen: number;
}

export interface InspectionDetail extends InspectionRow {
  checklist: { item: string; ok: boolean | null; note: string | null }[] | null;
}

export interface ExternalTraining {
  id: string;
  userId: number;
  entityName: string;
  completedAt: string;
  validUntil: string | null;
  fileId: string | null;
  requirement: { name: string };
}

export interface SafetyKpis {
  doneMonth: number;
  plannedMonth: number;
  openFindings: number;
  findingActionsDone: number;
  findingActionsTotal: number;
}

export interface EmergencyEquipment {
  id: string;
  kind: string;
  location: string;
  reference: string | null;
  nextCheckAt: string | null;
  expiresAt: string | null;
  overdue: boolean;
  dueSoon: boolean;
}

export interface SafetyMeeting {
  id: string;
  heldAt: string;
  title: string;
  minutes: string;
  decisions: string | null;
}

// ── 10.4 Acidentes ──
export interface IncidentPerson {
  id: string;
  role: HsPersonRole;
  userId: number | null;
  externalName: string | null;
}

export interface IncidentSummary {
  id: string;
  seq: number;
  kind: HsIncidentKind;
  status: HsIncidentStatus;
  severity: HsRiskLevel;
  occurredAt: string;
  location: string | null;
  departmentId: number | null;
  description?: string;
  lostDays?: number;
  sickLeave?: 'NONE' | 'ON_LEAVE' | 'RETURNED';
  peopleCount?: number;
  photoFileIds?: string[];
  people?: IncidentPerson[];
}

export interface CorrectiveAction {
  id: string;
  title: string;
  description?: string | null;
  responsibleId: number;
  responsibleName?: string;
  dueAt: string;
  status: HsActionStatus;
  overdue?: boolean;
  evidenceNote?: string | null;
  effectivenessNote?: string | null;
}

export interface RootCause {
  id: string;
  level: 'IMMEDIATE' | 'ROOT';
  factor: 'HUMAN' | 'TECHNICAL' | 'ORGANIZATIONAL';
  description: string;
}

export interface IncidentDetail extends IncidentSummary {
  immediateMeasures?: string | null;
  equipment?: string | null;
  activity?: string | null;
  injuryNature?: string | null;
  bodyPart?: string | null;
  cost?: string | null;
  restrictionsNote?: string | null;
  photoCount: number;
  canManage: boolean;
  investigation: {
    id: string;
    responsibleId: number;
    method: 'FIVE_WHYS' | 'FISHBONE' | 'STRUCTURED';
    summary: string | null;
    dueAt: string | null;
    completedAt: string | null;
    causes: RootCause[];
  } | null;
  actions: CorrectiveAction[];
  notifications: {
    id: string;
    status: 'PENDING' | 'SENT' | 'ACKNOWLEDGED';
    dueAt: string | null;
    reference: string | null;
    entity: { name: string; kind: string };
  }[];
}

export interface IncidentKpis {
  month: number;
  withLeave: number;
  lostDays: number;
  nearMisses: number;
  actionsOverdue: number;
}

export interface IncidentBoardColumn {
  status: HsIncidentStatus;
  total: number;
  items: IncidentSummary[];
}

export interface TimelineEvent {
  at: string;
  label: string;
}

export interface PendingNotification {
  id: string;
  incidentId: string;
  incidentSeq: number;
  entity: string;
  dueAt: string | null;
  overdue: boolean;
  hoursLeft: number | null;
}

// ── 10.5 Riscos ──
export interface RiskRow {
  id: string;
  title: string;
  activity: string | null;
  location: string | null;
  departmentId: number | null;
  version: number;
  nextReviewAt: string | null;
  hazardCount: number;
  categories: HsRiskCategory[];
  maxInherent: HsRiskLevel | null;
  maxResidual: HsRiskLevel | null;
}

export interface RiskMeasure {
  id: string;
  hierarchy: HsControlHierarchy;
  description: string;
  status: HsActionStatus;
  dueAt: string | null;
}

export interface Hazard {
  id: string;
  description: string;
  category: HsRiskCategory;
  inherentScore: number;
  inherentLevel: HsRiskLevel;
  residualScore: number | null;
  residualLevel: HsRiskLevel | null;
  measures: RiskMeasure[];
}

export interface RiskDetail {
  id: string;
  title: string;
  version: number;
  hazards: Hazard[];
}

export interface RiskKpis {
  highOrCriticalOpen: number;
  measuresOverdue: number;
  assessmentsOverdue: number;
  residualReductionPct: number | null;
}

export interface HeatCell {
  departmentId: number | null;
  department: string;
  location: string | null;
  counts: Record<HsRiskLevel, number>;
}

// ── 10.6 EPI ──
export interface PpeType {
  id: string;
  code: string;
  name: string;
  category: HsPpeCategory;
  lifeMonths: number | null;
  positionIds?: number[];
  riskCategories?: HsRiskCategory[];
  isActive: boolean;
}

export interface PpeStock {
  id: string;
  typeId: string;
  location: string;
  quantity: number;
  minQuantity: number;
  belowMin: boolean;
  type: { name: string; code: string };
}

export interface PpeAssignment {
  id: string;
  userId: number;
  fullName: string;
  typeId: string;
  typeName: string;
  size: string | null;
  quantity: number;
  assignedAt: string;
  expiresAt: string | null;
  status: HsPpeAssignmentStatus;
  acknowledgedAt: string | null;
  expired: boolean;
}

export interface PpeKpis {
  compliancePct: number | null;
  toRenew: number;
  belowMinStock: number;
  monthCost: string;
}

export interface PpeMissing {
  data: {
    userId: number;
    fullName: string;
    required: number;
    held: number;
    missing: { typeId: string; name: string }[];
  }[];
  total: number;
}

export interface PpeMine {
  assignments: PpeAssignment[];
  required: {
    typeId: string;
    name: string;
    category: HsPpeCategory;
    held: boolean;
  }[];
}

// ── 10.7 Formação ──
export interface TrainingRequirement {
  id: string;
  name: string;
  courseId: number | null;
  trainingId: number | null;
  validityMonths: number | null;
  blocksAssignment: boolean;
  positionIds?: number[];
  riskCategories?: HsRiskCategory[];
  isActive: boolean;
}

export interface TrainingCell {
  requirementId: string;
  name: string;
  status: HsTrainingStatus;
  lastAt: string | null;
  validUntil: string | null;
  blocks: boolean;
}

export interface TrainingRow {
  userId: number;
  fullName: string;
  departmentId: number | null;
  cells: TrainingCell[];
  compliant: boolean;
}

export interface TrainingMatrix extends Paginated<TrainingRow> {
  requirements: { id: string; name: string }[];
}

export interface TrainingKpis {
  compliancePct: number | null;
  expiring30: number;
  withoutRequired: number;
  hoursPerWorker: number;
}

// ── 10.8 Bem-estar ──
export interface WellbeingProgram {
  id: string;
  title: string;
  category: HsWellbeingCategory;
  description: string | null;
  startsAt: string;
  endsAt: string | null;
  capacity: number | null;
  budget: string | null;
  location: string | null;
  online: boolean;
  isCampaign: boolean;
  status: 'PLANNED' | 'ACTIVE' | 'FINISHED' | 'CANCELLED';
  enrolled: number;
  myStatus: 'ENROLLED' | 'ATTENDED' | 'NO_SHOW' | 'CANCELLED' | null;
}

export interface WellbeingSurvey {
  id: string;
  title: string;
  status: 'DRAFT' | 'OPEN' | 'CLOSED';
  answered: boolean;
  responses?: number;
  questions: { id: string; text: string; scaleMax: number }[];
}

export type SurveyResults =
  | { sufficient: false; responses: number; minGroupSize: number }
  | {
      sufficient: true;
      responses: number;
      minGroupSize: number;
      index: number | null;
      questions: { id: string; text: string; score: number | null }[];
      byDepartment: {
        department: string;
        responses: number;
        index: number | null;
      }[];
    };

export interface WellbeingKpis {
  participationPct: number | null;
  wellbeingIndex: number | null;
  programsActive: number;
  satisfaction: number | null;
}

export interface SupportRequest {
  id: string;
  userId: number;
  status: 'OPEN' | 'IN_PROGRESS' | 'CLOSED';
  createdAt: string;
  message: string | null;
}

export interface WellbeingImpactRow {
  department: string;
  headcount: number;
  participationPct: number;
  absenceDaysPerPerson: number;
}

// ── 10.9 Indicadores ──
export interface IndicatorDashboard {
  period: { from: string; to: string };
  hours: { value: number; source: 'ATTENDANCE' | 'ESTIMATED' | 'NONE' };
  headcount: number;
  reactive: {
    accidentsTotal: number;
    lostTimeAccidents: number;
    lostDays: number;
    frequencyRate: number | null;
    severityRate: number | null;
    incidenceRate: number | null;
    cost: string;
  };
  preventive: {
    nearMisses: number;
    inspectionsDone: number;
    inspectionsPlanned: number;
    inspectionsCompletionPct: number | null;
    findingsClosedPct: number | null;
    actionsOnTimePct: number | null;
    trainingCompliancePct: number | null;
    examCompliancePct: number | null;
    ppeCompliancePct: number | null;
    policyAcceptancePct: number | null;
    criticalRisksControlledPct: number | null;
    wellbeingParticipationPct: number | null;
  };
  targets: Record<string, number>;
  semaphore: Record<string, HsSemaphore>;
}

export interface TrendPoint {
  period: string;
  lostTime: number;
  lostDays: number;
  nearMisses: number;
  frequencyRate: number | null;
}

export interface NamedCount {
  name: string;
  count: number;
}

export interface Breakdown {
  byKind: NamedCount[];
  byLocation: NamedCount[];
  byDepartment: NamedCount[];
  byBodyPart: NamedCount[];
  byCause: NamedCount[];
}

export interface PyramidLevel {
  level: string;
  count: number;
}

export interface KpiSnapshot {
  id: string;
  period: string;
  createdAt: string;
  closedById?: number | null;
}

// ── Integração (Onboarding) ──
export type ChecklistState = 'DONE' | 'SCHEDULED' | 'PENDING';

export interface OnboardingChecklistItem {
  kind: 'ADMISSION_EXAM' | 'PPE' | 'POLICY' | 'TRAINING';
  title: string;
  state: ChecklistState;
  tab: 'exams' | 'ppe' | 'safety' | 'training';
}

export interface MySafetySummary {
  fitness: {
    fitness: HsFitness | null;
    validUntil: string | null;
    genericRestrictions: string | null;
  } | null;
  upcomingExams: { id: string; scheduledAt: string; location: string | null }[];
  ppe: { missing: number; toAcknowledge: number };
  training: { required: number; attention: number };
  policiesToRead: number;
  recentIncidents: {
    id: string;
    seq: number;
    kind: HsIncidentKind;
    status: HsIncidentStatus;
    occurredAt: string;
  }[];
}

// ── Lacunas de ecrã ──
export interface ExamCalendarEntry {
  id: string;
  userId: number;
  fullName: string;
  date: string;
  label: string;
  location: string | null;
  justifiedAbsence: boolean;
  scope: 'ALL' | 'TEAM';
}

export interface PositionRiskProfile {
  positionId: number;
  riskCategories: HsRiskCategory[];
  examTypes: {
    id: string;
    name: string;
    kind: HsExamKind;
    periodicityMonths: number | null;
  }[];
  ppeTypes: { id: string; name: string; category: HsPpeCategory }[];
  trainingRequirements: {
    id: string;
    name: string;
    validityMonths: number | null;
  }[];
}

export interface RiskPostCheck {
  ok: boolean;
  blocking: boolean;
  missing: { requirementId: string; name: string; status: HsTrainingStatus }[];
}

// ── Planos de emergência ──
export type HsBrigadeRole = 'COORDINATOR' | 'FIRE' | 'FIRST_AID' | 'EVACUATION';
export type HsDrillStatus = 'PLANNED' | 'DONE' | 'CANCELLED';

export interface BrigadeMember {
  id: string;
  userId: number;
  fullName: string;
  role: HsBrigadeRole;
  isDeputy: boolean;
}

export interface AssemblyPoint {
  id: string;
  name: string;
  location: string;
  capacity: number | null;
  notes: string | null;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  kind: string | null;
}

export interface EmergencyDrill {
  id: string;
  title: string;
  scenario: string | null;
  location: string | null;
  plannedAt: string;
  durationMin: number;
  status: HsDrillStatus;
  eventId: number | null;
  performedAt: string | null;
  evacuationSeconds: number | null;
  expectedCount: number | null;
  presentCount: number | null;
  observations: string | null;
}

export interface EmergencyOverview {
  planId: string;
  canManage: boolean;
  brigade: BrigadeMember[];
  missingRoles: HsBrigadeRole[];
  points: AssemblyPoint[];
  contacts: EmergencyContact[];
  drills: EmergencyDrill[];
}

export interface PolicyApproval {
  instanceId: number;
  code: string | null;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'ON_HOLD';
}
