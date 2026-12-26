// hooks/useNineBoxMatrix.ts
// Matriz 9 Box calculada no backend (Performance x Potencial 0-100, a partir
// das avaliações de desempenho aprovadas): períodos, cartões e drill-down.
// Endpoints: /evaluation360/analytics/nine-box/{periods,matrix,employees}.
// Só ADMIN/RH (espelha @Roles do controller).

'use client';

import type {
  NineBoxConfigView,
  NineBoxEmployee,
  NineBoxHistoryRow,
  NineBoxMatrix,
  NineBoxPeriod,
} from '@/components/development-plans/types';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { useToast } from '@/providers/ToastProvider';
import { useHasRole } from '@/hooks/useCurrentRole';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { ADMIN_ROLES } from '@/lib/roles';

const NINE_BOX_ROLES: readonly string[] = ADMIN_ROLES;
const BASE = '/evaluation360/analytics/nine-box';

export interface NineBoxFilters {
  cycleId?: number;
  year?: number;
  semester?: number;
  from?: string;
  to?: string;
  departmentId?: number;
}

export function useNineBoxMatrix(
  filters: NineBoxFilters,
  drillBox: string | null,
) {
  const canSeeNineBox = useHasRole(NINE_BOX_ROLES);

  const periods = useApiQuery<NineBoxPeriod[]>(
    queryKeys.evaluation360.nineBoxPeriods(),
    `${BASE}/periods`,
    { enabled: canSeeNineBox, staleTime: STALE_TIME.SEMI_STATIC },
  );
  const matrix = useApiQuery<NineBoxMatrix>(
    queryKeys.evaluation360.nineBoxMatrix(filters),
    `${BASE}/matrix`,
    {
      params: { ...filters },
      enabled: canSeeNineBox,
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
  const employeesParams = { ...filters, box: drillBox ?? '' };
  const employees = useApiQuery<NineBoxEmployee[]>(
    queryKeys.evaluation360.nineBoxEmployees(employeesParams),
    `${BASE}/employees`,
    {
      params: employeesParams,
      enabled: canSeeNineBox && !!drillBox,
      staleTime: STALE_TIME.DYNAMIC,
    },
  );

  return {
    canSeeNineBox,
    periods: periods.data ?? [],
    matrix: matrix.data ?? null,
    loading: canSeeNineBox && (periods.isLoading || matrix.isLoading),
    error: matrix.isError,
    employees: employees.data ?? [],
    employeesLoading: employees.isLoading,
  };
}

/** Configuração em vigor (pesos %, limiares, versão). */
export function useNineBoxConfig(enabled: boolean) {
  return useApiQuery<NineBoxConfigView>(
    queryKeys.evaluation360.nineBoxConfig(),
    `${BASE}/config`,
    { enabled, staleTime: STALE_TIME.SEMI_STATIC },
  );
}

export interface NineBoxConfigInput {
  performanceWeights: Record<string, number>;
  potentialWeights: Record<string, number>;
  thresholdMid: number;
  thresholdHigh: number;
  note?: string;
}

// Prefixo comum: invalida períodos, matriz, listas, configuração e histórico.
const NINE_BOX_KEYS = [[...queryKeys.evaluation360.all, 'nine-box']];

/** Guarda pesos/limiares (só ADMIN): nova versão + matriz recalculada. */
export function useUpdateNineBoxConfig(onDone: () => void) {
  const notify = useToast();
  return useApiMutation(
    (input: NineBoxConfigInput) => apiClient.put(`${BASE}/config`, input),
    {
      invalidateKeys: NINE_BOX_KEYS,
      onSuccess: () => {
        notify({ title: 'Configuração guardada', intent: 'success' });
        onDone();
      },
      onError: (e) =>
        notify({
          title: 'Não foi possível guardar a configuração',
          description: e.message,
          intent: 'danger',
        }),
    },
  );
}

/** Guarda a classificação actual no histórico (só regista o que mudou). */
export function useSaveNineBoxSnapshot() {
  const notify = useToast();
  return useApiMutation(
    (filters: NineBoxFilters) =>
      apiClient.post<{ saved: number; unchanged: number }>(
        `${BASE}/recalculate`,
        undefined,
        { params: { ...filters } },
      ),
    {
      invalidateKeys: NINE_BOX_KEYS,
      onSuccess: (r) =>
        notify({
          title: 'Histórico actualizado',
          description: `${r.saved} classificação(ões) nova(s), ${r.unchanged} sem alterações.`,
          intent: 'success',
        }),
      onError: (e) =>
        notify({
          title: 'Não foi possível actualizar o histórico',
          description: e.message,
          intent: 'danger',
        }),
    },
  );
}

/** Evolução de um colaborador entre períodos. */
export function useNineBoxHistory(userId: number | null) {
  return useApiQuery<NineBoxHistoryRow[]>(
    queryKeys.evaluation360.nineBoxHistory(userId ?? 0),
    `${BASE}/history/${userId}`,
    { enabled: userId !== null, staleTime: STALE_TIME.DYNAMIC },
  );
}
