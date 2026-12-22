// components/workforce-planning/types.ts
// Tipos do módulo 12 — Planeamento da Força de Trabalho. Espelham os modelos Prisma Wfp* e as
// respostas de src/workforce-planning/. Valores monetários e taxas (Prisma `Decimal`) chegam
// SEMPRE como string ("1234.50"): usar `num()` de ./format antes de fazer contas.

export type WfpTabId =
  | 'forecast'
  | 'headcount'
  | 'needs'
  | 'skills'
  | 'gaps'
  | 'budget'
  | 'succession'
  | 'scenarios'
  | 'productivity';

export type DecimalString = string;

export type WfpVersionStatus =
  | 'DRAFT'
  | 'IN_REVIEW'
  | 'VALIDATED'
  | 'APPROVED'
  | 'ACTIVE'
  | 'ARCHIVED'
  | 'REJECTED';
export type WfpHorizon = 'ANNUAL' | 'THREE_YEARS' | 'FIVE_YEARS';
export type WfpPeriodicity = 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
export type WfpForecastMethod = 'MANUAL' | 'RATIO' | 'TREND' | 'COMBINED';
export type WfpScopeType = 'COMPANY' | 'DEPARTMENT' | 'LOCATION' | 'FUNCTION';
export type WfpPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type WorkflowAction =
  | 'SUBMIT'
  | 'VALIDATE'
  | 'APPROVE'
  | 'REJECT'
  | 'RETURN'
  | 'ACTIVATE'
  | 'ARCHIVE';

export interface Page<T> {
  page: number;
  limit: number;
  total: number;
  rows: T[];
}

// ─── Definições ──────────────────────────────────────────────────────────

export interface WfpSettings {
  id: string;
  baseCurrency: string;
  fiscalYearStartMonth: number;
  timezone: string;
  defaultTurnoverPct: DecimalString;
  defaultAbsenteeismPct: DecimalString;
  defaultInflationPct: DecimalString;
  defaultSalaryAdjustPct: DecimalString;
  defaultPromotionPct: DecimalString;
  employerChargesPct: DecimalString | null;
  recruitmentCostPerHire: DecimalString;
  trainingCostPerHire: DecimalString;
  severanceMonthsPerYear: DecimalString;
  defaultHiringLeadDays: number;
  exchangeRates: Record<string, number> | null;
  weeklyHoursPerFte: number;
  partTimeFtePct: DecimalString;
  aggregateMinGroupSize: number;
  snapshotAutoEnabled: boolean;
  aiSummariesEnabled: boolean;
  employeeSeesSuccession: boolean;
}

export type WfpSettingsPatch = Partial<
  Omit<WfpSettings, 'id' | 'employerChargesPct' | 'exchangeRates'>
> & {
  employerChargesPct?: number | null;
  exchangeRates?: Record<string, number>;
};

// ─── Headcount (12.2) ────────────────────────────────────────────────────

export type HeadcountGroupBy =
  | 'department'
  | 'position'
  | 'contract'
  | 'location'
  | 'costCenter'
  | 'gender'
  | 'age';

export interface HeadcountRow {
  key: string;
  label: string;
  count: number | null;
  fte?: number;
  suppressed?: true;
}

export interface HeadcountCurrent {
  groupBy: HeadcountGroupBy;
  total: number;
  fte: number;
  rows: HeadcountRow[];
}

export interface ApprovedVsRealRow {
  departmentId: number | null;
  department: string;
  approved: number;
  occupied: number;
  fte: number;
  openVacancies: number;
  pipeline: number;
  delta: number;
  state: 'NO_BASELINE' | 'SURPLUS' | 'DEFICIT' | 'BALANCED';
}

export interface HeadcountKpis {
  headcount: number;
  fte: number;
  occupancyPct: number | null;
  openVacancies: number;
  turnoverPct12m: number;
  avgTenureYears: number;
}

export interface HeadcountMovements {
  from: string;
  to: string;
  hires: number;
  exits: number;
  transfers: number;
  promotions: number;
  avgTenureYears: number;
  turnoverPct: number;
}

export interface HeadcountSnapshot {
  id: string;
  period: string;
  scopeKey: string;
  departmentId: number | null;
  headcount: number;
  fte: DecimalString;
  hires: number;
  exits: number;
}

export interface HeadcountCheck {
  approved: number;
  occupied: number;
  pipeline: number;
  requested: number;
  projected: number;
  exceeds: boolean;
  hasApprovedException: boolean;
  requiresException: boolean;
}

export type ExceptionStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface HeadcountException {
  id: string;
  departmentId: number | null;
  positionId: number | null;
  requisitionId: string | null;
  quantity: number;
  justification: string;
  status: ExceptionStatus;
  createdAt: string;
  decisionNote: string | null;
}

// ─── Planos (12.1) ───────────────────────────────────────────────────────

export interface StrategicObjective {
  title: string;
  description?: string;
  owner?: string;
}

export interface WfpVersionSummary {
  id: string;
  version: number;
  status: WfpVersionStatus;
  label: string | null;
  updatedAt: string;
}

export interface WfpPlan {
  id: string;
  code: string;
  name: string;
  horizon: WfpHorizon;
  periodicity: WfpPeriodicity;
  scopeType: WfpScopeType;
  scopeDepartmentId: number | null;
  scopeValue: string | null;
  currency: string;
  fiscalYear: number;
  method: WfpForecastMethod;
  strategicObjectives: StrategicObjective[] | null;
  description: string | null;
  versions: WfpVersionSummary[];
  latestVersion: WfpVersionSummary | null;
  activeVersion: WfpVersionSummary | null;
}

export interface ForecastFactors {
  growthPct?: number;
  turnoverPct?: number;
  retirements?: number;
  absenteeismPct?: number;
  newUnits?: { period: string; headcount: number }[];
  sourcing?: { period: string; headcount: number }[];
  seasonality?: number[];
}

export interface RatioConfig {
  currentVolume: number;
  volumeGrowthPct: number;
  volumePerEmployee: number;
}

export interface PositionPlanLine {
  id?: string;
  departmentId: number | null;
  positionId: number | null;
  period: string;
  currentHeadcount: number;
  plannedHeadcount: number;
  plannedFte?: DecimalString | null;
  notes?: string | null;
}

export type MovementType = 'HIRE' | 'EXIT' | 'TRANSFER' | 'PROMOTION';

export interface MovementLine {
  id?: string;
  departmentId: number | null;
  positionId: number | null;
  period: string;
  type: MovementType;
  quantity: number;
  reason?: string | null;
}

export interface ApprovalEntry {
  id: string;
  decision: string;
  role: string | null;
  comment: string | null;
  userId: number;
  createdAt: string;
}

export interface PlanVersionDetail {
  version: {
    id: string;
    planId: string;
    version: number;
    status: WfpVersionStatus;
    label: string | null;
    factors: ForecastFactors | null;
    ratioConfig: RatioConfig | null;
    notes: string | null;
    restoredFrom: number | null;
    plan: WfpPlan;
  };
  periods: string[];
  positions: PositionPlanLine[];
  movements: MovementLine[];
  totals: {
    period: string;
    planned: number;
    current: number;
    hires: number;
    exits: number;
  }[];
  approvals: ApprovalEntry[];
  editable: boolean;
  kpis: {
    currentHeadcount: number;
    endPlanned: number;
    netVariation: number;
    expectedTurnoverPct: number;
  };
}

export interface PlanCompare {
  a: {
    id: string;
    version: number;
    status: WfpVersionStatus;
    kpis: PlanVersionDetail['kpis'];
  };
  b: {
    id: string;
    version: number;
    status: WfpVersionStatus;
    kpis: PlanVersionDetail['kpis'];
  };
  diffs: {
    departmentId: number | null;
    positionId: number | null;
    period: string;
    plannedA: number;
    plannedB: number;
    delta: number;
  }[];
}

export interface PlanVsActual {
  rows: {
    period: string;
    planned: number;
    actual: number | null;
    delta: number | null;
  }[];
}

export interface CreatePlanBody {
  name: string;
  horizon?: WfpHorizon;
  periodicity?: WfpPeriodicity;
  scopeType?: WfpScopeType;
  scopeDepartmentId?: number;
  fiscalYear: number;
  method?: WfpForecastMethod;
  strategicObjectives?: StrategicObjective[];
  description?: string;
}

// ─── Necessidades (12.3) ─────────────────────────────────────────────────

export type NeedStatus =
  | 'DRAFT'
  | 'PROPOSED'
  | 'IN_REVIEW'
  | 'APPROVED'
  | 'CONVERTED'
  | 'REJECTED'
  | 'CANCELLED';
export type NeedReason = 'REPLACEMENT' | 'GROWTH' | 'NEW_SKILL' | 'PROJECT';
export type NeedOrigin = 'MANAGER' | 'PLAN' | 'EXIT_FORECAST' | 'SKILL_GAP';
export type NeedAlternative =
  | 'HIRE'
  | 'INTERNAL_TRAINING'
  | 'INTERNAL_MOBILITY'
  | 'OUTSOURCING'
  | 'AUTOMATION';
export type NeedAction =
  'SUBMIT' | 'REVIEW' | 'APPROVE' | 'REJECT' | 'CANCEL' | 'REOPEN';

export interface HiringNeed {
  id: string;
  code: string;
  planVersionId: string | null;
  departmentId: number | null;
  department: string | null;
  positionId: number | null;
  title: string;
  quantity: number;
  neededBy: string;
  openBy: string;
  reason: NeedReason;
  origin: NeedOrigin;
  priority: WfpPriority;
  contractType: string | null;
  salaryMin: DecimalString | null;
  salaryMax: DecimalString | null;
  estimatedCost: DecimalString | null;
  status: NeedStatus;
  alternative: NeedAlternative;
  alternativeNotes: string | null;
  justification: string | null;
  requisitionId: string | null;
  requisition: {
    id: string;
    code: string;
    status: string;
    filled: number;
  } | null;
}

export interface NeedKpis {
  open: number;
  approved: number;
  converted: number;
  fulfilmentPct: number | null;
  estimatedCost: DecimalString;
}

export interface NeedsConsolidated {
  groups: {
    departmentId: number | null;
    department: string;
    title: string;
    quantity: number;
    cost: DecimalString;
    maxPriority: WfpPriority;
  }[];
  calendar: {
    id: string;
    code: string;
    title: string;
    quantity: number;
    status: NeedStatus;
    priority: WfpPriority;
    departmentId: number | null;
    neededBy: string;
    openBy: string;
  }[];
  leadDays: number;
}

export interface CreateNeedBody {
  departmentId?: number;
  title: string;
  quantity: number;
  neededBy: string;
  reason: NeedReason;
  priority?: WfpPriority;
  salaryMin?: number;
  salaryMax?: number;
  alternative?: NeedAlternative;
  alternativeNotes?: string;
  justification?: string;
  planVersionId?: string;
}

// ─── Competências (12.4) / Lacunas (12.5) ────────────────────────────────

export type SkillTrend = 'CRITICAL' | 'EMERGING' | 'DECLINING' | 'STABLE';
export type SkillStrategy =
  'HIRE' | 'TRAIN' | 'MOBILITY' | 'MENTORING' | 'EXTERNAL_PARTNER';
export type SkillScope = 'POSITION' | 'DEPARTMENT' | 'INITIATIVE';

export interface SkillRequirement {
  id: string;
  competencyId: number;
  scope: SkillScope;
  positionId: number | null;
  departmentId: number | null;
  initiative: string | null;
  requiredLevel: number;
  requiredCount: number;
  horizonDate: string;
  trend: SkillTrend;
  strategy: SkillStrategy | null;
  strategicImpact: number;
  acquisitionHard: number;
  notes: string | null;
  priorityScore: number;
  competency: {
    id: number;
    name: string;
    category: string;
    isCritical: boolean;
    scaleMax: number;
  } | null;
  position: string | null;
  department: string | null;
}

export interface SkillsOverview {
  requirements: number;
  criticalMapped: number;
  emerging: number;
  declining: number;
  plannedCoveragePct: number | null;
  byHorizon: Record<'H6' | 'H12' | 'H24' | 'H24P', number>;
  topPriorities: {
    id: string;
    competency: string;
    priorityScore: number;
    trend: SkillTrend;
  }[];
}

export interface CompetencyOption {
  id: number;
  name: string;
  category?: string;
  scaleMax?: number;
}

export interface GapAnalysisSummary {
  items: number;
  deficits: number;
  criticalCoveragePct: number | null;
  openCriticalGaps: number;
}

export interface GapAnalysisRow {
  id: string;
  name: string;
  departmentId: number | null;
  createdAt: string;
  summary: GapAnalysisSummary | null;
}

export type GapStatus = 'OPEN' | 'IN_PROGRESS' | 'CLOSED' | 'DISCARDED';
export type GapState = 'DEFICIT' | 'BALANCED' | 'SURPLUS';

export interface GapItem {
  id: string;
  competencyId: number;
  competency: string;
  departmentId: number | null;
  department: string;
  position: string | null;
  requiredLevel: number;
  requiredCount: number;
  availableCount: number;
  gap: number;
  coveragePct: number;
  state: GapState;
  isCritical: boolean;
  severity: WfpPriority;
  strategy: SkillStrategy | null;
  estimatedCost: DecimalString | null;
  status: GapStatus;
  dueDate: string | null;
}

export interface GapAnalysisDetail {
  analysis: GapAnalysisRow;
  items: GapItem[];
  ranking: GapItem[];
  matrix: { competency: string; byDepartment: Record<string, number> }[];
  investment: DecimalString;
}

export type SuggestionKind = 'TRAINING' | 'PDI_ACTION' | 'HIRING' | 'MENTORING';
export type SuggestionStatus = 'PENDING' | 'ACCEPTED' | 'DISMISSED';

export interface WfpSuggestion {
  id: string;
  gapItemId: string | null;
  kind: SuggestionKind;
  title: string;
  detail: string | null;
  status: SuggestionStatus;
  createdAt: string;
}

export interface GapPeople {
  requiredLevel: number;
  people: { userId: number; fullName: string; currentLevel: number }[];
}

// ─── Orçamento (12.6) ────────────────────────────────────────────────────

export type BudgetCategory =
  | 'BASE_SALARY'
  | 'ALLOWANCES'
  | 'OVERTIME'
  | 'BONUS'
  | 'SOCIAL_CHARGES'
  | 'BENEFITS'
  | 'TRAINING'
  | 'RECRUITMENT'
  | 'HEALTH_SAFETY'
  | 'SEVERANCE'
  | 'OTHER';

export interface BudgetRow {
  id: string;
  code: string;
  rootId: string;
  version: number;
  name: string;
  fiscalYear: number;
  currency: string;
  status: WfpVersionStatus;
  isForecast: boolean;
  total: DecimalString;
}

export interface BudgetLine {
  id: string;
  departmentId: number | null;
  category: BudgetCategory;
  month: number;
  amount: DecimalString;
  source: string;
  note: string | null;
}

export interface CostAssumption {
  id: string;
  key: string;
  value: DecimalString;
  note: string | null;
}

export interface BudgetDetail {
  budget: BudgetRow & { planVersionId: string | null; notes: string | null };
  displayCurrency: string;
  lines: BudgetLine[];
  assumptions: CostAssumption[];
  approvals: ApprovalEntry[];
  editable: boolean;
  totals: {
    total: DecimalString;
    byMonth: DecimalString[];
    byCategory: Record<string, DecimalString>;
    byDepartment: Record<string, DecimalString>;
  };
  kpis: { totalCost: DecimalString; avgCostPerEmployee: DecimalString | null };
}

export interface BudgetVsActual {
  rows: {
    period: string;
    planned: DecimalString;
    actual: DecimalString | null;
    variance: DecimalString | null;
    variancePct: number | null;
    exceeded: boolean;
  }[];
  consumedPct: number | null;
  deviation: DecimalString;
  deviationPct: number | null;
}

export interface BudgetCompare {
  a: {
    id: string;
    version: number;
    status: WfpVersionStatus;
    total: DecimalString;
  };
  b: {
    id: string;
    version: number;
    status: WfpVersionStatus;
    total: DecimalString;
  };
  delta: DecimalString;
  byCategory: {
    category: string;
    a: DecimalString;
    b: DecimalString;
    delta: DecimalString;
  }[];
}

export interface CsvExport {
  filename: string;
  content: string;
}

// ─── Sucessão (12.7) ─────────────────────────────────────────────────────

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface CriticalPositionRow {
  id: number;
  positionId: number;
  position: string;
  departmentId: number | null;
  department: string | null;
  businessImpact: RiskLevel;
  exitRisk: RiskLevel;
  replacementTime: string;
  expectedExitDate: string | null;
  keyPersonRisk: boolean;
  minSuccessorsRequired: number;
  successors: number;
  readyNow: number;
  readySoon: number;
  expiredReadiness: number;
  exitSoon: boolean;
  noSuccessor: boolean;
  noReadySuccessor: boolean;
  covered: boolean;
}

export interface SuccessionOverview {
  kpis: {
    criticalPositions: number;
    withReadySuccessorPct: number | null;
    coveragePct: number | null;
    avgRisk: number | null;
    internalPromotionRatePct: number | null;
  };
  positions: CriticalPositionRow[];
}

export interface SuccessionPipeline {
  position: { id: number; name: string; departmentId: number | null };
  businessImpact: RiskLevel;
  exitRisk: RiskLevel;
  expectedExitDate: string | null;
  minSuccessorsRequired: number;
  successors: {
    id: number;
    userId: number;
    fullName: string;
    readiness: string;
    priority: string;
    matchScore: number | null;
    available: boolean;
  }[];
  contingency: {
    actions: string;
    knowledgeTransfer: string | null;
    interimUserId: number | null;
  } | null;
}

export interface NineBoxCell {
  performance: string;
  potential: string;
  count: number | null;
  suppressed?: true;
}

export interface SuccessionAlerts {
  noSuccessor: { id: number; position: string }[];
  noReadySuccessor: { id: number; position: string }[];
  expiredReadiness: { id: number; position: string }[];
  exitSoon: { id: number; position: string }[];
}

// ─── Cenários (12.8) ─────────────────────────────────────────────────────

export type ScenarioType =
  | 'BASELINE'
  | 'EXPANSION'
  | 'REDUCTION'
  | 'REORGANIZATION'
  | 'AUTOMATION'
  | 'OPTIMISTIC'
  | 'PESSIMISTIC'
  | 'CUSTOM';
export type ScenarioStatus =
  'DRAFT' | 'COMPUTING' | 'COMPUTED' | 'CHOSEN' | 'PROMOTED' | 'ARCHIVED';

export interface ScenarioSummary {
  computedAt: string;
  totalPersonnelCost: DecimalString;
  totalImplementationCost: DecimalString;
  totalCost: DecimalString;
  baselineTotalCost: DecimalString;
  savingOrInvestment: DecimalString;
  startHeadcount: number;
  endHeadcount: number;
  headcountVariation: number;
  endFte: number;
  criticalGapsOpen: number | null;
  reorg: { departmentId: number; delta: number }[];
  sensitivity: {
    key: string;
    deltaPct: number;
    totalCost: DecimalString;
    variationPct: number | null;
  }[];
  sourcePayrollPeriod: string | null;
}

export interface ScenarioRow {
  id: string;
  code: string;
  rootId: string;
  version: number;
  name: string;
  type: ScenarioType;
  status: ScenarioStatus;
  restricted: boolean;
  startPeriod: string;
  horizonMonths: number;
  summary: ScenarioSummary | null;
}

export interface ScenarioAssumptionRow {
  id?: string;
  key: string;
  value: DecimalString;
  departmentId?: number | null;
  note?: string | null;
}

export interface ScenarioDetail {
  scenario: ScenarioRow & {
    description: string | null;
    allowedUserIds: number[];
    decisionNote: string | null;
    promotedPlanId: string | null;
  };
  assumptions: ScenarioAssumptionRow[];
  results: {
    period: string;
    headcount: DecimalString;
    fte: DecimalString;
    personnelCost: DecimalString;
    implementationCost: DecimalString;
  }[];
  approvals: ApprovalEntry[];
}

export interface ScenarioCompare {
  scenarios: {
    id: string;
    code: string;
    name: string;
    type: ScenarioType;
    status: ScenarioStatus;
    summary: ScenarioSummary | null;
    series: { period: string; headcount: number; cost: DecimalString }[];
  }[];
}

export interface WfpJob {
  id: string;
  status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
  progress: number;
  error: string | null;
}

export interface CreateScenarioBody {
  name: string;
  type: ScenarioType;
  description?: string;
  startPeriod: string;
  horizonMonths?: number;
  restricted?: boolean;
  allowedUserIds?: number[];
  assumptions?: { key: string; value: number }[];
}

// ─── Produtividade (12.9) ────────────────────────────────────────────────

export type MetricKind =
  'VOLUME' | 'REVENUE' | 'SERVICES' | 'PROJECTS' | 'QUALITY' | 'WORKLOAD';

export interface ProductivityMetric {
  id: string;
  name: string;
  kind: MetricKind;
  unit: string;
  departmentId: number | null;
  source: 'MANUAL' | 'CSV' | 'API';
  target: DecimalString | null;
  active: boolean;
  points: number;
}

export type ProductivityDashboard =
  | { configured: false; hint: string }
  | {
      configured: true;
      periods: string[];
      suppressed: boolean;
      metrics: {
        id: string;
        name: string;
        kind: MetricKind;
        unit: string;
        target: number | null;
        total: number;
        vsTargetPct: number | null;
        series: { period: string; value: number }[];
      }[];
      ratios: {
        resultPerFte: number | null;
        resultPerHour: number | null;
        revenuePerEmployee: number | null;
        personnelCostToRevenuePct: number | null;
        costPerUnit: number | null;
      } | null;
      factors: {
        headcount: number;
        fte: number;
        absenteeismPct: number | null;
        overtimeHours: number;
        workedHours: number;
        turnoverPct12m: number | null;
        avgTenureYears: number;
      };
      correlations: { metric: string; factor: string; r: number | null }[];
      disclaimer: string;
      utilization: {
        ratio: number | null;
        state: 'UNDERUSED' | 'BALANCED' | 'OVERLOADED' | null;
        capacityHours: number;
        workloadHours: number | null;
      };
    };

export interface ProductivityByDepartment {
  period: string;
  unit: string;
  rows: {
    departmentId: number | null;
    department: string;
    value: number;
    headcount: number | null;
    perFte: number | null;
    suppressed: boolean;
  }[];
}

// ─── Visão geral ─────────────────────────────────────────────────────────

export interface WfpOverview {
  headcount: HeadcountKpis | null;
  needs: NeedKpis | null;
  skills: SkillsOverview | null;
  succession: SuccessionOverview['kpis'] | null;
  plans: { approved: number | null };
  budget: {
    id: string;
    code: string;
    fiscalYear: number;
    total: DecimalString;
  } | null;
}

export interface DepartmentOption {
  id: number;
  name: string;
}

// ─── Exportação e resumos com IA ─────────────────────────────────────────

export type ReportKind = 'headcount' | 'plan' | 'budget' | 'scenario' | 'gaps';

export interface AiSummary {
  available: boolean;
  message?: string;
  summary?: string;
  highlights?: string[];
  risks?: string[];
  questions?: string[];
  source?: string;
}
