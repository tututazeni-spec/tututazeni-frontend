// components/executive-reports/DetailView.tsx
// Vista "Detalhe do Relatório": header com workflow, semáforo de
// KPIs e tabs (KPIs/narrativa/plano de acção). Extraído de
// app/(platform)/executive-reports/page.tsx.

'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, Lock, Trash2, Calendar } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDate as fmtDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { STATUS_CFG, STATUS_INTENT, reportTitle } from './constants';
import { KpiCard } from './KpiCard';
import type { Report } from './types';

interface DetailViewProps {
  reportId: number;
  onBack: () => void;
  onDeleted: () => void;
}

const NARRATIVE_BLOCKS = [
  {
    key: 'achievements',
    label: 'Conquistas do período',
    cls: 'bg-surface border-ink',
  },
  {
    key: 'risks',
    label: 'Riscos identificados',
    cls: 'bg-surface border-ink',
  },
  {
    key: 'recommendations',
    label: 'Recomendações',
    cls: 'bg-surface border-ink',
  },
] as const;

// Rótulos PT-PT do nível de confidencialidade (enum ReportConfidentiality
// devolvido em inglês pelo backend). Traduz-se só na apresentação.
const CONFIDENTIALITY_LABEL: Record<string, string> = {
  PUBLIC: 'PÚBLICO',
  INTERNAL: 'INTERNO',
  CONFIDENTIAL: 'CONFIDENCIAL',
  RESTRICTED: 'RESTRITO',
};

export function DetailView({ reportId, onBack, onDeleted }: DetailViewProps) {
  const notify = useToast();
  const confirm = useConfirm();
  const [activeTab, setActiveTab] = useState<'kpis' | 'narrative' | 'actions'>(
    'kpis',
  );

  const { data: report, isLoading: loading } = useApiQuery<Report>(
    queryKeys.executiveReports.detail(reportId),
    `/executive-reports/${reportId}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const workflowMutation = useApiMutation(
    (action: string) => {
      if (action === 'submit')
        return apiClient.patch(`/executive-reports/${reportId}/submit`, {});
      return apiClient.patch(`/executive-reports/${reportId}/publish`, {});
    },
    {
      invalidateKeys: [queryKeys.executiveReports.detail(reportId)],
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );
  const submitting = workflowMutation.isPending;
  const handleWorkflow = (action: string) => workflowMutation.mutate(action);

  const deleteMutation = useApiMutation(
    () => apiClient.delete(`/executive-reports/${reportId}`),
    {
      invalidateKeys: [queryKeys.executiveReports.all],
      onSuccess: () => {
        notify({ title: 'Rascunho eliminado', intent: 'success' });
        onDeleted();
      },
      onError: (e) => notify({ title: e.message, intent: 'danger' }),
    },
  );
  const deleting = deleteMutation.isPending;
  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Eliminar este rascunho?',
      message:
        'Este relatório e todos os seus KPIs serão apagados definitivamente. Esta acção não pode ser revertida.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (ok) deleteMutation.mutate(undefined);
  };

  if (loading || !report)
    return (
      <Skeleton
        rows={6}
        wrapperClassName="space-y-3"
        itemClassName="skeleton-shimmer h-16 rounded-card"
      />
    );

  return (
    <div>
      <Button intent="ghost" size="sm" onClick={onBack} className="mb-5">
        <ArrowLeft size={14} strokeWidth={1.75} />
        Voltar
      </Button>

      {/* Header */}
      <Card className="mb-5 overflow-hidden rounded-panel border-brand-line bg-gradient-to-r from-surface to-brand-soft">
        <div className="relative p-6 sm:pl-52 lg:pl-72">
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 hidden w-48 sm:block lg:w-64"
          >
            <Image
              src="/images/agendamento-ilustracao.svg"
              sizes="256px"
              alt=""
              fill
              className="object-cover object-left"
            />
          </div>
          <Badge
            solid
            intent={STATUS_INTENT[report.status]}
            className="absolute right-4 top-3 text-white"
          >
            {STATUS_CFG[report.status].label}
          </Badge>

          <div className="border-l border-brand-muted pl-3">
            <div className="mb-2 flex flex-wrap items-center gap-2 pr-28">
              <span className="flex items-center gap-1 font-body text-xs text-brand-ink">
                <Lock size={12} strokeWidth={1.75} aria-hidden />
                {CONFIDENTIALITY_LABEL[report.confidentiality] ??
                  report.confidentiality}
              </span>
            </div>
            <h1 className="font-display text-xl font-bold text-brand-ink">
              {reportTitle(report.title)}
            </h1>
            {report.subtitle && (
              <p className="mt-0.5 font-body text-sm text-brand-ink">
                {report.subtitle}
              </p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-xs text-brand-ink">
              <span className="flex items-center gap-1.5">
                <Avatar
                  name={report.generatedBy.fullName}
                  url={report.generatedBy.avatarUrl ?? undefined}
                  size="sm"
                />
                {report.generatedBy.fullName}
              </span>
              {report.period && (
                <>
                  <span aria-hidden className="h-4 w-px bg-brand-muted" />
                  <span className="inline-flex items-center gap-1">
                    <Calendar size={12} strokeWidth={1.75} /> {report.period}
                  </span>
                </>
              )}
              {report.publishedAt && (
                <span>Publicado: {fmtDate(report.publishedAt)}</span>
              )}
            </div>
          </div>

          {/* Workflow buttons */}
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            {report.status === 'DRAFT' && (
              <>
                <Button
                  intent="ghost"
                  size="sm"
                  onClick={handleDelete}
                  disabled={submitting || deleting}
                  className="rounded-pill border border-brand-line bg-brand-soft text-brand-ink"
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                  Eliminar
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleWorkflow('submit')}
                  disabled={submitting || deleting}
                  className="rounded-pill"
                >
                  Submeter para revisão →
                </Button>
              </>
            )}
            {report.status === 'APPROVED' && (
              <Button
                intent="success"
                size="sm"
                onClick={() => handleWorkflow('publish')}
                disabled={submitting}
                className="rounded-pill"
              >
                Publicar ✓
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as typeof activeTab)}
      >
        <TabsList className="mb-5 w-fit">
          <TabsTrigger value="kpis">KPIs</TabsTrigger>
          <TabsTrigger value="narrative">Narrativa</TabsTrigger>
          <TabsTrigger value="actions">Plano de Acção</TabsTrigger>
        </TabsList>

        <TabsContent value="kpis">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {report.metrics.map((m) => (
              <KpiCard key={m.id} metric={m} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="narrative">
          <div className="space-y-4">
            {report.narrative && (
              <Card className="p-5">
                <div className="mb-3 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
                  Narrativa Executiva
                </div>
                <p className="whitespace-pre-line font-body text-sm leading-relaxed text-ink">
                  {report.narrative}
                </p>
              </Card>
            )}

            {NARRATIVE_BLOCKS.map(({ key, label, cls }) => {
              const items = report[key];
              return (
                items.length > 0 && (
                  <div key={key} className={cn('rounded-card border p-5', cls)}>
                    <div className="mb-3 font-body text-xs font-semibold text-ink">
                      {label}
                    </div>
                    <ul className="space-y-1.5">
                      {items.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 font-body text-sm text-ink"
                        >
                          <span className="mt-0.5 flex-shrink-0 text-ink-faint">
                            {i + 1}.
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="actions">
          <div className="space-y-3">
            {report.nextSteps.length > 0 ? (
              <Card className="p-5">
                <div className="mb-3 font-body text-xs font-medium uppercase tracking-wide text-ink-label">
                  Próximos Passos
                </div>
                <div className="space-y-2">
                  {report.nextSteps.map((step, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-control bg-surface-sunken p-3"
                    >
                      <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary font-body text-xs font-bold text-canvas">
                        {i + 1}
                      </span>
                      <p className="font-body text-sm text-ink">{step}</p>
                    </div>
                  ))}
                </div>
              </Card>
            ) : (
              <div className="rounded-card border border-dashed border-border-strong py-8 text-center font-body text-sm text-ink-faint">
                Sem próximos passos definidos
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
