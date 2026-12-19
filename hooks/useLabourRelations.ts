// hooks/useLabourRelations.ts
// Dados do módulo 11 — Relações Laborais (docs/relacoes-laborais-disciplinar.md).
// Toda a invalidação passa por queryKeys.labourRelations.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  CreateFollowUpBody,
  CreateInfractionBody,
  CreateOccurrenceBody,
  CreateSanctionBody,
  LrInfractionType,
  LrOccurrenceBoard,
  LrOccurrenceDetail,
  LrOccurrenceFilters,
  LrOccurrenceFollowUp,
  LrOccurrenceKpis,
  LrOccurrenceList,
  LrOccurrenceParticipant,
  LrOccurrenceSummary,
  LrOccurrenceType,
  LrSanctionType,
  LrSettings,
  LrSettingsPatch,
  LrTimelineEvent,
  TriageBody,
} from '@/components/labour-relations/types';

const BASE = '/labour-relations';
const INVALIDATE = [queryKeys.labourRelations.all];

export const useLrSettings = (enabled = true) =>
  useApiQuery<LrSettings>(
    queryKeys.labourRelations.area('settings'),
    `${BASE}/settings`,
    { enabled, staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useUpdateLrSettings = () =>
  useApiMutation<LrSettings, LrSettingsPatch>(
    (body) => apiClient.patch<LrSettings>(`${BASE}/settings`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useLrInfractions = () =>
  useApiQuery<LrInfractionType[]>(
    queryKeys.labourRelations.area('infractions'),
    `${BASE}/catalogs/infractions`,
    { params: { includeInactive: true }, staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useCreateLrInfraction = () =>
  useApiMutation<LrInfractionType, CreateInfractionBody>(
    (body) =>
      apiClient.post<LrInfractionType>(`${BASE}/catalogs/infractions`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useToggleLrInfraction = () =>
  useApiMutation<LrInfractionType, { id: string; isActive: boolean }>(
    ({ id, isActive }) =>
      apiClient.patch<LrInfractionType>(`${BASE}/catalogs/infractions/${id}`, {
        isActive,
      }),
    { invalidateKeys: INVALIDATE },
  );

export const useLrSanctions = () =>
  useApiQuery<LrSanctionType[]>(
    queryKeys.labourRelations.area('sanctions'),
    `${BASE}/catalogs/sanctions`,
    { params: { includeInactive: true }, staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useCreateLrSanction = () =>
  useApiMutation<LrSanctionType, CreateSanctionBody>(
    (body) =>
      apiClient.post<LrSanctionType>(`${BASE}/catalogs/sanctions`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useToggleLrSanction = () =>
  useApiMutation<LrSanctionType, { id: string; isActive: boolean }>(
    ({ id, isActive }) =>
      apiClient.patch<LrSanctionType>(`${BASE}/catalogs/sanctions/${id}`, {
        isActive,
      }),
    { invalidateKeys: INVALIDATE },
  );

// ── 11.3 Ocorrências ──
const OCC = `${BASE}/occurrences`;

export const useLrOccurrenceTypes = () =>
  useApiQuery<LrOccurrenceType[]>(
    queryKeys.labourRelations.area('occurrence-types'),
    `${OCC}/types`,
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useLrOccurrenceKpis = () =>
  useApiQuery<LrOccurrenceKpis>(
    queryKeys.labourRelations.area('occurrence-kpis'),
    `${OCC}/kpis`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrences = (filters: LrOccurrenceFilters) =>
  useApiQuery<LrOccurrenceList>(
    queryKeys.labourRelations.area('occurrences', filters),
    OCC,
    { params: { ...filters }, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrenceBoard = (
  filters: Omit<LrOccurrenceFilters, 'status' | 'page'>,
  enabled: boolean,
) =>
  useApiQuery<LrOccurrenceBoard>(
    queryKeys.labourRelations.area('occurrence-board', filters),
    `${OCC}/board`,
    { params: { ...filters }, enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrenceQueue = (enabled: boolean) =>
  useApiQuery<LrOccurrenceSummary[]>(
    queryKeys.labourRelations.area('occurrence-queue'),
    `${OCC}/queue`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrence = (id: string) =>
  useApiQuery<LrOccurrenceDetail>(
    queryKeys.labourRelations.area('occurrence', id),
    `${OCC}/${id}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrenceTimeline = (id: string) =>
  useApiQuery<LrTimelineEvent[]>(
    queryKeys.labourRelations.area('occurrence-timeline', id),
    `${OCC}/${id}/timeline`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useCreateLrOccurrence = () =>
  useApiMutation<LrOccurrenceDetail, CreateOccurrenceBody>(
    (body) => apiClient.post<LrOccurrenceDetail>(OCC, body),
    { invalidateKeys: INVALIDATE },
  );

export const useTriageLrOccurrence = (id: string) =>
  useApiMutation<LrOccurrenceDetail, TriageBody>(
    (body) => apiClient.post<LrOccurrenceDetail>(`${OCC}/${id}/triage`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useResolveLrOccurrence = (id: string) =>
  useApiMutation<LrOccurrenceDetail, { notes: string }>(
    (body) => apiClient.post<LrOccurrenceDetail>(`${OCC}/${id}/resolve`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useVoidLrOccurrence = (id: string) =>
  useApiMutation<LrOccurrenceDetail, { reason: string }>(
    (body) => apiClient.post<LrOccurrenceDetail>(`${OCC}/${id}/void`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useAddLrFollowUp = (id: string) =>
  useApiMutation<LrOccurrenceFollowUp, CreateFollowUpBody>(
    (body) =>
      apiClient.post<LrOccurrenceFollowUp>(`${OCC}/${id}/follow-ups`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useUpdateLrFollowUp = (id: string) =>
  useApiMutation<
    LrOccurrenceFollowUp,
    { followUpId: string; done?: boolean; outcome?: string }
  >(
    ({ followUpId, ...body }) =>
      apiClient.patch<LrOccurrenceFollowUp>(
        `${OCC}/${id}/follow-ups/${followUpId}`,
        body,
      ),
    { invalidateKeys: INVALIDATE },
  );

export const useMarkLrParticipantInformed = (id: string) =>
  useApiMutation<LrOccurrenceParticipant, string>(
    (participantId) =>
      apiClient.post<LrOccurrenceParticipant>(
        `${OCC}/${id}/participants/${participantId}/informed`,
        {},
      ),
    { invalidateKeys: INVALIDATE },
  );
