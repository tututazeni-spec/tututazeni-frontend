// hooks/useLabourRelations.ts
// Dados do módulo 11 — Relações Laborais (docs/relacoes-laborais-disciplinar.md).
// Toda a invalidação passa por queryKeys.labourRelations.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  CreateInfractionBody,
  CreateSanctionBody,
  LrInfractionType,
  LrSanctionType,
  LrSettings,
  LrSettingsPatch,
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
