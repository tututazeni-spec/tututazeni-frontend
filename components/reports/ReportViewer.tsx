// components/reports/ReportViewer.tsx
// Vista de execução de um template: filtros de data/departamento e
// resultado. Extraído de app/(platform)/reports/page.tsx.

'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ArrowLeft, BarChart2, RefreshCw } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { friendlyMessage, reportError } from '@/lib/errorReporting';
import { downloadCsvAsPdf, downloadFromApi } from '@/lib/download';
import type { ExportFormat } from '@/lib/tableExport';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { REPORT_PATHS } from './constants';
import { defaultRange, formatPayrollRows } from './utils';
import { CatalogOutput } from './CatalogOutput';
import { ReportOutput } from './ReportOutput';
import type { CatalogReport, ReportData, ReportRange, Template } from './types';

interface ReportViewerProps {
  template: Template;
  onBack: () => void;
}

export function ReportViewer({ template, onBack }: ReportViewerProps) {
  const [range, setRange] = useState<ReportRange>(() => ({
    // A retenção precisa de admissões antigas: com 1 mês nenhuma coorte chega
    // aos 6 meses (o backend usa 3 anos, mas as datas enviadas anulam-no).
    ...defaultRange(template.reportKey === 'retention' ? 36 : 1),
    deptId: '',
  }));
  const [submitted, setSubmitted] = useState<ReportRange>(range);

  // Sem caminho próprio = relatório do catálogo (outros módulos).
  const isCatalog = !(template.reportKey in REPORT_PATHS);
  const path = isCatalog
    ? `/reports/catalog/${template.reportKey}`
    : REPORT_PATHS[template.reportKey];
  const params = {
    from: submitted.from,
    to: submitted.to,
    departmentId: submitted.deptId || undefined,
  };
  const {
    data,
    error,
    isLoading: loading,
    refetch,
  } = useApiQuery<ReportData | CatalogReport>(
    queryKeys.reports.view(template.reportKey, params),
    path,
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  const showDepartment = template.byDepartment !== false;
  const { data: departments } = useApiQuery<{
    data: { id: number; name: string }[];
  }>(queryKeys.departments.list({ picker: 'reports' }), '/departments', {
    params: { limit: 200, active: true },
    staleTime: STALE_TIME.STATIC,
    enabled: showDepartment,
  });
  const departmentItems = [
    { value: 'ALL', label: 'Todos os departamentos' },
    ...(departments?.data ?? []).map((d) => ({
      value: String(d.id),
      label: d.name,
    })),
  ];

  const [exporting, setExporting] = useState(false);
  const notify = useToast();
  const exportParams = {
    from: range.from,
    to: range.to,
    departmentId: range.deptId || undefined,
  };
  const exportPath = (format: 'csv' | 'xlsx') =>
    isCatalog
      ? `/reports/catalog/${template.reportKey}/export/${format}`
      : `/reports/export/${template.reportKey}-${format}`;

  async function handleExport(format: ExportFormat) {
    setExporting(true);
    try {
      // O PDF é feito no browser a partir do CSV: mesmos filtros e permissões.
      if (format === 'pdf')
        await downloadCsvAsPdf(exportPath('csv'), {
          params: exportParams,
          title: template.name,
          formatRows: template.reportKey.startsWith('payroll-')
            ? formatPayrollRows
            : undefined,
          filename: template.name
            .normalize('NFD')
            .replace(/\p{Diacritic}/gu, '')
            .replace(/[^a-zA-Z0-9]+/g, '-')
            .toLowerCase(),
        });
      else
        await downloadFromApi(exportPath(format), {
          params: exportParams,
          fallbackName: `relatorio.${format}`,
        });
    } catch (e) {
      reportError(e, { source: 'ReportViewer.export' });
      notify({ title: friendlyMessage(e), intent: 'danger' });
    } finally {
      setExporting(false);
    }
  }

  function run() {
    const unchanged =
      range.from === submitted.from &&
      range.to === submitted.to &&
      range.deptId === submitted.deptId;
    setSubmitted(range);
    if (unchanged) refetch();
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardBody className="flex flex-wrap items-center gap-3">
          <Button intent="ghost" size="sm" onClick={onBack}>
            <ArrowLeft size={14} strokeWidth={1.75} />
            Voltar
          </Button>
          <h3 className="flex-1 font-display font-semibold text-ink">
            {template.name}
          </h3>
          {/* Filters */}
          {showDepartment && (
            <Select
              variant="underline"
              items={departmentItems}
              value={range.deptId || 'ALL'}
              onValueChange={(v) =>
                setRange((r) => ({ ...r, deptId: v === 'ALL' ? '' : v }))
              }
              className="w-56"
            />
          )}
          <Input
            type="date"
            value={range.from}
            onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
            className="text-xs"
          />
          <span className="text-ink-faint">→</span>
          <Input
            type="date"
            value={range.to}
            onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
            className="text-xs"
          />
          <Button size="sm" onClick={run}>
            <RefreshCw size={14} strokeWidth={1.75} />
            Executar
          </Button>
          <ExportMenu onExport={handleExport} loading={exporting} />
        </CardBody>
      </Card>

      {loading ? (
        <Skeleton
          rows={4}
          wrapperClassName="space-y-3"
          itemClassName="skeleton-shimmer h-20 rounded-card"
        />
      ) : error ? (
        <AlertCard
          variant="danger"
          title="Não foi possível executar o relatório"
          message={friendlyMessage(error)}
          onAction={() => refetch()}
          actionLabel="Tentar novamente"
        />
      ) : data ? (
        isCatalog ? (
          <CatalogOutput report={data as CatalogReport} />
        ) : (
          <ReportOutput
            data={data as ReportData}
            reportKey={template.reportKey}
          />
        )
      ) : (
        <EmptyState
          icon={BarChart2}
          title="Sem dados para o período seleccionado"
        />
      )}
    </div>
  );
}
