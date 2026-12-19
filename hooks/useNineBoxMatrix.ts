// hooks/useNineBoxMatrix.ts
// Matriz 9 Box calculada no backend (Performance x Potencial 0-100, a partir
// das avaliações de desempenho aprovadas): períodos, cartões e drill-down.
// Endpoints: /evaluation360/analytics/nine-box/{periods,matrix,employees}.
// Só ADMIN/RH (espelha @Roles do controller).

'use client';

import type {
  NineBoxEmployee,
  NineBoxMatrix,
  NineBoxPeriod,
} from '@/components/development-plans/types';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useHasRole } from '@/hooks/useCurrentRole';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { ADMIN_ROLES } from '@/lib/roles';

const NINE_BOX_ROLES: readonly string[] = ADMIN_ROLES;
const BASE = '/evaluation360/analytics/nine-box';

export type NineBoxFilters = {
  cycleId?: number;
  year?: number;
  semester?: number;
  from?: string;
  to?: string;
  departmentId?: number;
};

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
      params: filters,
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
