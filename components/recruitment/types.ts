// components/recruitment/types.ts
// Tipos da API de Recrutamento (espelham src/recruitment/* no backend).
// Valores monetários (Decimal do Prisma) chegam serializados como string.

export type RecruitmentTabId =
  | 'requisitions'
  | 'vacancies'
  | 'candidates'
  | 'applications'
  | 'interviews'
  | 'assessments'
  | 'offers'
  | 'talent'
  | 'referrals'
  | 'analytics'
  | 'portal';

export type RequisitionStatus =
  | 'DRAFT'
  | 'IN_APPROVAL'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type RequisitionReason =
  'REPLACEMENT' | 'HEADCOUNT_INCREASE' | 'NEW_POSITION';
export type ApprovalRole = 'MANAGER' | 'HR' | 'FINANCE' | 'DIRECTION';
export type ApprovalStatus =
  'PENDING' | 'APPROVED' | 'REJECTED' | 'RETURNED' | 'SKIPPED';

export type ContractType =
  | 'INDEFINITE'
  | 'FIXED_TERM'
  | 'UNCERTAIN_TERM'
  | 'APPRENTICESHIP'
  | 'INTERNSHIP'
  | 'SERVICE_PROVISION'
  | 'TEMPORARY_PLACEMENT'
  | 'PART_TIME';
export type WorkMode = 'REMOTE' | 'HYBRID' | 'ON_SITE';

export interface RequisitionApproval {
  id: string;
  step: number;
  role: ApprovalRole;
  approverId: number | null;
  status: ApprovalStatus;
  comment: string | null;
  decidedAt: string | null;
}

export interface Requisition {
  id: string;
  code: string;
  title: string;
  departmentId: number | null;
  costCenter: string | null;
  location: string | null;
  reason: RequisitionReason;
  replacedEmployeeId: number | null;
  headcount: number;
  contractType: ContractType | null;
  workMode: WorkMode | null;
  salaryMin: string | null;
  salaryMax: string | null;
  approvedBudget: string | null;
  currency: string;
  deadline: string | null;
  priority: Priority;
  justification: string | null;
  desiredSkills: string[] | null;
  status: RequisitionStatus;
  currentStep: number;
  requesterId: number;
  submittedAt: string | null;
  decidedAt: string | null;
  cancelledReason: string | null;
  createdAt: string;
  approvals: RequisitionApproval[];
}

export interface RequisitionStats {
  open: number;
  pendingApproval: number;
  approvedThisMonth: number;
  avgApprovalDays: number | null;
}

export type VacancyStatus =
  'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'CLOSED' | 'FILLED';
export type VacancyVisibility = 'INTERNAL' | 'EXTERNAL';
export type ChannelType =
  'CAREERS_PORTAL' | 'JOB_BOARD' | 'SOCIAL' | 'AGENCY' | 'REFERRAL' | 'OTHER';

export interface VacancyChannel {
  id: string;
  type: ChannelType;
  name: string;
  url: string | null;
  cost: string;
  currency: string;
  publishedAt: string | null;
}

export interface VacancyStage {
  id: string;
  key: string;
  name: string;
  order: number;
  kind?: string;
  slaDays?: number | null;
  assessmentId?: string | null;
  applications?: number;
}

export interface Vacancy {
  id: string;
  code: string;
  slug: string | null;
  requisitionId: string | null;
  title: string;
  description: string | null;
  mission: string | null;
  responsibilities: string | null;
  mandatoryRequirements: string[] | null;
  desirableRequirements: string[] | null;
  technicalSkills: string[] | null;
  behavioralSkills: string[] | null;
  languages: string[] | null;
  education: string | null;
  experience: string | null;
  benefits: string | null;
  professionalArea: string | null;
  professionalCategory: string | null;
  educationField: string | null;
  minExperienceYears: number | null;
  desiredExperienceYears: number | null;
  summary: string | null;
  dailyActivities: string | null;
  expectedResults: string | null;
  challenges: string | null;
  teamInfo: string | null;
  companyOffer: string | null;
  careerProgression: string | null;
  preferredTechnicalSkills: string[] | null;
  preferredBehavioralSkills: string[] | null;
  preferredLanguages: string[] | null;
  certifications: string[] | null;
  preferredCertifications: string[] | null;
  subsidies: string[] | null;
  additionalBenefits: string[] | null;
  hiringReason: RequisitionReason | null;
  priority: Priority;
  specificKnowledge: string[] | null;
  country: string | null;
  province: string | null;
  municipality: string | null;
  workAddress: string | null;
  workSchedule: string | null;
  workRegime: string | null;
  travelAvailability: boolean | null;
  commuteAvailability: boolean | null;
  relocationAvailability: boolean | null;
  salaryPeriod: string | null;
  salaryNegotiable: boolean;
  compensationRegime: string | null;
  salaryMin: string | null;
  salaryMax: string | null;
  salaryVisible: boolean;
  currency: string;
  location: string | null;
  workMode: WorkMode | null;
  contractType: ContractType | null;
  openingDate: string | null;
  closingDate: string | null;
  departmentId: number | null;
  recruiterId: number | null;
  hiringManagerId: number | null;
  headcount: number;
  visibility: VacancyVisibility;
  status: VacancyStatus;
  createdById: number;
  createdAt: string;
  daysOpen: number;
  channels: VacancyChannel[];
  stages?: VacancyStage[];
  _count: { applications: number };
}

export interface VacancyStats {
  open: number;
  totalApplications: number;
  avgDaysOpen: number | null;
  expiring: number;
}

export interface Paginated<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

// ─── Candidatos (ATS) ──────────────────────────────────────────────────────

export type CandidateSource =
  | 'PORTAL'
  | 'REFERRAL'
  | 'HEADHUNTER'
  | 'SOCIAL'
  | 'AGENCY'
  | 'JOB_BOARD'
  | 'INTERNAL'
  | 'SPONTANEOUS'
  | 'MANUAL'
  | 'OTHER';

export interface CandidateListItem {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  photoUrl: string | null;
  headline: string | null;
  residence: string | null;
  skills: string[];
  tags: string[];
  source: CandidateSource;
  createdAt: string;
  _count: { applications: number };
}

export interface CandidateConsent {
  id: string;
  purpose: string;
  grantedAt: string;
  retentionUntil: string | null;
  revokedAt: string | null;
}

export interface CandidateDocument {
  id: string;
  type: string;
  fileName: string;
  fileUrl: string;
  restricted: boolean;
  uploadedAt: string;
}

export interface CandidateApplicationBrief {
  id: string;
  status: ApplicationStatus;
  score: string | null;
  appliedAt: string;
  vacancy: { id: string; code: string; title: string } | null;
  stage: { id: string; name: string } | null;
}

export interface CandidateDetail {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  birthDate: string | null;
  nationality: string | null;
  residence: string | null;
  /** Só devolvido a ADMIN/RH. */
  documentNumber: string | null;
  headline: string | null;
  summary: string | null;
  skills: string[];
  tags: string[];
  expectedSalary: string | null;
  currency: string;
  availability: string | null;
  mobility: string | null;
  photoUrl: string | null;
  country: string | null;
  linkedinUrl: string | null;
  portfolioUrl: string | null;
  currentCompany: string | null;
  professionalArea: string | null;
  experienceLevel: string | null;
  yearsOfExperience: number | null;
  academicLevel: string | null;
  academicBackground: string | null;
  /** Colunas JSON: listas preenchidas no registo ou extraídas do CV. */
  languages: unknown;
  experience: unknown;
  education: unknown;
  initialRating: number | null;
  source: CandidateSource;
  sourceDetail: string | null;
  anonymizedAt: string | null;
  createdAt: string;
  consents: CandidateConsent[];
  documents: CandidateDocument[];
  applications: CandidateApplicationBrief[];
}

export interface CandidateDuplicate {
  id: string;
  fullName: string;
  email: string;
  matchedBy: 'DOCUMENT' | 'PHONE' | 'NAME_BIRTHDATE';
}

// ─── Candidaturas ──────────────────────────────────────────────────────────

export type ApplicationStatus =
  'ACTIVE' | 'HIRED' | 'REJECTED' | 'WITHDRAWN' | 'TALENT_POOL';

export interface ApplicationStage {
  id: string;
  key: string;
  name: string;
  order: number;
  kind: string;
  slaDays: number | null;
}

export interface CandidateBrief {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  headline: string | null;
  skills: string[];
}

export interface ApplicationCard {
  id: string;
  vacancyId: string | null;
  candidateId: string;
  stageId: string | null;
  status: ApplicationStatus;
  score: string | null;
  knockoutPassed: boolean | null;
  appliedAt: string;
  stageEnteredAt: string;
  stalled: boolean;
  candidate: CandidateBrief;
  stage?: ApplicationStage | null;
  vacancy?: { id: string; code: string; title: string } | null;
}

export interface ApplicationBoard {
  vacancy: { id: string; code: string; title: string; status: VacancyStatus };
  stages: (ApplicationStage & { applications: ApplicationCard[] })[];
}

export interface ApplicationHistoryItem {
  id: string;
  fromStageId: string | null;
  toStageId: string | null;
  movedById: number | null;
  reason: string | null;
  createdAt: string;
}

export interface ApplicationNote {
  id: string;
  authorId: number;
  body: string;
  isPrivate: boolean;
  createdAt: string;
}

export interface ApplicationDetail extends ApplicationCard {
  rejectionReason: string | null;
  rejectionNote: string | null;
  coverLetter: string | null;
  history: ApplicationHistoryItem[];
  notes: ApplicationNote[];
  screening: Screening | null;
}

export interface ApplicationStats {
  active: number;
  newThisWeek: number;
  stalled: number;
  rejected: number;
  hired: number;
}

// ─── Definições do módulo ──────────────────────────────────────────────────

export interface RecruitmentSettings {
  portalEnabled: boolean;
  portalSlug: string | null;
  portalLogoUrl: string | null;
  portalPrimaryColor: string | null;
  portalBannerUrl: string | null;
  portalAboutText: string | null;
  portalSeoTitle: string | null;
  portalSeoDescription: string | null;
  requisitionChain: ApprovalRole[];
  offerChain: ApprovalRole[];
  defaultRetentionDays: number;
  applicationSlaDays: number;
  requireReferenceBeforeOffer: boolean;
}

// ─── Entrevistas ───────────────────────────────────────────────────────────

export type InterviewType = 'HR' | 'TECHNICAL' | 'MANAGER' | 'PANEL';
export type InterviewMode = 'ONSITE' | 'ZOOM' | 'TEAMS' | 'PHONE' | 'OTHER';
export type InterviewStatus =
  'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
export type Recommendation = 'ADVANCE' | 'MAYBE' | 'NO_ADVANCE';

export interface InterviewParticipant {
  id: string;
  userId: number;
  isLead: boolean;
  fullName: string | null;
}

export interface InterviewScorecard {
  id: string;
  evaluatorId: number;
  scores: Record<string, number>;
  comments: string | null;
  recommendation: Recommendation;
  weightedScore: string | null;
  submittedAt: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  type: InterviewType;
  mode: InterviewMode;
  status: InterviewStatus;
  scheduledAt: string;
  durationMinutes: number;
  location: string | null;
  meetingUrl: string | null;
  scorecardDueAt: string | null;
  notes: string | null;
  participants: InterviewParticipant[];
  scorecards: InterviewScorecard[];
  scorecardsSubmitted: number;
  criteria: { name: string; weight: number }[];
  candidate: {
    id: string;
    fullName: string;
    email: string;
    photoUrl: string | null;
  };
  vacancy: { id: string; code: string; title: string } | null;
}

export interface InterviewConsolidated {
  criteria: { name: string; weight: number }[];
  averageScore: number | null;
  recommendations: Record<Recommendation, number>;
  scorecards: InterviewScorecard[];
}

// ─── Testes ────────────────────────────────────────────────────────────────

export type AssessmentType =
  'TECHNICAL' | 'PSYCHOMETRIC' | 'BEHAVIORAL' | 'LANGUAGE' | 'APTITUDE';
export type AssessmentStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type QuestionType =
  'SINGLE' | 'MULTIPLE' | 'TRUE_FALSE' | 'SHORT' | 'CODE';

export interface AssessmentQuestion {
  id: string;
  type: QuestionType;
  text: string;
  options?: { id: string; text: string }[];
  correct?: string[];
  points: number;
}

export interface AssessmentListItem {
  id: string;
  title: string;
  type: AssessmentType;
  status: AssessmentStatus;
  version: number;
  timeLimitMinutes: number | null;
  passScore: number | null;
  createdAt: string;
  _count: { invites: number };
}

export interface AssessmentDetail extends AssessmentListItem {
  description: string | null;
  randomize: boolean;
  questions: AssessmentQuestion[];
}

export interface AssessmentInvite {
  id: string;
  status: 'PENDING' | 'STARTED' | 'SUBMITTED' | 'EXPIRED' | 'CANCELLED';
  attempts: number;
  expiresAt: string;
  sentAt: string | null;
  submittedAt: string | null;
  assessment: {
    id: string;
    title: string;
    version: number;
    passScore: number | null;
  };
  result: {
    autoScore: string | null;
    manualScore: string | null;
    finalScore: string | null;
    passed: boolean | null;
    gradedAt: string | null;
  } | null;
}

export interface PublicAssessment {
  title: string;
  description: string | null;
  timeLimitMinutes: number | null;
  startedAt: string;
  questions: {
    id: string;
    type: QuestionType;
    text: string;
    points: number;
    options?: { id: string; text: string }[];
  }[];
}

// ─── Triagem de CV (IA como apoio) ─────────────────────────────────────────

export interface Screening {
  id: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  score: number | null;
  strengths: string[] | null;
  gaps: string[] | null;
  summary: string | null;
  modelProvider: string | null;
  modelName: string | null;
  overriddenScore: number | null;
  overrideReason: string | null;
  error: string | null;
}

export interface RankingItem {
  screeningId: string;
  applicationId: string;
  candidate: { id: string; fullName: string };
  aiScore: number | null;
  overriddenScore: number | null;
  effectiveScore: number;
  summary: string | null;
}

export interface TalentSuggestion {
  id: string;
  fullName: string;
  headline: string | null;
  skills: string[];
  matched: string[];
  match: number;
}

// ─── Propostas ─────────────────────────────────────────────────────────────

export type OfferStatus =
  | 'DRAFT'
  | 'IN_APPROVAL'
  | 'APPROVED'
  | 'SENT'
  | 'NEGOTIATING'
  | 'ACCEPTED'
  | 'DECLINED'
  | 'EXPIRED'
  | 'CANCELLED';

export interface OfferNegotiation {
  id: string;
  party: 'COMPANY' | 'CANDIDATE';
  salary: string | null;
  message: string | null;
  createdAt: string;
}

export interface Offer {
  id: string;
  applicationId: string;
  positionTitle: string;
  departmentId: number | null;
  salary: string;
  currency: string;
  allowances: { name: string; amount: number }[] | null;
  benefits: string[] | null;
  contractType: ContractType | null;
  startDate: string | null;
  validUntil: string | null;
  specialConditions: string | null;
  status: OfferStatus;
  currentStep: number;
  declineReason: string | null;
  sentAt: string | null;
  respondedAt: string | null;
  hiredUserId: number | null;
  onboardingPlanId: number | null;
  createdById: number;
  createdAt: string;
  approvals: RequisitionApproval[];
  negotiations: OfferNegotiation[];
  application: {
    id: string;
    candidate: {
      id: string;
      fullName: string;
      email: string;
      photoUrl: string | null;
    };
    vacancy: { id: string; code: string; title: string } | null;
  };
  /** Só devolvido no envio. */
  link?: string;
}

// ─── Referências ───────────────────────────────────────────────────────────

export type CheckKind =
  | 'PROFESSIONAL_REFERENCE'
  | 'IDENTITY'
  | 'EDUCATION'
  | 'CRIMINAL_RECORD'
  | 'PREVIOUS_EMPLOYMENT';
export type CheckStatus =
  'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'NO_RESPONSE';
export type CheckVerdict = 'POSITIVE' | 'RESERVATIONS' | 'NEGATIVE';

export interface ReferenceCheck {
  id: string;
  kind: CheckKind;
  refereeName: string | null;
  refereeCompany: string | null;
  refereePosition: string | null;
  refereeContact: string | null;
  relationship: string | null;
  mandatory: boolean;
  status: CheckStatus;
  verdict: CheckVerdict | null;
  answers: Record<string, string> | null;
  notes: string | null;
  completedAt: string | null;
}

export interface PublicOffer {
  candidateName: string;
  positionTitle: string;
  salary: string;
  currency: string;
  allowances: { name: string; amount: number }[] | null;
  benefits: string[] | null;
  contractType: ContractType | null;
  startDate: string | null;
  validUntil: string | null;
  specialConditions: string | null;
  status: OfferStatus;
  negotiations: {
    party: 'COMPANY' | 'CANDIDATE';
    salary: string | null;
    message: string | null;
    at: string;
  }[];
}

export interface PublicReferenceForm {
  refereeName: string | null;
  candidateFirstName: string;
  questions: {
    id: string;
    text: string;
    type: 'TEXT' | 'CHOICE';
    options?: string[];
  }[];
}

// ─── Banco de talentos ─────────────────────────────────────────────────────

export interface TalentPool {
  id: string;
  name: string;
  description: string | null;
  kind: 'AREA' | 'SKILL' | 'PROJECT';
  _count: { members: number };
}

export interface PoolMember {
  id: string;
  source: string;
  notes: string | null;
  referralStatus: 'SUBMITTED' | 'IN_REVIEW' | 'HIRED' | 'NOT_HIRED' | null;
  addedAt: string;
  retentionUntil: string | null;
  candidate: {
    id: string;
    fullName: string;
    email: string;
    headline: string | null;
    photoUrl: string | null;
    skills: string[];
    residence: string | null;
  };
}

export interface RetentionItem {
  candidateId: string;
  fullName: string;
  email: string;
  retentionUntil: string | null;
  revoked: boolean;
  expired: boolean;
  activeApplications: number;
}

export interface InternalVacancyItem {
  id: number;
  title: string;
  type: string;
  status: string;
  _count: { applications: number };
}

export interface MyReferral {
  id: string;
  referralStatus: PoolMember['referralStatus'];
  addedAt: string;
  retentionUntil: string | null;
  candidate: { fullName: string; email: string | null; note: string | null };
}

// ─── Analytics ─────────────────────────────────────────────────────────────

export interface RecruitmentAnalytics {
  period: { from: string; to: string };
  kpis: {
    timeToFillDays: number | null;
    timeToHireDays: number | null;
    costPerHire: number | null;
    totalCost: number;
    offerAcceptanceRate: number | null;
    retention90: number | null;
    hires: number;
    applications: number;
    openVacancies: number;
  };
  funnel: { stage: string; count: number }[];
  bySource: { source: string; applications: number; hires: number }[];
  costByChannel: { type: string; cost: number }[];
  vacanciesByStatus: { key: string; count: number }[];
  vacanciesByDepartment: { key: string; count: number }[];
  vacanciesByRecruiter: { key: string; count: number }[];
}
