// hooks/useTimeAttendance.ts
// Dados do módulo Time & Attendance (docs/assiduidade-horarios.md). Um par de hooks genéricos e
// tipados cobre todas as abas: o caminho é a fonte de verdade do endpoint (`/time-attendance/...`)
// e toda a invalidação passa por queryKeys.timeAttendance.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { saveBlob } from '@/lib/download';
import type { CsvFile } from '@/components/attendance/ta/types';

const BASE = '/time-attendance';
const INVALIDATE = [queryKeys.timeAttendance.all, queryKeys.attendance.all];

export type TaParams = Record<
  string,
  string | number | boolean | null | undefined
>;

interface TaQueryOptions {
  enabled?: boolean;
  staleTime?: number;
  refetchInterval?: number;
}

/** GET tipado e cacheado de `/time-attendance{path}`. */
export function useTa<T>(
  path: string,
  params?: TaParams,
  options?: TaQueryOptions,
) {
  return useApiQuery<T>(
    queryKeys.timeAttendance.q(path, params),
    `${BASE}${path}`,
    {
      params,
      staleTime: STALE_TIME.DYNAMIC,
      ...options,
    },
  );
}

type Method = 'post' | 'put' | 'patch' | 'delete';

/**
 * Mutação (POST/PUT/PATCH/DELETE) com invalidação de todo o módulo ao concluir.
 * O backend rejeita propriedades desconhecidas (forbidNonWhitelisted): quando as variáveis
 * incluem o id do recurso (usado só para o caminho), passe `bodyOf` para o retirar do corpo.
 * Sem `bodyOf`, o corpo são as próprias variáveis se forem um objecto (senão, nenhum).
 */
export function useTaMutation<TVars = void, TRes = unknown>(
  method: Method,
  path: string | ((vars: TVars) => string),
  bodyOf?: (vars: TVars) => unknown,
) {
  return useApiMutation<TRes, TVars>(
    (vars) => {
      const p = `${BASE}${typeof path === 'function' ? path(vars) : path}`;
      if (method === 'delete') return apiClient.delete<TRes>(p);
      const body = bodyOf
        ? bodyOf(vars)
        : vars !== null && typeof vars === 'object'
          ? vars
          : undefined;
      return apiClient[method]<TRes>(p, body);
    },
    { invalidateKeys: INVALIDATE },
  );
}

/** Descarrega um CSV devolvido pelo backend (com BOM para o Excel ler os acentos). */
export function saveCsvFile(file: CsvFile): void {
  saveBlob(
    new Blob(['\ufeff', file.csv], { type: 'text/csv;charset=utf-8' }),
    file.filename,
  );
}

/** Descarrega um ficheiro JSON devolvido pelo backend (exportação dos próprios dados). */
export function saveJsonFile(file: { filename: string; data: unknown }): void {
  saveBlob(
    new Blob([JSON.stringify(file.data, null, 2)], {
      type: 'application/json;charset=utf-8',
    }),
    file.filename,
  );
}

export function saveIcsFile(file: { filename: string; ics: string }): void {
  saveBlob(
    new Blob([file.ics], { type: 'text/calendar;charset=utf-8' }),
    file.filename,
  );
}

/** Pede um export (CSV em JSON) ao backend e grava o ficheiro. */
export async function downloadTaCsv(
  path: string,
  params?: TaParams,
): Promise<void> {
  const file = await apiClient.get<CsvFile>(`${BASE}${path}`, { params });
  saveCsvFile(file);
}

/** Pede um export em JSON ao backend e grava o ficheiro. */
export async function downloadTaJson(path: string): Promise<void> {
  const file = await apiClient.get<{ filename: string; data: unknown }>(
    `${BASE}${path}`,
  );
  saveJsonFile(file);
}
