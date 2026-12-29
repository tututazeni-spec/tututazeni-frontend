// components/executive-reports/ArchivePanel.tsx
// "Histórico & Arquivo" (docs/Executive_Reports.md §2, §7 e §12.4): relatórios
// gerados com modelo, versão do modelo e das fórmulas, filtros aplicados,
// autor, data, número de consultas, e exportação PDF/Excel/CSV.

'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Archive, Eye } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryError } from '@/components/ui/QueryError';
import { Skeleton } from '@/components/ui/Skeleton';
import { DeleteReportButton } from './DeleteReportButton';
import { ExportButtons } from './ExportButtons';
import { SectionTables } from './SectionTable';
import { STATUS_CFG, STATUS_INTENT, reportTitle } from './constants';
import type { ReportStatus } from './types';
import type {
  ArchiveResponse,
  OmittedSection,
  ReportSection,
} from './reportTypes';

const ACTION_CLS =
  'rounded-pill border border-brand-line bg-brand-soft text-brand-ink';

interface StoredContent {
  meta: { title: string; periodLabel: string };
  sections: ReportSection[];
  omitted: OmittedSection[];
}

function filtersSummary(filters: ArchiveResponse['data'][number]['filters']) {
  const a = filters?.applied;
  if (!a) return '—';
  const parts: string[] = [];
  if (a.period) parts.push(String(a.period));
  if (a.compareWith) parts.push(`vs ${String(a.compareWith)}`);
  if (a.unitId) parts.push(`unidade ${String(a.unitId)}`);
  if (a.departmentId) parts.push(`dep. ${String(a.departmentId)}`);
  if (a.positionId) parts.push(`cargo ${String(a.positionId)}`);
  if (a.contractType) parts.push(String(a.contractType));
  return parts.join(' · ') || '—';
}

function StoredReport({ id }: { id: number }) {
  const q = useApiQuery<StoredContent>(
    ['executive-reports', 'content', id],
    `/executive-reports/${id}/content`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
  if (q.isLoading)
    return (
      <Skeleton
        rows={1}
        wrapperClassName="animate-pulse"
        itemClassName="h-32 rounded-card bg-surface-sunken"
      />
    );
  if (q.error || !q.data)
    return <QueryError error={q.error} onRetry={() => q.refetch()} />;
  return <SectionTables sections={q.data.sections} omitted={q.data.omitted} />;
}

export function ArchivePanel() {
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  // Relatórios com as linhas de contexto (modelo, filtros) visíveis.
  // Por predefinição estão ocultas; a imagem do cartão mostra-as.
  const [shown, setShown] = useState<ReadonlySet<number>>(new Set());
  const toggleDetails = (id: number) =>
    setShown((cur) => {
      const next = new Set(cur);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const params = { page, limit: 10 };
  const q = useApiQuery<ArchiveResponse>(
    queryKeys.executiveReports.archive(params),
    '/executive-reports/archive',
    { params, staleTime: STALE_TIME.DYNAMIC },
  );

  if (q.isLoading)
    return (
      <Skeleton
        rows={3}
        wrapperClassName="space-y-3 animate-pulse"
        itemClassName="h-24 rounded-card bg-surface-sunken"
      />
    );
  if (q.error || !q.data)
    return <QueryError error={q.error} onRetry={() => q.refetch()} />;

  if (q.data.data.length === 0)
    return (
      <EmptyState
        icon={Archive}
        title="Arquivo vazio"
        description="Os relatórios gerados a partir dos modelos, do construtor ou dos agendamentos ficam aqui, com o contexto da geração."
      />
    );

  return (
    <div className="space-y-3">
      {q.data.data.map((r) => (
        <Card
          key={r.id}
          className="overflow-hidden rounded-panel border-brand-line bg-gradient-to-r from-surface to-brand-soft"
        >
          <div className="relative flex flex-wrap items-center gap-3 p-4 sm:pl-32">
            <Button
              type="button"
              intent="ghost"
              aria-expanded={shown.has(r.id)}
              aria-controls={`arquivo-detalhes-${r.id}`}
              aria-label={`${shown.has(r.id) ? 'Ocultar' : 'Mostrar'} informações de ${r.title}`}
              title={
                shown.has(r.id) ? 'Ocultar informações' : 'Mostrar informações'
              }
              onClick={() => toggleDetails(r.id)}
              className="absolute inset-y-0 left-0 hidden w-28 cursor-pointer rounded-none p-0 hover:bg-transparent focus-visible:ring-inset focus-visible:ring-offset-0 active:translate-y-0 sm:block"
            >
              <Image
                src="/images/agendamento-ilustracao.png"
                alt=""
                fill
                sizes="112px"
                className="object-cover object-left"
              />
            </Button>
            <Badge
              solid
              intent={STATUS_INTENT[r.status as ReportStatus] ?? 'neutral'}
              className="absolute right-4 top-3 text-white"
            >
              {STATUS_CFG[r.status as ReportStatus]?.label ??
                'Estado desconhecido'}
            </Badge>

            <div className="min-w-0 flex-1 border-l border-brand-muted pl-3">
              <div className="flex flex-wrap items-center gap-2 pr-24">
                <span className="font-body text-sm font-semibold text-brand-ink">
                  {reportTitle(r.title)}
                </span>
                {r.schedule && (
                  <Badge solid intent="info" dot={false} className="text-white">
                    Agendado: {r.schedule.name}
                  </Badge>
                )}
                {r.confidentiality === 'RESTRICTED' && (
                  <Badge
                    solid
                    intent="danger"
                    dot={false}
                    className="text-white"
                  >
                    Restrito
                  </Badge>
                )}
              </div>
              <div
                id={`arquivo-detalhes-${r.id}`}
                className={shown.has(r.id) ? undefined : 'sm:hidden'}
              >
                <p className="mt-1 font-body text-xs text-brand-ink">
                  Modelo {r.templateCode ?? 'n/d'}
                  {r.templateVersion ? ` v${r.templateVersion}` : ''} · Fórmulas
                  v{r.formulaVersion ?? 'n/d'} · Período {r.period ?? 'n/d'}
                </p>
                <p className="mt-0.5 font-body text-xs text-brand-ink">
                  Filtros: {filtersSummary(r.filters)} · Gerado por{' '}
                  {r.generatedBy.fullName} em{' '}
                  {new Date(r.createdAt).toLocaleString('pt-PT')} ·{' '}
                  {r._count.accessLogs} consulta(s)
                </p>
              </div>
            </div>

            <div className="relative ml-auto flex items-center gap-2 self-end">
              <Button
                intent="ghost"
                size="sm"
                className={ACTION_CLS}
                onClick={() => setOpenId(openId === r.id ? null : r.id)}
              >
                <Eye size={14} strokeWidth={1.75} />
                {openId === r.id ? 'Fechar' : 'Ver conteúdo'}
              </Button>
              <ExportButtons
                reportId={r.id}
                className="cursor-pointer rounded-pill bg-brand text-white hover:bg-brand-hover"
              />
              <DeleteReportButton
                reportId={r.id}
                status={r.status}
                onDeleted={() => setOpenId(null)}
                className={ACTION_CLS}
              />
            </div>
          </div>
          {openId === r.id && (
            <div className="border-t border-brand-line bg-surface p-4">
              <StoredReport id={r.id} />
            </div>
          )}
        </Card>
      ))}

      {q.data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            size="sm"
            intent="ghost"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </Button>
          <span className="font-body text-xs text-ink-muted">
            Página {q.data.page} de {q.data.totalPages}
          </span>
          <Button
            size="sm"
            intent="ghost"
            disabled={page >= q.data.totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Seguinte
          </Button>
        </div>
      )}
    </div>
  );
}
