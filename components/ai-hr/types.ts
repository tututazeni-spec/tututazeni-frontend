// components/ai-hr/types.ts
// Tipos do módulo 16 — IA aplicada ao RH. Espelham as respostas de src/ai-hr/ no backend.

export type AiHrTabId =
  | 'hr-assistant'
  | 'knowledge'
  | 'learning'
  | 'career'
  | 'documents'
  | 'recruitment'
  | 'skills'
  | 'sentiment'
  | 'performance'
  | 'workforce'
  | 'risk'
  | 'talent';

export type AssistantMode = 'ASK' | 'DRAFT' | 'SUMMARIZE' | 'TASKS';

export type AiSuggestionStatus =
  'PROPOSED' | 'ACCEPTED' | 'EDITED' | 'REJECTED' | 'EXPIRED';

export interface AiSuggestion {
  id: string;
  feature: string;
  kind: string;
  title: string;
  payload: Record<string, unknown>;
  rationale: string;
  /** 0–1 */
  confidence: number;
  dataCategories: string[];
  limitations: string | null;
  status: AiSuggestionStatus;
  createdAt: string;
}

export interface AssistantTool {
  name: string;
  description: string;
}

export interface AssistantKpis {
  windowDays: number;
  scope: 'organization' | 'self';
  conversations: number;
  assistedTasks: number;
  suggestionsAccepted: number;
  suggestionsDecided: number;
  estimatedMinutesSaved: number;
  satisfactionPct: number | null;
  ratedAnswers: number;
}

export interface AssistantOverview {
  enabled: boolean;
  killSwitch: boolean;
  canChat: boolean;
  canGovern: boolean;
  conversationRetentionDays: number;
  modes: AssistantMode[];
  tools: AssistantTool[];
  kpis: AssistantKpis;
}

export interface ConversationSummary {
  id: string;
  title: string | null;
  updatedAt: string;
  _count: { messages: number };
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources: string[] | null;
  helpful: boolean | null;
  createdAt: string;
}

export interface ConversationDetail {
  id: string;
  title: string | null;
  messages: ConversationMessage[];
}

export interface AssistantReply {
  id: string;
  role: 'assistant';
  content: string;
  sources: string[];
  confidence: number;
  createdAt: string;
}

export type AssistantChatResult =
  | {
      ok: true;
      conversationId: string;
      message: AssistantReply;
      action: AiSuggestion | null;
    }
  | { ok: false; status: string; message: string };

export interface AssistantChatBody {
  conversationId?: string;
  mode: AssistantMode;
  message: string;
}

// ─── 16.10 AI Knowledge Assistant ───────────────────────────────────────

export type KnowledgeSourceType = 'KNOWLEDGE_ARTICLE' | 'LIBRARY' | 'DOCUMENT';

export interface KnowledgeKpis {
  windowDays: number;
  scope: 'organization' | 'self';
  answered: number;
  unanswered: number;
  helpfulPct: number | null;
  ratedAnswers: number;
  ticketsAvoided: number;
  estimatedMinutesSaved: number;
}

export interface KnowledgeSourceFlag {
  type: KnowledgeSourceType;
  label: string;
  enabled: boolean;
}

export interface KnowledgeOverview {
  enabled: boolean;
  killSwitch: boolean;
  canUse: boolean;
  canGovern: boolean;
  sources: KnowledgeSourceFlag[];
  kpis: KnowledgeKpis;
}

export interface KnowledgeCitation {
  n: number;
  sourceType: KnowledgeSourceType;
  sourceId: string;
  sourceLabel: string;
  title: string;
  section: string | null;
  version: string | null;
  link: string;
  excerpt: string;
  outdated: boolean;
}

export interface KnowledgeReply {
  id: string;
  role: 'assistant';
  content: string;
  answered: boolean;
  confidence: number;
  citations: KnowledgeCitation[];
  createdAt: string;
}

export type KnowledgeAskResult =
  | { ok: true; conversationId: string; message: KnowledgeReply }
  | { ok: false; status: string; message: string };

export interface KnowledgeAskBody {
  conversationId?: string;
  question: string;
}

export interface KnowledgeSourceStats {
  type: KnowledgeSourceType;
  label: string;
  enabled: boolean;
  documents: number;
  chunks: number;
  lastIndexedAt: string | null;
}

export interface KnowledgeSourcesInfo {
  excludeKeywords: string[];
  sources: KnowledgeSourceStats[];
}

export interface KnowledgeGap {
  question: string;
  times: number;
  lastAskedAt: string | null;
}

export interface KnowledgeSyncStats {
  type: KnowledgeSourceType;
  scanned: number;
  indexed: number;
  unchanged: number;
  skipped: number;
  removed: number;
}

// ─── 16.11 AI Career Recommendations ────────────────────────────────────

export interface CareerPreferences {
  optedIn: boolean;
  optedInAt: string | null;
  shareWithManager: boolean;
  sharedAt: string | null;
}

export interface CareerKpis {
  ownRecommendations: number;
  suppressed?: boolean;
  minGroupSize?: number;
  optedIn?: number | null;
  employeesWithPath?: number;
  suggestionsAppliedToPdi?: number;
  internalMovementsLast90d?: number;
  satisfactionPercent?: number | null;
}

export interface CareerOverview {
  enabled: boolean;
  killSwitch: boolean;
  canUse: boolean;
  disclaimer: string;
  preferences: CareerPreferences;
  kpis: CareerKpis;
}

export interface CareerSkillGap {
  skillId: number;
  name: string;
  required: number;
  current: number;
  gap: number;
  mandatory: boolean;
}

export type CareerPathKind =
  'PLAN_TARGET' | 'PROGRESSION' | 'PATH_NEXT' | 'LATERAL';

export interface CareerAction {
  type: string;
  title: string;
  why: string;
  skillId?: number;
  courseId?: number;
  courseTitle?: string;
  months?: number;
}

export interface CareerPath {
  roleId: number;
  roleName: string;
  kind: CareerPathKind;
  readiness: number | null;
  estimatedMonths: number;
  minMonthsInRole: number | null;
  approvals: string[];
  summary: string;
  gaps: CareerSkillGap[];
  actions: CareerAction[];
}

export interface CareerPayload {
  generatedAt: string;
  aiAvailable: boolean;
  currentRole: { id: number; name: string } | null;
  monthsInRole: number;
  paths: CareerPath[];
}

export type CareerGenerateResult =
  | {
      ok: true;
      insufficientData: false;
      suggestionId: string;
      reused: boolean;
      aiAvailable: boolean;
      payload: CareerPayload;
      disclaimer: string;
    }
  | { ok: true; insufficientData: true; reason: string; disclaimer: string }
  | { ok: false; status: string; message: string };

export interface CareerLatest {
  suggestion: {
    id: string;
    status: AiSuggestionStatus;
    createdAt: string;
    expiresAt: string | null;
    appliedPlanId: number | null;
    payload: CareerPayload;
  } | null;
  disclaimer: string;
}

export interface CareerSimulation {
  role: { id: number; name: string };
  currentRole: { id: number; name: string } | null;
  directProgression: boolean;
  readiness: number | null;
  gaps: CareerSkillGap[];
  monthsInRole: number;
  minMonthsInRole: number | null;
  estimatedMonths: number;
  approvals: string[];
  disclaimer: string;
}

export interface CareerOpportunity {
  id: string;
  title: string;
  location: string | null;
  closingDate: string | null;
  match: { score: number; matchedSkills: string[]; missingSkills: string[] };
}

export interface CareerOpportunities {
  items: CareerOpportunity[];
  note: string;
  disclaimer: string;
}

export type CareerGuideAudience = 'EMPLOYEE' | 'MANAGER';

export interface CareerGuide {
  opening: string;
  questions: string[];
  talkingPoints: string[];
  nextSteps: string[];
}

export type CareerGuideResult =
  | { ok: true; guide: CareerGuide; disclaimer: string }
  | { ok: false; status: string; message: string };

export interface CareerAddToPdiBody {
  id: string;
  roleIds: number[];
  planId?: number;
  /** Índices das acções a adicionar; omitir = todas. */
  actionIndexes?: number[];
}

export interface CareerAddToPdiResult {
  planId: number;
  added: number;
  skipped: number;
}

export interface CareerTeamMember {
  userId: number;
  fullName: string;
  sharedAt: string | null;
}

export interface CareerSharedResult {
  suggestion: {
    id: string;
    status: string;
    createdAt: string;
    payload: CareerPayload;
  } | null;
  disclaimer: string;
}

export interface CareerRoleOption {
  id: number;
  name: string;
  department?: string | null;
  level?: number | null;
}

// ─── 16.9 AI Document Processing ────────────────────────────────────────

export type DocumentStatus = 'PENDING_REVIEW' | 'CONFIRMED' | 'REJECTED';

export interface DocumentTypeInfo {
  code: string;
  label: string;
  sensitive: boolean;
}

export interface DocumentKpis {
  windowDays: number;
  scope: 'organization' | 'self';
  processed: number;
  pending: number;
  confirmed: number;
  rejected: number;
  classifiedCorrectPct: number | null;
  fieldsCorrected: number;
  estimatedMinutesSaved: number;
}

export interface DocumentsOverview {
  enabled: boolean;
  killSwitch: boolean;
  canUse: boolean;
  canBatch: boolean;
  canReveal: boolean;
  canChooseSubject: boolean;
  disclaimer: string;
  uploadPurpose: string;
  batchMax: number;
  types: DocumentTypeInfo[];
  kpis: DocumentKpis;
}

export interface DocumentListItem {
  id: string;
  fileName: string;
  docType: string;
  docTypeLabel: string;
  sensitive: boolean;
  status: DocumentStatus;
  warnings: string[];
  subjectName: string | null;
  batchId: string | null;
  fieldCount: number;
  createdAt: string;
}

export interface DocumentField {
  id: string;
  key: string;
  label: string;
  kind: 'date' | 'text' | 'id' | 'number' | 'enum';
  value: string | null;
  confidence: number;
  source: 'RULE' | 'AI';
  masked: boolean;
  corrected: boolean;
  missing: boolean;
}

export interface DocumentWarning {
  code: string;
  label: string;
}

export interface DocumentDetail {
  id: string;
  fileName: string;
  mimeType: string;
  docType: string;
  docTypeLabel: string;
  docTypeConfidence: number;
  docTypeCorrectedTo: string | null;
  sensitive: boolean;
  status: DocumentStatus;
  usedAi: boolean;
  subject: { id: number; fullName: string } | null;
  warnings: DocumentWarning[];
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  fields: DocumentField[];
  canReveal: boolean;
  disclaimer: string;
}

export interface DocumentFile {
  fileName: string;
  mimeType: string;
  dataUrl: string;
}

export interface DocumentBatchItem {
  fileId: string;
  ok: boolean;
  extractionId?: string;
  error?: string;
}

export interface DocumentBatchResult {
  batchId: string;
  processed: number;
  failed: number;
  items: DocumentBatchItem[];
}

export interface DocumentConfirmBody {
  id: string;
  docType?: string;
  corrections: { fieldId: string; value: string }[];
}

// ─── 16.2 AI Recruitment ────────────────────────────────────────────────

export type RecruitmentGenerateKind =
  | 'VACANCY_DESCRIPTION'
  | 'ANNOUNCEMENT'
  | 'ELIMINATORY_QUESTIONS'
  | 'INTERVIEW_QUESTIONS'
  | 'SCORECARD';

export type RecruitmentMessagePurpose =
  'ACKNOWLEDGE' | 'INVITE_INTERVIEW' | 'NEXT_STEPS' | 'FEEDBACK_UNSUCCESSFUL';

export interface RecruitmentKpis {
  windowDays: number;
  processed: number;
  failed: number;
  overridden: number;
  agreementPct: number | null;
  avgScoreGap: number | null;
  estimatedMinutesSaved: number;
}

export interface BiasGroupRow {
  dimension: 'AGE_BAND' | 'NATIONALITY';
  group: string;
  n: number;
  avgScore: number;
  advanceRate: number;
  ratio: number | null;
  flagged: boolean;
}

export interface BiasStageRow {
  stage: string;
  n: number;
  avgScore: number;
  overrideRate: number;
}

export interface BiasFindings {
  groups: BiasGroupRow[];
  stages: BiasStageRow[];
  suppressedGroups: number;
  total: number;
}

export interface BiasReportView {
  id: string;
  createdAt: string;
  flagged: number;
  findings: BiasFindings;
}

export interface RecruitmentOverview {
  enabled: boolean;
  killSwitch: boolean;
  canUse: boolean;
  readOnly: boolean;
  disclaimer: string;
  candidateNotice: string;
  minGroupSize: number;
  kpis: RecruitmentKpis;
  lastBiasReport: BiasReportView | null;
}

export interface RecruitmentSuggestionView {
  id: string;
  kind: string;
  title: string;
  payload: Record<string, unknown>;
  rationale: string;
  confidence: number;
  limitations: string | null;
  status: AiSuggestionStatus;
  createdAt: string;
}

export type RecruitmentGenerateResult =
  | { ok: true; suggestion: RecruitmentSuggestionView }
  | { ok: false; status: string; message: string };

export type StageHint =
  'ADVANCE_REVIEW' | 'REVIEW' | 'LOW_FIT_REVIEW' | 'NO_SCORE';

export interface OrganizationItem {
  applicationId: string;
  candidate: { id: string; fullName: string };
  stage: string | null;
  score: number | null;
  hint: StageHint;
  suggestedStage: string | null;
  tags: string[];
}

export interface RecruitmentOrganization {
  items: OrganizationItem[];
  groups: string[][];
  note: string;
}

export interface DuplicateCandidate {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
}

export interface DuplicatePair {
  reasons: ('PHONE' | 'NAME')[];
  a: DuplicateCandidate;
  b: DuplicateCandidate;
}

// ─── 16.3 AI Learning Recommendations ───────────────────────────────────

export type LearningKind = 'COURSE' | 'EVENT' | 'LIBRARY';
export type LearningPriority = 'MANDATORY' | 'ROLE' | 'DEVELOPMENT';

export interface LearningKpis {
  ownRecommendations: number;
  suppressed?: boolean;
  minGroupSize?: number;
  employeesWithPlan?: number;
  recommendedCourses?: number;
  adoptionPercent?: number | null;
  gapsClosed?: number;
  satisfactionPercent?: number | null;
}

export interface LearningOverview {
  enabled: boolean;
  killSwitch: boolean;
  canUse: boolean;
  disclaimer: string;
  kpis: LearningKpis;
}

export interface LearningItem {
  key: string;
  kind: LearningKind;
  refId: string;
  title: string;
  category: string | null;
  priority: LearningPriority;
  reason: 'MANDATORY_PENDING' | 'ROLE_GAP' | 'TARGET_GAP';
  skills: string[];
  hours: number | null;
  deadline: string | null;
  startAt: string | null;
  enrolled: boolean;
  why: string;
  score: number;
}

export interface LearningTimelineStep {
  key: string;
  hours: number;
  startWeek: number;
  endWeek: number;
  dueDate: string | null;
  atRisk: boolean;
}

export interface LearningPayload {
  generatedAt: string;
  aiAvailable: boolean;
  currentRole: { id: number; name: string } | null;
  targetRole: { id: number; name: string } | null;
  gaps: CareerSkillGap[];
  summary: string;
  items: LearningItem[];
  timeline: {
    steps: LearningTimelineStep[];
    totalHours: number;
    totalWeeks: number;
    hoursPerWeek: number;
  };
  hidden: string[];
  missingThemes: string[];
}

export type LearningGenerateResult =
  | {
      ok: true;
      insufficientData: false;
      suggestionId: string;
      reused: boolean;
      aiAvailable: boolean;
      payload: LearningPayload;
      disclaimer: string;
    }
  | { ok: true; insufficientData: true; reason: string; disclaimer: string }
  | { ok: false; status: string; message: string };

export interface LearningLatest {
  suggestion: {
    id: string;
    status: AiSuggestionStatus;
    createdAt: string;
    expiresAt: string | null;
    payload: LearningPayload;
  } | null;
  disclaimer: string;
}

export interface LearningTeamMember {
  userId: number;
  fullName: string;
  lastGeneratedAt: string | null;
}

export interface LearningSupported {
  suggestion: {
    id: string;
    status: string;
    createdAt: string;
    payload: LearningPayload;
  } | null;
  disclaimer: string;
}

export interface LearningTeamNeed {
  skillId: number;
  name: string;
  people: number;
  percent: number;
  avgGap: number;
  catalogMissing: boolean;
}

export interface LearningTeamNeeds {
  suppressed: boolean;
  minGroupSize: number;
  population: number;
  withGaps: number;
  needs: LearningTeamNeed[];
  missingThemes: string[];
  scope: 'direct_reports' | 'organization' | 'department';
}

// ─── 16.5 AI Skills Intelligence ─────────────────────────────────────────

export type SkillEvidenceSource =
  'PROFILE' | 'ROLE' | 'TRAINING' | 'DOCUMENT' | 'TEXT';
export type SkillItemDecision = 'PENDING' | 'CONFIRMED' | 'DISMISSED';
export type SkillType =
  | 'TECHNICAL'
  | 'BEHAVIORAL'
  | 'LEADERSHIP'
  | 'LANGUAGE'
  | 'CERTIFICATION'
  | 'TOOL';

export interface SkillsKpis {
  ownAnalyses: number;
  suppressed?: boolean;
  minGroupSize?: number;
  employeesAnalysed?: number;
  skillsExtracted?: number;
  confirmationPercent?: number | null;
  catalogCoveragePercent?: number | null;
  emergingSkills?: number;
}

export interface SkillsOverview {
  enabled: boolean;
  killSwitch: boolean;
  canUse: boolean;
  canGovern: boolean;
  canSeeMap: boolean;
  searchVisibility: boolean;
  disclaimer: string;
  kpis: SkillsKpis;
}

export interface SkillInferenceItem {
  skillId: number;
  name: string;
  category: string | null;
  level: number;
  maxLevel: number;
  confidence: number;
  why: string;
  evidence: { source: SkillEvidenceSource; label: string }[];
  decision: SkillItemDecision;
  decidedBy?: 'SELF' | 'MANAGER';
  confirmedLevel?: number;
  note?: 'ALREADY_IN_PROFILE' | 'SKILL_INACTIVE';
}

export interface SkillInferencePayload {
  generatedAt: string;
  aiAvailable: boolean;
  sources: SkillEvidenceSource[];
  summary: string;
  items: SkillInferenceItem[];
  uncatalogued: string[];
}

export interface SkillsExtractBody {
  sources?: SkillEvidenceSource[];
  text?: string;
  refresh?: boolean;
}

export type SkillsExtractResult =
  | {
      ok: true;
      insufficientData: false;
      suggestionId: string;
      reused: boolean;
      aiAvailable: boolean;
      payload: SkillInferencePayload;
      disclaimer: string;
    }
  | { ok: true; insufficientData: true; reason: string; disclaimer: string }
  | { ok: false; status: string; message: string };

export interface SkillsLatest {
  suggestion: {
    id: string;
    status: AiSuggestionStatus;
    createdAt: string;
    expiresAt: string | null;
    payload: SkillInferencePayload;
  } | null;
  disclaimer: string;
}

export interface SkillsDecisionBody {
  id: string;
  skillId: number;
  action: 'CONFIRM' | 'DISMISS';
  level?: number;
  /** Só na confirmação pela chefia directa. */
  employeeId?: number;
}

export interface SkillsTeamMember {
  userId: number;
  fullName: string;
  pendingItems: number;
  lastGeneratedAt: string | null;
}

export interface SkillsSupported {
  suggestion: {
    id: string;
    status: string;
    createdAt: string;
    payload: SkillInferencePayload;
  } | null;
  disclaimer: string;
}

export interface SkillsMapRow {
  skillId: number;
  name: string;
  holders: number;
  avgLevel: number;
  validatedPercent: number;
}

export interface SkillsMap {
  suppressed: boolean;
  minGroupSize: number;
  population: number;
  scope: string;
  catalogCoveragePercent: number | null;
  coverage: SkillsMapRow[];
  gaps: {
    skillId: number;
    name: string;
    required: number;
    meeting: number;
    missing: number;
  }[];
  emerging: {
    skillId: number;
    name: string;
    holders: number;
    recent: number;
  }[];
  hiddenSkills: number;
}

export interface SkillsPeopleSearch {
  skills: string[];
  optedInPopulation: number;
  people: {
    userId: number;
    fullName: string;
    department: string | null;
    position: string | null;
    skills: { name: string; level: number; validated: boolean }[];
  }[];
}

export interface SkillsCatalogItem {
  key: string;
  name: string;
  type: SkillType;
  description: string;
  vacancies: number;
  employees: number;
  decision: 'PENDING' | 'CREATED' | 'DISMISSED';
}

export interface SkillsCatalogPayload {
  generatedAt: string;
  aiAvailable: boolean;
  items: SkillsCatalogItem[];
}

export type SkillsCatalogGenerateResult =
  | {
      ok: true;
      empty: false;
      reused: boolean;
      suggestionId: string;
      payload: SkillsCatalogPayload;
    }
  | { ok: true; empty: true; reused: false }
  | { ok: false; status: string; message: string };

export interface SkillsCatalogLatest {
  suggestion: {
    id: string;
    status: string;
    createdAt: string;
    payload: SkillsCatalogPayload;
  } | null;
}

export interface SkillsCatalogDecisionBody {
  id: string;
  key: string;
  action: 'CREATE' | 'DISMISS';
  name?: string;
  type?: SkillType;
}

// ─── 16.8 AI Sentiment Analysis ─────────────────────────────────────────

export type SentimentLabel = 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE';

export interface SentimentThemeStat {
  theme: string;
  label: string;
  count: number;
  /** -100 a 100 */
  index: number;
  positive: number;
  neutral: number;
  negative: number;
}

export interface SentimentDepartmentStat {
  departmentId: number | null;
  name: string;
  respondents: number;
  comments: number;
  index: number;
  topThemes: { theme: string; label: string; count: number }[];
}

export interface SentimentExample {
  theme: string;
  label: string;
  sentiment: SentimentLabel;
  text: string;
}

export interface SentimentAggregate {
  suppressed: boolean;
  respondents: number;
  comments: number;
  index: number;
  distribution: { positive: number; neutral: number; negative: number };
  averageIntensity: number;
  themes: SentimentThemeStat[];
  departments: SentimentDepartmentStat[];
  examples: SentimentExample[];
  sensitiveCount: number;
  suppressedGroups: number;
}

export interface SentimentAlert {
  kind: 'DEPARTMENT' | 'THEME';
  key: string;
  label: string;
  previousIndex: number;
  currentIndex: number;
  delta: number;
  severity: 'WARNING' | 'CRITICAL';
  actions: string[];
}

export interface SentimentComparison {
  previousAt: string;
  previousIndex: number;
  currentIndex: number;
  delta: number;
  themes: {
    theme: string;
    label: string;
    previousIndex: number;
    currentIndex: number;
    delta: number;
  }[];
}

export interface SentimentPayload {
  generatedAt: string;
  aiAvailable: boolean;
  scopeKey: string;
  scopeLabel: string;
  days: number;
  summary: string;
  aggregate: SentimentAggregate;
  alerts: SentimentAlert[];
  comparison: SentimentComparison | null;
  completedActions: { title: string; completedAt: string }[];
  sensitive: { count: number; channel: string } | null;
}

export interface SentimentKpis {
  analyses: number;
  comments: number;
  index: number | null;
  topTheme: string | null;
  alerts: number;
}

export interface SentimentOverview {
  enabled: boolean;
  killSwitch: boolean;
  canView: boolean;
  canGovern: boolean;
  minGroupSize: number;
  disclaimer: string;
  kpis: SentimentKpis;
}

export interface SentimentSurveyOption {
  id: number;
  title: string;
  type: string;
  responses: number;
}

export interface SentimentAnalyzeBody {
  surveyId?: number;
  days?: number;
  refresh?: boolean;
}

export type SentimentAnalyzeResult =
  | {
      ok: true;
      reused: boolean;
      suggestionId: string;
      payload: SentimentPayload;
    }
  | { ok: true; insufficientData: true; reason: string }
  | { ok: false; status: string; message: string };

export interface SentimentLatest {
  suggestion: {
    id: string;
    status: string;
    createdAt: string;
    payload: SentimentPayload;
  } | null;
}

export interface SentimentHistoryItem {
  id: string;
  createdAt: string;
  scopeKey: string;
  scopeLabel: string;
  comments: number;
  index: number | null;
  alerts: number;
}

// ─── 16.4 AI Performance Insights ───────────────────────────────────────

export type PerformanceDirection = 'UP' | 'DOWN' | 'STABLE';

export interface PerformanceTrendPoint {
  cycleId: number;
  cycleName: string;
  people: number;
  avg: number;
}

export interface PerformanceGroupTrend {
  key: string;
  label: string;
  points: PerformanceTrendPoint[];
  delta: number | null;
  direction: PerformanceDirection;
}

export interface PerformanceDimensionStat {
  key: string;
  label: string;
  people: number;
  avg: number;
}

export type PerformanceFactorStrength =
  'NEGLIGIBLE' | 'WEAK' | 'MODERATE' | 'STRONG';

export interface PerformanceFactor {
  factor: 'TRAINING' | 'TENURE' | 'OVERTIME';
  label: string;
  people: number;
  r: number | null;
  strength: PerformanceFactorStrength;
  direction: 'POSITIVE' | 'NEGATIVE' | 'NONE';
  note: string;
}

export interface PerformanceTeamAlert {
  key: string;
  label: string;
  code: 'GOALS_DROP' | 'SCORE_DROP' | 'GOALS_AT_RISK';
  severity: 'WARNING' | 'CRITICAL';
  message: string;
}

export interface PerformanceBiasSignal {
  code: string;
  label: string;
  detail: string;
}

export interface PerformanceReviewerFinding {
  reviewerId: number;
  reviewerName: string;
  reviews: number;
  mean: number;
  sd: number;
  deviation: number;
  calibrationShift: number | null;
  signals: PerformanceBiasSignal[];
  flagged: boolean;
}

export interface PerformanceBias {
  orgMean: number;
  orgSd: number;
  analysedReviewers: number;
  suppressedReviewers: number;
  flagged: number;
  findings: PerformanceReviewerFinding[];
  note: string | null;
}

export interface PerformancePayload {
  generatedAt: string;
  scopeKey: string;
  scopeLabel: string;
  cycle: { id: number; name: string } | null;
  cycles: { id: number; name: string }[];
  people: number;
  suppressed: boolean;
  summary: string;
  overall: PerformanceGroupTrend | null;
  groups: PerformanceGroupTrend[];
  suppressedGroups: number;
  dimensions: {
    strongest: PerformanceDimensionStat[];
    weakest: PerformanceDimensionStat[];
    suppressed: number;
  } | null;
  factors: PerformanceFactor[];
  alerts: PerformanceTeamAlert[];
  bias: PerformanceBias | null;
  biasComputed: boolean;
}

export interface PerformanceOverview {
  enabled: boolean;
  killSwitch: boolean;
  canView: boolean;
  canGenerate: boolean;
  canSeeBias: boolean;
  canGenerateBias: boolean;
  orgWide: boolean;
  minGroupSize: number;
  disclaimer: string;
  kpis: {
    analyses: number;
    cyclesAnalysed: number;
    biasFlagged: number | null;
    teamsFlagged: number;
    drafts: number;
  };
}

export interface PerformanceCycleOption {
  id: number;
  name: string;
  status: string;
}

export interface PerformancePerson {
  id: number;
  fullName: string;
  department: string | null;
}

export interface PerformanceAnalyzeBody {
  cycleId?: number;
  departmentId?: number;
  refresh?: boolean;
}

export type PerformanceAnalyzeResult =
  | {
      ok: true;
      reused: boolean;
      suggestionId: string;
      payload: PerformancePayload;
    }
  | { ok: true; insufficientData: true; reason: string }
  | { ok: false; status: string; message: string };

export interface PerformanceLatest {
  suggestion: {
    id: string;
    status: string;
    createdAt: string;
    payload: PerformancePayload;
  } | null;
}

export interface PerformanceHistoryItem {
  id: string;
  createdAt: string;
  scopeLabel: string;
  cycle: { id: number; name: string } | null;
  people: number;
  alerts: number;
  biasFlagged: number | null;
}

export interface PerformanceSummaryPayload {
  generatedAt: string;
  subjectId: number;
  subjectName: string;
  cycle: { id: number; name: string };
  aiAvailable: boolean;
  commentsConsidered: number;
  sensitiveCount: number;
  themes: { label: string; summary: string; examples: string[] }[];
  strengths: string[];
  improvements: string[];
  draft: string;
}

export interface PerformanceGuidePayload {
  generatedAt: string;
  subjectId: number;
  subjectName: string;
  cycle: { id: number; name: string };
  aiAvailable: boolean;
  facts: {
    score: number | null;
    previousScore: number | null;
    goals: { title: string; status: string; progress: number }[];
    strongest: string[];
    weakest: string[];
    trainingsCompleted: number;
  };
  opening: string;
  discussionPoints: string[];
  questions: string[];
  language: { avoid: string; prefer: string }[];
  followUp: string[];
}

export type PerformanceDraftResult<T> =
  | { ok: true; suggestionId: string; payload: T }
  | { ok: false; status: string; message: string };

export interface PerformanceBiasReport {
  id: string;
  createdAt: string;
  flagged: number;
}

// ─── 16.7 AI Workforce Analytics ─────────────────────────────────────────

export type WorkforceMetricKey =
  | 'HEADCOUNT'
  | 'TURNOVER'
  | 'EXITS'
  | 'ABSENTEEISM'
  | 'OVERTIME'
  | 'PAYROLL_COST';

export interface WorkforceSeriesPoint {
  month: string;
  value: number;
}

export interface WorkforceForecastPoint {
  month: string;
  value: number;
  low: number;
  high: number;
}

export interface WorkforceForecast {
  history: WorkforceSeriesPoint[];
  baseline: WorkforceForecastPoint[];
  optimistic: WorkforceForecastPoint[];
  pessimistic: WorkforceForecastPoint[];
  sigma: number;
  seasonal: boolean;
  insufficient: boolean;
  backtest: { months: number; mape: number | null; reliability: number };
}

export interface WorkforceAnomaly {
  month: string;
  value: number;
  expected: number;
  score: number;
  direction: 'UP' | 'DOWN';
}

export interface WorkforceContributor {
  groupKey: string;
  label: string;
  headcount: number;
  current: number;
  previous: number;
  delta: number;
}

export interface WorkforceMetric {
  key: WorkforceMetricKey;
  label: string;
  unit: string;
  available: boolean;
  reason?: string;
  forecast: WorkforceForecast | null;
  anomalies: WorkforceAnomaly[];
  contributors: {
    month: string;
    groups: WorkforceContributor[];
    suppressed: number;
  }[];
  reliability: 'ALTA' | 'MEDIA' | 'BAIXA' | null;
  explanation: string;
}

export interface WorkforcePayload {
  scopeKey: string;
  scopeLabel: string;
  horizon: number;
  minGroupSize: number;
  suppressed: boolean;
  metrics: WorkforceMetric[];
  influences: { code: string; text: string }[];
  planning: {
    plannedHeadcount: number;
    currentHeadcount: number;
    gap: number;
    months: { month: string; forecast: number; gap: number }[];
  } | null;
  checks: {
    metric: WorkforceMetricKey;
    month: string;
    predicted: number;
    actual: number;
    deviation: number;
    deviationPct: number | null;
  }[];
  accuracy: number | null;
  explanation: {
    source: 'AI' | 'RULES';
    summary: string;
    drivers: string[];
    assumptionsToReview: string[];
  };
  generatedAt: string;
}

export interface WorkforceOverview {
  enabled: boolean;
  killSwitch: boolean;
  canView: boolean;
  canGenerate: boolean;
  minGroupSize: number;
  disclaimer: string;
  kpis: {
    analyses: number;
    accuracy: number | null;
    anomalies: number;
    planGap: number | null;
    lastGeneratedAt: string | null;
  };
}

export interface WorkforceAnalyzeBody {
  horizon?: number;
  departmentId?: number;
  refresh?: boolean;
}

export type WorkforceAnalyzeResult =
  | {
      ok: true;
      reused: boolean;
      suggestionId?: string;
      payload: WorkforcePayload;
    }
  | { ok: false; status: string; message: string };

export interface WorkforceLatest {
  suggestion: {
    id: string;
    status: string;
    createdAt: string;
    payload: WorkforcePayload;
  } | null;
}

export interface WorkforceHistoryItem {
  id: string;
  title: string;
  createdAt: string;
  status: string;
}

// ─── 16.12 AI Risk Detection ─────────────────────────────────────────────

export type RiskStatus =
  'NEW' | 'IN_REVIEW' | 'CONFIRMED' | 'FALSE_POSITIVE' | 'RESOLVED';
export type RiskSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type RiskCategory = 'CONFORMIDADE' | 'PESSOAS' | 'PROCESSOS' | 'DADOS';
export type RiskSensitivity = 'LOW' | 'NORMAL' | 'HIGH';

export interface RiskOverview {
  enabled: boolean;
  killSwitch: boolean;
  canView: boolean;
  canManage: boolean;
  minGroupSize: number;
  disclaimer: string;
  kpis: {
    open: number;
    generated: number;
    confirmed: number;
    falsePositive: number;
    resolved: number;
    precision: number | null;
    avgHoursToReview: number | null;
    mitigated: number;
  } | null;
  byCategory: { category: RiskCategory; open: number; critical: number }[];
  critical: {
    id: string;
    title: string;
    severity: RiskSeverity;
    category: RiskCategory;
    status: RiskStatus;
  }[];
  trend: { weekStart: string; generated: number }[];
}

export interface RiskReview {
  id: string;
  reviewerId: number;
  fromStatus: RiskStatus;
  toStatus: RiskStatus;
  comment: string | null;
  evidence: string | null;
  createdAt: string;
}

export interface RiskSignal {
  id: string;
  category: RiskCategory;
  type: string;
  severity: RiskSeverity;
  title: string;
  explanation: string;
  data: Record<string, unknown> | null;
  suggestedAction: string | null;
  status: RiskStatus;
  assigneeId: number | null;
  createdAt: string;
  updatedAt: string;
  reviews?: RiskReview[];
}

export interface RiskSignalsFilters {
  status?: RiskStatus;
  category?: RiskCategory;
  severity?: RiskSeverity;
  page?: number;
}

export interface RiskSignalsPage {
  total: number;
  page: number;
  pageSize: number;
  items: RiskSignal[];
}

export type RiskScanResult =
  | { ok: true; created: number; updated: number; skipped: number }
  | { ok: false; status: string; message: string };

export interface RiskPrecisionRow {
  type: string;
  label: string;
  category: RiskCategory;
  generated: number;
  confirmed: number;
  falsePositive: number;
  resolved: number;
  pending: number;
  precision: number | null;
  learningFactor: number;
}

export interface RiskConfig {
  config: {
    sensitivity: Record<string, RiskSensitivity>;
    thresholds: Record<string, number>;
    disabled: string[];
  };
  types: { type: string; label: string; category: RiskCategory }[];
  canManage: boolean;
}

// ─── 16.6 AI Talent Intelligence ─────────────────────────────────────────────

export type TalentTargetType = 'ROLE' | 'CRITICAL' | 'SKILLS';
export type TalentDecision = 'PENDING' | 'SHORTLISTED' | 'DISMISSED';
export type TalentFitBand = 'STRONG' | 'PARTIAL' | 'EARLY';
export type TalentPoolPurpose = 'MENTORING' | 'DEVELOPMENT' | 'ROTATION';

export interface TalentKpis {
  consultations: number;
  shortlisted: number;
  acceptanceRate: number | null;
  criticalPositionsWithSuggestions: number;
  biasFlags: number | null;
  windowDays: number;
}

export interface TalentOverview {
  enabled: boolean;
  killSwitch: boolean;
  canUse: boolean;
  canGovern: boolean;
  canAudit: boolean;
  scope: 'ORGANIZATION' | 'TEAM';
  optedInPopulation: number;
  disclaimer: string;
  kpis: TalentKpis | null;
}

export interface TalentTargets {
  roles: { id: number; name: string; department: string }[];
  criticalPositions: { id: number; name: string }[];
  skills: { id: number; name: string }[];
}

export interface TalentTargetBody {
  type: TalentTargetType;
  roleId?: number;
  criticalPositionId?: number;
  skillIds?: number[];
  minLevel?: number;
  title?: string;
}

export interface TalentFactor {
  key: 'SKILLS' | 'PERFORMANCE' | 'TRAINING' | 'INTEREST' | 'EXPERIENCE';
  label: string;
  value: number | null;
  weight: number;
  detail: string;
}

export interface TalentSkillMatch {
  skillId: number;
  name: string;
  level: number;
  requiredLevel: number;
  mandatory: boolean;
  validated: boolean;
}

export interface TalentPersonRef {
  userId: number;
  fullName: string;
  department: string | null;
  position: string | null;
}

export interface TalentCandidateItem extends TalentPersonRef {
  fit: number;
  band: TalentFitBand;
  coverage: number;
  factors: TalentFactor[];
  strengths: TalentSkillMatch[];
  gaps: TalentSkillMatch[];
  mandatoryMissing: number;
  why: string;
  alreadySuccessor: boolean;
  decision: TalentDecision;
  decidedAt?: string;
  reason?: string;
}

export interface TalentCandidatesPayload {
  generatedAt: string;
  aiAvailable: boolean;
  target: { type: string; title: string };
  summary: string;
  evaluatedCount: number;
  items: TalentCandidateItem[];
}

export type TalentCandidatesResult =
  | {
      ok: true;
      insufficientData: false;
      suggestionId: string;
      reused: boolean;
      payload: TalentCandidatesPayload;
      disclaimer: string;
    }
  | { ok: true; insufficientData: true; reason: string; disclaimer: string }
  | { ok: false; status: string; message: string };

export interface TalentPoolItem extends TalentPersonRef {
  reason: string;
  metric: { label: string; value: number };
  decision: TalentDecision;
}

export interface TalentPoolPayload {
  generatedAt: string;
  purpose: TalentPoolPurpose;
  skills: string[];
  minLevel: number;
  items: TalentPoolItem[];
}

export type TalentPoolResult =
  | {
      ok: true;
      insufficientData: false;
      suggestionId: string;
      payload: TalentPoolPayload;
      disclaimer: string;
    }
  | { ok: true; insufficientData: true; reason: string; disclaimer: string }
  | { ok: false; status: string; message: string };

export interface TalentHiddenItem extends TalentPersonRef {
  unusedSkills: { skillId: number; name: string; level: number }[];
  roles: { roleId: number; name: string; coverage: number }[];
}

export type TalentHiddenResult =
  | {
      ok: true;
      items: TalentHiddenItem[];
      evaluated: number;
      optedInPopulation: number;
      disclaimer: string;
    }
  | { ok: false; status: string; message: string };

export interface TalentCompareResult {
  ok: true;
  target: { type: string; title: string };
  people: (TalentPersonRef & {
    fit: number;
    band: TalentFitBand;
    coverage: number;
    factors: TalentFactor[];
  })[];
  criteria: {
    skillId: number;
    name: string;
    requiredLevel: number;
    mandatory: boolean;
    levels: { userId: number; level: number }[];
  }[];
  disclaimer: string;
}

export interface TalentSearchResult {
  skills: string[];
  optedInPopulation: number;
  people: (TalentPersonRef & {
    availableForMobility: boolean;
    skills: { name: string; level: number; validated: boolean }[];
  })[];
}

export interface TalentRecentItem {
  id: string;
  kind: string;
  title: string;
  status: AiSuggestionStatus;
  createdAt: string;
  total: number;
  pending: number;
  shortlisted: number;
}

export interface TalentSuggestionDetail {
  id: string;
  kind: string;
  status: AiSuggestionStatus;
  createdAt: string;
  payload: TalentCandidatesPayload | TalentPoolPayload;
  disclaimer: string;
}

export interface TalentBiasFinding {
  stage: string;
  group: string;
  total: number;
  rate: number;
  impactRatio: number;
  flagged: boolean;
}

export interface TalentBiasReport {
  id: string;
  createdAt: string;
  flagged: number;
  findings: {
    findings: TalentBiasFinding[];
    suppressedGroups: number;
    flagged: number;
  };
  note?: string;
}
