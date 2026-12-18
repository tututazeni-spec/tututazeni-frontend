// hooks/useRecruitment.ts
// Dados do módulo Recrutamento (docs/recrutamento.md): queries e mutações das
// abas já implementadas. Toda a invalidação passa por queryKeys.recruitment.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  Paginated,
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
