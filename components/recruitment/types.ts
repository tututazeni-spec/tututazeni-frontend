// components/recruitment/types.ts
// Tipos da API de Recrutamento (espelham src/recruitment/* no backend).
// Valores monetários (Decimal do Prisma) chegam serializados como string.

export type RecruitmentTabId = 'requisitions' | 'vacancies';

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
