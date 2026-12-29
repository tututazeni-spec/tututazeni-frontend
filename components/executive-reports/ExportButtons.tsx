// components/executive-reports/ExportButtons.tsx
// Botão «Exportar» (lista CSV / Excel / PDF) de um relatório guardado.

'use client';

import { useState } from 'react';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { useToast } from '@/providers/ToastProvider';
import { downloadReport } from './exportDownload';
import type { ExportFormat } from './reportTypes';

interface ExportButtonsProps {
  reportId: number;
  className?: string;
}

export function ExportButtons({ reportId, className }: ExportButtonsProps) {
  const notify = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (format: ExportFormat) => {
    setBusy(true);
    try {
      await downloadReport(reportId, format);
    } catch (e) {
      notify({
        title: e instanceof Error ? e.message : 'Falha na exportação',
        intent: 'danger',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ExportMenu
      loading={busy}
      className={className}
      onExport={(format) => run(format.toUpperCase() as ExportFormat)}
    />
  );
}
