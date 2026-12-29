// components/executive-reports/TabExportMenu.tsx
// Botão «Exportar» (lista CSV/Excel/PDF) do separador activo.

'use client';

import { useState } from 'react';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { exportTable, type ExportFormat } from '@/lib/tableExport';
import { useToast } from '@/providers/ToastProvider';
import type { ExecutiveFilters, ExecutiveTabId } from './dashboardTypes';
import { loadTabBlocks, mergeBlocks } from './tabExport';

export interface TabExportMenuProps {
  tab: ExecutiveTabId;
  label: string;
  filters: ExecutiveFilters;
}

export function TabExportMenu({ tab, label, filters }: TabExportMenuProps) {
  const notify = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (format: ExportFormat) => {
    setBusy(true);
    try {
      const table = mergeBlocks(await loadTabBlocks(tab, filters));
      if (table.rows.length === 0) {
        notify({ title: 'Não há dados para exportar', intent: 'info' });
        return;
      }
      await exportTable(format, {
        title: `Relatórios executivos — ${label}`,
        ...table,
      });
    } catch (e) {
      notify({
        title: e instanceof Error ? e.message : 'Falha na exportação',
        intent: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  return <ExportMenu onExport={run} loading={busy} />;
}
