// hooks/useRecruitment.ts
// Dados do módulo Recrutamento (docs/recrutamento.md): queries e mutações das
// abas já implementadas. Toda a invalidação passa por queryKeys.recruitment.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  InternalVacancyItem,
  MyReferral,
  PoolMember,
  RecruitmentAnalytics,
  RetentionItem,
  TalentPool,
  Offer,
  ReferenceCheck,
  RankingItem,
  TalentSuggestion,
  AssessmentDetail,
  AssessmentInvite,
  AssessmentListItem,
  AssessmentQuestion,
  Interview,
  InterviewConsolidated,
  ApplicationBoard,
  ApplicationCard,
  ApplicationDetail,
  ApplicationStats,
  CandidateDetail,
  CandidateDuplicate,
  CandidateListItem,
  Paginated,
  RecruitmentSettings,
  Requisition,
  RequisitionStats,
  RequisitionStatus,
  Vacancy,
  VacancyStats,
  VacancyStatus,
} from '@/components/recruitment/types';

const BASE = '/recruitment';
const INVALIDATE = [queryKeys.recruitment.all];

// ─── Requisições ───────────────────────────────────────────────────────────

export interface RequisitionListParams {
  page: number;
  limit: number;
  status?: RequisitionStatus;
  q?: string;
}

export function useRequisitions(params: RequisitionListParams) {
  return useApiQuery<Paginated<Requisition>>(
    queryKeys.recruitment.requisitions({ ...params }),
    `${BASE}/requisitions`,
    { params: { ...params }, staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useRequisition(id: string | null) {
  return useApiQuery<Requisition>(
    queryKeys.recruitment.requisition(id ?? ''),
    `${BASE}/requisitions/${id}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.REALTIME },
  );
}

export function useRequisitionStats() {
  return useApiQuery<RequisitionStats>(
    queryKeys.recruitment.requisitionStats(),
    `${BASE}/requisitions/stats`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
}

/** Corpo de criação/edição (valores monetários como número). */
export interface RequisitionInput {
  title: string;
  departmentId?: number;
  costCenter?: string;
  location?: string;
  reason: string;
  replacedEmployeeId?: number;
  headcount?: number;
  contractType?: string;
  workMode?: string;
  salaryMin?: number;
  salaryMax?: number;
  approvedBudget?: number;
  deadline?: string;
  priority?: string;
  justification?: string;
  desiredSkills?: string[];
}

export function useSaveRequisition(id?: string) {
  return useApiMutation<Requisition, RequisitionInput>(
    (body) =>
      id
        ? apiClient.patch<Requisition>(`${BASE}/requisitions/${id}`, body)
        : apiClient.post<Requisition>(`${BASE}/requisitions`, body),
    { invalidateKeys: INVALIDATE },
  );
}

export type RequisitionAction =
  'submit' | 'approve' | 'reject' | 'return' | 'cancel';

export function useRequisitionAction(id: string) {
  return useApiMutation<
    Requisition,
    { action: RequisitionAction; comment?: string }
  >(
    ({ action, comment }) =>
      apiClient.post<Requisition>(
        `${BASE}/requisitions/${id}/${action}`,
        action === 'cancel' ? { reason: comment } : { comment },
      ),
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Vagas ─────────────────────────────────────────────────────────────────

export interface VacancyListParams {
  page: number;
  limit: number;
  status?: VacancyStatus;
  q?: string;
}

export function useVacancies(params: VacancyListParams) {
  return useApiQuery<Paginated<Vacancy>>(
    queryKeys.recruitment.vacancies({ ...params }),
    `${BASE}/vacancies`,
    { params: { ...params }, staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useVacancy(id: string | null) {
  return useApiQuery<Vacancy>(
    queryKeys.recruitment.vacancy(id ?? ''),
    `${BASE}/vacancies/${id}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.REALTIME },
  );
}

export function useVacancyStats() {
  return useApiQuery<VacancyStats>(
    queryKeys.recruitment.vacancyStats(),
    `${BASE}/vacancies/stats`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
}

export interface VacancyInput {
  requisitionId?: string;
  title: string;
  description?: string;
  mission?: string;
  responsibilities?: string;
  mandatoryRequirements?: string[];
  desirableRequirements?: string[];
  technicalSkills?: string[];
  behavioralSkills?: string[];
  languages?: string[];
  education?: string;
  experience?: string;
  benefits?: string;
  professionalArea?: string;
  professionalCategory?: string;
  educationField?: string;
  minExperienceYears?: number;
  desiredExperienceYears?: number;
  summary?: string;
  dailyActivities?: string;
  expectedResults?: string;
  challenges?: string;
  teamInfo?: string;
  companyOffer?: string;
  careerProgression?: string;
  preferredTechnicalSkills?: string[];
  preferredBehavioralSkills?: string[];
  preferredLanguages?: string[];
  certifications?: string[];
  preferredCertifications?: string[];
  subsidies?: string[];
  additionalBenefits?: string[];
  departmentId?: number;
  hiringReason?: string;
  priority?: string;
  specificKnowledge?: string[];
  country?: string;
  province?: string;
  municipality?: string;
  workAddress?: string;
  workSchedule?: string;
  workRegime?: string;
  travelAvailability?: boolean;
  commuteAvailability?: boolean;
  relocationAvailability?: boolean;
  salaryPeriod?: string;
  salaryNegotiable?: boolean;
  compensationRegime?: string;
  recruiterId?: number;
  hiringManagerId?: number;
  currency?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryVisible?: boolean;
  location?: string;
  workMode?: string;
  contractType?: string;
  openingDate?: string;
  closingDate?: string;
  headcount?: number;
  visibility?: string;
}

export function useSaveVacancy(id?: string) {
  return useApiMutation<Vacancy, VacancyInput>(
    (body) =>
      id
        ? apiClient.patch<Vacancy>(`${BASE}/vacancies/${id}`, body)
        : apiClient.post<Vacancy>(`${BASE}/vacancies`, body),
    { invalidateKeys: INVALIDATE },
  );
}

export function useVacancyStatus(id: string) {
  return useApiMutation<Vacancy, VacancyStatus>(
    (status) =>
      apiClient.post<Vacancy>(`${BASE}/vacancies/${id}/status`, { status }),
    { invalidateKeys: INVALIDATE },
  );
}

export function useDuplicateVacancy() {
  return useApiMutation<Vacancy, string>(
    (id) => apiClient.post<Vacancy>(`${BASE}/vacancies/${id}/duplicate`),
    { invalidateKeys: INVALIDATE },
  );
}

export interface ChannelInput {
  type: string;
  name: string;
  postUrl?: string;
  cost?: number;
}

export function useAddChannel(id: string) {
  return useApiMutation<unknown, ChannelInput>(
    (body) => apiClient.post(`${BASE}/vacancies/${id}/channels`, body),
    { invalidateKeys: INVALIDATE },
  );
}

export function useRemoveChannel(id: string) {
  return useApiMutation<unknown, string>(
    (channelId) =>
      apiClient.delete(`${BASE}/vacancies/${id}/channels/${channelId}`),
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Candidatos (ATS) ──────────────────────────────────────────────────────

export interface CandidateListParams {
  page: number;
  limit: number;
  q?: string;
  skills?: string;
  source?: string;
}

export function useCandidates(params: CandidateListParams) {
  return useApiQuery<Paginated<CandidateListItem>>(
    queryKeys.recruitment.candidates({ ...params }),
    `${BASE}/candidates`,
    { params: { ...params }, staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useCandidate(id: string | null) {
  return useApiQuery<CandidateDetail>(
    queryKeys.recruitment.candidate(id ?? ''),
    `${BASE}/candidates/${id}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.REALTIME },
  );
}

export function useCandidateDuplicates(id: string, enabled: boolean) {
  return useApiQuery<CandidateDuplicate[]>(
    queryKeys.recruitment.candidateDuplicates(id),
    `${BASE}/candidates/${id}/duplicates`,
    { enabled, staleTime: STALE_TIME.REALTIME },
  );
}

export interface CandidateInput {
  fullName: string;
  email: string;
  phone?: string;
  nationality?: string;
  residence?: string;
  documentNumber?: string;
  headline?: string;
  summary?: string;
  skills?: string[];
  languages?: string[];
  tags?: string[];
  expectedSalary?: number;
  availability?: string;
  mobility?: string;
  source?: string;
  sourceDetail?: string;
  photoUrl?: string;
  country?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  currentCompany?: string;
  professionalArea?: string;
  experienceLevel?: string;
  yearsOfExperience?: number;
  academicLevel?: string;
  academicBackground?: string;
  initialRating?: number;
  // Candidatura (opcional): só com vaga escolhida
  vacancyId?: string;
  stageId?: string;
  recruiterId?: number;
  priority?: string;
  internalNote?: string;
  cv?: string;
  cvFileName?: string;
  consentObtained: boolean;
}

export interface CvPrefill {
  fullName?: string;
  email?: string;
  phone?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  residence?: string;
  headline?: string;
  yearsOfExperience?: number;
  academicLevel?: string;
  skills: string[];
  languages: string[];
}

export function useParseCv() {
  return useApiMutation<CvPrefill, { cv: string }>((body) =>
    apiClient.post<CvPrefill>(`${BASE}/candidates/parse-cv`, body),
  );
}

export interface CandidateDuplicateCheck {
  duplicate: { id: string; fullName: string; field: 'email' | 'phone' } | null;
}

export function checkCandidateDuplicate(email: string, phone: string) {
  return apiClient.get<CandidateDuplicateCheck>(
    `${BASE}/candidates/check-duplicate`,
    { params: { email: email || undefined, phone: phone || undefined } },
  );
}

export function addCandidateDocument(
  candidateId: string,
  body: { type: string; fileName: string; fileUrl: string; mimeType?: string },
) {
  return apiClient.post(`${BASE}/candidates/${candidateId}/documents`, body);
}

export function useCreateCandidate() {
  return useApiMutation<
    CandidateDetail & { applicationId?: string },
    CandidateInput
  >(
    (body) =>
      apiClient.post<CandidateDetail & { applicationId?: string }>(
        `${BASE}/candidates`,
        body,
      ),
    { invalidateKeys: INVALIDATE },
  );
}

export function useCandidateAction(id: string) {
  return useApiMutation<
    unknown,
    | { action: 'anonymize'; reason: string }
    | { action: 'merge'; sourceId: string }
    | { action: 'revoke-consent'; consentId: string }
    | { action: 'renew-consent'; purpose: string }
    | { action: 'photo'; photoUrl: string }
  >(
    (v) => {
      switch (v.action) {
        case 'photo':
          return apiClient.patch(`${BASE}/candidates/${id}`, {
            photoUrl: v.photoUrl,
          });
        case 'anonymize':
          return apiClient.post(`${BASE}/candidates/${id}/anonymize`, {
            reason: v.reason,
          });
        case 'merge':
          return apiClient.post(`${BASE}/candidates/${id}/merge`, {
            sourceId: v.sourceId,
          });
        case 'revoke-consent':
          return apiClient.post(
            `${BASE}/candidates/${id}/consents/${v.consentId}/revoke`,
          );
        case 'renew-consent':
          return apiClient.post(`${BASE}/candidates/${id}/consents`, {
            purpose: v.purpose,
          });
      }
    },
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Candidaturas ──────────────────────────────────────────────────────────

export function useApplicationStats() {
  return useApiQuery<ApplicationStats>(
    queryKeys.recruitment.applicationStats(),
    `${BASE}/applications/stats`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useApplicationBoard(vacancyId: string) {
  return useApiQuery<ApplicationBoard>(
    queryKeys.recruitment.board(vacancyId),
    `${BASE}/applications/board`,
    {
      params: { vacancyId },
      enabled: Boolean(vacancyId),
      staleTime: STALE_TIME.REALTIME,
    },
  );
}

export interface ApplicationListParams {
  page: number;
  limit: number;
  vacancyId?: string;
  status?: string;
  q?: string;
  stalled?: boolean;
}

export function useApplications(params: ApplicationListParams) {
  return useApiQuery<Paginated<ApplicationCard>>(
    queryKeys.recruitment.applications({ ...params }),
    `${BASE}/applications`,
    { params: { ...params }, staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useApplication(id: string | null) {
  return useApiQuery<ApplicationDetail>(
    queryKeys.recruitment.application(id ?? ''),
    `${BASE}/applications/${id}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.REALTIME },
  );
}

export type ApplicationAction =
  | { action: 'move'; stageId: string; reason?: string }
  | {
      action: 'reject';
      reason: string;
      note?: string;
      notifyCandidate?: boolean;
    }
  | { action: 'withdraw'; reason?: string }
  | { action: 'talent-pool'; reason?: string }
  | { action: 'reactivate' }
  | { action: 'score'; score: number }
  | { action: 'notes'; body: string; isPrivate?: boolean };

export function useApplicationAction(id: string) {
  return useApiMutation<unknown, ApplicationAction>(
    ({ action, ...body }) =>
      apiClient.post(`${BASE}/applications/${id}/${action}`, body),
    { invalidateKeys: INVALIDATE },
  );
}

/** Mover por arrastar no Kanban (id da candidatura varia por chamada). */
export function useMoveApplication() {
  return useApiMutation<unknown, { id: string; stageId: string }>(
    ({ id, stageId }) =>
      apiClient.post(`${BASE}/applications/${id}/move`, { stageId }),
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Definições (portal, SLA, retenção, cadeias de aprovação) ─────────────

export function useRecruitmentSettings() {
  return useApiQuery<RecruitmentSettings>(
    queryKeys.recruitment.settings(),
    `${BASE}/settings`,
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
}

export type RecruitmentSettingsInput = Partial<
  Omit<RecruitmentSettings, 'portalSlug'>
> & { portalSlug?: string };

export function useSaveRecruitmentSettings() {
  return useApiMutation<RecruitmentSettings, RecruitmentSettingsInput>(
    (body) => apiClient.put<RecruitmentSettings>(`${BASE}/settings`, body),
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Entrevistas ───────────────────────────────────────────────────────────

export interface InterviewListParams {
  page: number;
  limit: number;
  from?: string;
  to?: string;
  mine?: boolean;
  status?: string;
  applicationId?: string;
}

export function useInterviews(params: InterviewListParams) {
  return useApiQuery<Paginated<Interview>>(
    queryKeys.recruitment.interviews({ ...params }),
    `${BASE}/interviews`,
    { params: { ...params }, staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useInterview(id: string | null) {
  return useApiQuery<Interview>(
    queryKeys.recruitment.interview(id ?? ''),
    `${BASE}/interviews/${id}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.REALTIME },
  );
}

export function useInterviewSummary(id: string, enabled: boolean) {
  return useApiQuery<InterviewConsolidated>(
    queryKeys.recruitment.interviewSummary(id),
    `${BASE}/interviews/${id}/consolidated`,
    { enabled, retry: false, staleTime: STALE_TIME.REALTIME },
  );
}

export interface InterviewInput {
  applicationId: string;
  type: string;
  mode?: string;
  scheduledAt: string;
  durationMinutes?: number;
  location?: string;
  meetingUrl?: string;
  participantIds: number[];
  scorecardDueAt?: string;
  notes?: string;
}

export function useScheduleInterview() {
  return useApiMutation<Interview, InterviewInput>(
    (body) => apiClient.post<Interview>(`${BASE}/interviews`, body),
    { invalidateKeys: INVALIDATE },
  );
}

export type InterviewAction =
  | { action: 'reschedule'; scheduledAt: string; durationMinutes?: number }
  | { action: 'cancel'; reason?: string }
  | { action: 'no-show' }
  | {
      action: 'scorecard';
      scores: Record<string, number>;
      recommendation: string;
      comments?: string;
    };

export function useInterviewAction(id: string) {
  return useApiMutation<unknown, InterviewAction>(
    ({ action, ...body }) =>
      apiClient.post(`${BASE}/interviews/${id}/${action}`, body),
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Testes ────────────────────────────────────────────────────────────────

export interface AssessmentListParams {
  page: number;
  limit: number;
  status?: string;
  q?: string;
}

export function useAssessments(params: AssessmentListParams, enabled = true) {
  return useApiQuery<Paginated<AssessmentListItem>>(
    queryKeys.recruitment.assessments({ ...params }),
    `${BASE}/assessments`,
    { params: { ...params }, enabled, staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useAssessment(id: string | null) {
  return useApiQuery<AssessmentDetail>(
    queryKeys.recruitment.assessment(id ?? ''),
    `${BASE}/assessments/${id}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.REALTIME },
  );
}

export interface AssessmentInput {
  title: string;
  description?: string;
  type: string;
  timeLimitMinutes?: number;
  passScore?: number;
  randomize?: boolean;
  questions: AssessmentQuestion[];
}

export function useSaveAssessment(id?: string) {
  return useApiMutation<AssessmentDetail, AssessmentInput>(
    (body) =>
      id
        ? apiClient.patch<AssessmentDetail>(`${BASE}/assessments/${id}`, body)
        : apiClient.post<AssessmentDetail>(`${BASE}/assessments`, body),
    { invalidateKeys: INVALIDATE },
  );
}

export function useAssessmentAction() {
  return useApiMutation<
    unknown,
    { id: string; action: 'activate' | 'archive' | 'new-version' | 'duplicate' }
  >(({ id, action }) => apiClient.post(`${BASE}/assessments/${id}/${action}`), {
    invalidateKeys: INVALIDATE,
  });
}

export function useInvites(applicationId: string) {
  return useApiQuery<AssessmentInvite[]>(
    queryKeys.recruitment.invites(applicationId),
    `${BASE}/assessments/applications/${applicationId}/invites`,
    { staleTime: STALE_TIME.REALTIME },
  );
}

export function useSendInvite() {
  return useApiMutation<
    { inviteId: string; link: string; expiresAt: string },
    { assessmentId: string; applicationId: string; validDays?: number }
  >(
    ({ assessmentId, ...body }) =>
      apiClient.post(`${BASE}/assessments/${assessmentId}/invite`, body),
    { invalidateKeys: INVALIDATE },
  );
}

export function useGradeInvite() {
  return useApiMutation<unknown, { inviteId: string; manualPoints: number }>(
    ({ inviteId, manualPoints }) =>
      apiClient.post(`${BASE}/assessments/invites/${inviteId}/grade`, {
        manualPoints,
      }),
    { invalidateKeys: INVALIDATE },
  );
}

export function useUpdateStage(vacancyId: string) {
  return useApiMutation<
    unknown,
    {
      stageId: string;
      slaDays?: number | null;
      assessmentId?: string | null;
      name?: string;
    }
  >(
    ({ stageId, ...body }) =>
      apiClient.patch(`${BASE}/vacancies/${vacancyId}/stages/${stageId}`, body),
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Triagem de CV ─────────────────────────────────────────────────────────

export function useRanking(vacancyId: string, enabled: boolean) {
  return useApiQuery<RankingItem[]>(
    queryKeys.recruitment.ranking(vacancyId),
    `${BASE}/screenings/ranking`,
    {
      params: { vacancyId },
      enabled: enabled && Boolean(vacancyId),
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
}

export function useSuggestions(vacancyId: string, enabled: boolean) {
  return useApiQuery<TalentSuggestion[]>(
    queryKeys.recruitment.suggestions(vacancyId),
    `${BASE}/screenings/suggestions`,
    {
      params: { vacancyId },
      enabled: enabled && Boolean(vacancyId),
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
}

export type ScreeningAction =
  | { kind: 'start'; applicationId: string }
  | { kind: 'batch'; vacancyId: string }
  | { kind: 'retry'; id: string }
  | { kind: 'override'; id: string; score: number; reason: string }
  | { kind: 'apply-profile'; id: string };

export function useScreeningAction() {
  return useApiMutation<unknown, ScreeningAction>(
    (v) => {
      switch (v.kind) {
        case 'start':
          return apiClient.post(
            `${BASE}/screenings/applications/${v.applicationId}`,
          );
        case 'batch':
          return apiClient.post(`${BASE}/screenings/vacancies/${v.vacancyId}`);
        case 'retry':
          return apiClient.post(`${BASE}/screenings/${v.id}/retry`);
        case 'override':
          return apiClient.post(`${BASE}/screenings/${v.id}/override`, {
            score: v.score,
            reason: v.reason,
          });
        case 'apply-profile':
          return apiClient.post(`${BASE}/screenings/${v.id}/apply-profile`);
      }
    },
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Propostas ─────────────────────────────────────────────────────────────

export interface OfferListParams {
  page: number;
  limit: number;
  status?: string;
  applicationId?: string;
}

export function useOffers(params: OfferListParams) {
  return useApiQuery<Paginated<Offer>>(
    queryKeys.recruitment.offers({ ...params }),
    `${BASE}/offers`,
    { params: { ...params }, staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useOffer(id: string | null) {
  return useApiQuery<Offer>(
    queryKeys.recruitment.offer(id ?? ''),
    `${BASE}/offers/${id}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.REALTIME },
  );
}

export interface OfferInput {
  applicationId: string;
  positionTitle: string;
  departmentId?: number;
  salary: number;
  currency?: string;
  allowances?: { name: string; amount: number }[];
  benefits?: string[];
  contractType?: string;
  startDate?: string;
  validUntil?: string;
  specialConditions?: string;
}

export function useSaveOffer(id?: string) {
  return useApiMutation<Offer, OfferInput>(
    (body) => {
      if (!id) return apiClient.post<Offer>(`${BASE}/offers`, body);
      // applicationId não muda numa edição.
      const { applicationId: _a, ...rest } = body;
      return apiClient.patch<Offer>(`${BASE}/offers/${id}`, rest);
    },
    { invalidateKeys: INVALIDATE },
  );
}

export type OfferAction =
  | { action: 'submit' | 'send' | 'cancel' | 'hire' }
  | { action: 'approve' | 'reject' | 'return'; comment?: string }
  | { action: 'negotiate'; salary?: number; message?: string };

export function useOfferAction(id: string) {
  return useApiMutation<Offer, OfferAction>(
    ({ action, ...body }) =>
      apiClient.post<Offer>(`${BASE}/offers/${id}/${action}`, body),
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Referências e validações ──────────────────────────────────────────────

export function useChecks(applicationId: string) {
  return useApiQuery<ReferenceCheck[]>(
    queryKeys.recruitment.checks(applicationId),
    `${BASE}/references/applications/${applicationId}`,
    { staleTime: STALE_TIME.REALTIME },
  );
}

export interface CheckInput {
  applicationId: string;
  kind: string;
  refereeName?: string;
  refereeCompany?: string;
  refereePosition?: string;
  refereeContact?: string;
  relationship?: string;
  mandatory?: boolean;
}

export function useCreateCheck() {
  return useApiMutation<ReferenceCheck, CheckInput>(
    (body) => apiClient.post<ReferenceCheck>(`${BASE}/references`, body),
    { invalidateKeys: INVALIDATE },
  );
}

export function useCheckAction() {
  return useApiMutation<
    unknown,
    | { id: string; kind: 'request'; email: string }
    | {
        id: string;
        kind: 'record';
        status: string;
        verdict?: string;
        notes?: string;
      }
    | { id: string; kind: 'delete' }
  >(
    (v) => {
      if (v.kind === 'request') {
        return apiClient.post(`${BASE}/references/${v.id}/request`, {
          email: v.email,
        });
      }
      if (v.kind === 'record') {
        const { id, kind: _k, ...body } = v;
        return apiClient.post(`${BASE}/references/${id}/record`, body);
      }
      return apiClient.delete(`${BASE}/references/${v.id}`);
    },
    { invalidateKeys: INVALIDATE },
  );
}

// ─── Banco de talentos ─────────────────────────────────────────────────────

export function usePools() {
  return useApiQuery<TalentPool[]>(
    queryKeys.recruitment.pools(),
    `${BASE}/talent-pool`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
}

export interface MemberListParams {
  page: number;
  limit: number;
  q?: string;
  skills?: string;
  location?: string;
}

export function usePoolMembers(poolId: string, params: MemberListParams) {
  return useApiQuery<Paginated<PoolMember>>(
    queryKeys.recruitment.poolMembers(poolId, { ...params }),
    `${BASE}/talent-pool/${poolId}/members`,
    {
      params: { ...params },
      enabled: Boolean(poolId),
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
}

export function usePoolSkills(poolId: string) {
  return useApiQuery<string[]>(
    queryKeys.recruitment.poolSkills(poolId),
    `${BASE}/talent-pool/${poolId}/skills`,
    { enabled: Boolean(poolId), staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useRetention() {
  return useApiQuery<RetentionItem[]>(
    queryKeys.recruitment.retention(),
    `${BASE}/talent-pool/retention`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useInternalMobility() {
  return useApiQuery<InternalVacancyItem[]>(
    queryKeys.recruitment.internalMobility(),
    `${BASE}/talent-pool/internal-mobility`,
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
}

export type PoolAction =
  | { kind: 'create'; name: string; description?: string; poolKind?: string }
  | { kind: 'delete'; id: string }
  | { kind: 'add-member'; poolId: string; candidateId: string; notes?: string }
  | { kind: 'remove-member'; poolId: string; memberId: string }
  | { kind: 'campaign'; poolId: string; subject: string; body: string }
  | { kind: 'ask-renewal'; candidateId: string }
  | { kind: 'purge'; candidateIds: string[] };

export function usePoolAction() {
  return useApiMutation<unknown, PoolAction>(
    (v) => {
      switch (v.kind) {
        case 'create':
          return apiClient.post(`${BASE}/talent-pool`, {
            name: v.name,
            description: v.description,
            kind: v.poolKind,
          });
        case 'delete':
          return apiClient.delete(`${BASE}/talent-pool/${v.id}`);
        case 'add-member':
          return apiClient.post(`${BASE}/talent-pool/${v.poolId}/members`, {
            candidateId: v.candidateId,
            notes: v.notes,
          });
        case 'remove-member':
          return apiClient.delete(
            `${BASE}/talent-pool/${v.poolId}/members/${v.memberId}`,
          );
        case 'campaign':
          return apiClient.post(`${BASE}/talent-pool/${v.poolId}/campaign`, {
            subject: v.subject,
            body: v.body,
          });
        case 'ask-renewal':
          return apiClient.post(
            `${BASE}/talent-pool/retention/${v.candidateId}/ask-renewal`,
          );
        case 'purge':
          return apiClient.post(`${BASE}/talent-pool/retention/purge`, {
            candidateIds: v.candidateIds,
          });
      }
    },
    { invalidateKeys: INVALIDATE },
  );
}

export function useMyReferrals() {
  return useApiQuery<MyReferral[]>(
    queryKeys.recruitment.myReferrals(),
    `${BASE}/talent-pool/referrals/mine`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
}

export function useRefer() {
  return useApiMutation<
    unknown,
    { fullName: string; email: string; note?: string }
  >((body) => apiClient.post(`${BASE}/talent-pool/referrals`, body), {
    invalidateKeys: INVALIDATE,
  });
}

// ─── Analytics ─────────────────────────────────────────────────────────────

export interface AnalyticsParams {
  from?: string;
  to?: string;
  departmentId?: number;
  vacancyId?: string;
}

export function useAnalytics(params: AnalyticsParams) {
  return useApiQuery<RecruitmentAnalytics>(
    queryKeys.recruitment.analytics({ ...params }),
    `${BASE}/analytics`,
    { params: { ...params }, staleTime: STALE_TIME.SEMI_STATIC },
  );
}
