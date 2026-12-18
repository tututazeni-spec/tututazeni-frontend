// components/compliance/useComplianceExport.ts
// Exportação dos registos do módulo (CSV, Excel e PDF com o logo da organização) pelo helper
// partilhado lib/tableExport. Busca todas as páginas do filtro actual (até um tecto) para que a
// exportação não seja só a página visível.

'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/apiClient';
import { reportError } from '@/lib/errorReporting';
import {
  exportTable,
  type ExportFormat,
  type TableExportInput,
} from '@/lib/tableExport';
import { useToast } from '@/providers/ToastProvider';
import type { Paginated } from './types';

type Params = Record<string, string | number | boolean | undefined>;

/** Tecto de segurança: 50 páginas × 100 linhas. */
const MAX_PAGES = 50;
const PAGE = 100;

/** Percorre uma listagem paginada do backend e junta as linhas. */
export async function fetchAllPages<T>(
  path: string,
  params: Params = {},
): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const res = await apiClient.get<Paginated<T>>(path, {
      params: { ...params, page, limit: PAGE },
    });
    out.push(...res.data);
    if (page >= res.meta.totalPages) break;
  }
  return out;
}

/**
 * `build` devolve o conteúdo a exportar (normalmente depois de `fetchAllPages`).
 * Mostra o estado de «a exportar» e um aviso em caso de falha.
 */
export function useComplianceExport(source: string) {
  const notify = useToast();
  const [exporting, setExporting] = useState(false);

  const run = async (
    format: ExportFormat,
    build: () => Promise<TableExportInput>,
  ) => {
    setExporting(true);
    try {
      await exportTable(format, await build());
    } catch (e) {
      reportError(e, { source: `compliance.${source}.export` });
      notify({ title: 'Não foi possível exportar os dados', intent: 'danger' });
    } finally {
      setExporting(false);
    }
  };

  return { exporting, run };
}
