// components/reports/ReportViewer.tsx
// Vista de execução de um template: filtros de data/departamento e
// resultado. Extraído de app/(platform)/reports/page.tsx.

'use client';

import { useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { ArrowLeft, BarChart2, Download, RefreshCw } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { friendlyMessage } from '@/lib/errorReporting';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button, buttonVariants } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { REPORT_PATHS } from './constants';
import { defaultRange } from './utils';
import { CatalogOutput } from './CatalogOutput';
import { ReportOutput } from './ReportOutput';
import type { CatalogReport, ReportData, ReportRange, Template } from './types';

interface ReportViewerProps {
  template: Template;
  onBack: () => void;
}

export function ReportViewer({ template, onBack }: ReportViewerProps) {
  const [range, setRange] = useState<ReportRange>(() => ({
    ...defaultRange(1),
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

  const exportQuery = new URLSearchParams({
    from: range.from,
    to: range.to,
    ...(range.deptId ? { departmentId: range.deptId } : {}),
  }).toString();
  const exportHref = (format: 'csv' | 'xlsx') =>
    isCatalog
      ? `/api/reports/catalog/${template.reportKey}/export/${format}?${exportQuery}`
      : `/api/reports/export/${template.reportKey}-${format}?${exportQuery}`;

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
          <a
            href={exportHref('csv')}
            className={buttonVariants({ intent: 'secondary', size: 'sm' })}
          >
            <Download size={14} strokeWidth={1.75} />
            CSV
          </a>
          <a
            href={exportHref('xlsx')}
            className={buttonVariants({ intent: 'secondary', size: 'sm' })}
          >
            <Download size={14} strokeWidth={1.75} />
            XLSX
          </a>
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
