// hooks/useRecruitment.ts
// Dados do módulo Recrutamento (docs/recrutamento.md): queries e mutações das
// abas já implementadas. Toda a invalidação passa por queryKeys.recruitment.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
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
  url?: string;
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
  tags?: string[];
  expectedSalary?: number;
  availability?: string;
  mobility?: string;
  source?: string;
  sourceDetail?: string;
  consentObtained: boolean;
}

export function useCreateCandidate() {
  return useApiMutation<CandidateDetail, CandidateInput>(
    (body) => apiClient.post<CandidateDetail>(`${BASE}/candidates`, body),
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
  >(
    (v) => {
      switch (v.action) {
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
