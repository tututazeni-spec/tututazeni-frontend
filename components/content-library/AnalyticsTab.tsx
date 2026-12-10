// components/content-library/AnalyticsTab.tsx
// Separador "Analytics" — KPIs, distribuição por formato, mais vistos e
// adicionados recentemente. Dados próprios (useApiQuery) + apresentação.
// Extraído de app/(platform)/content-library/page.tsx.
//
// docs/biblioteca.md pedia um separador "Relatórios" dedicado; em vez de
// duplicar navegação optou-se por acrescentar aqui a secção "Compliance de
// Leitura Obrigatória" (GET /documents/compliance-overview) — este
// separador já É o relatório da Biblioteca, só lhe faltava a peça de
// confirmação de leitura dos Documentos Corporativos.

'use client';

import { CheckCircle, Eye, Library, PlayCircle } from 'lucide-react';
import { useComplianceOverview } from '@/components/documents/hooks';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useHasRole } from '@/hooks/useCurrentRole';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Card, CardBody } from '@/components/ui/Card';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  FORMAT_BANNER_CLS,
  FORMAT_BANNER_FALLBACK,
  formatLabel,
} from './constants';
import type { ContentAnalytics } from './types';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateNumeric } from '@/lib/format';

// Uma cor por formato na distribuição (reaproveitada em ciclo se houver mais).
const FORMAT_BAR_COLORS = [
  '#0F1F3D',
  '#2A9D8F',
  '#E9A23B',
  '#D1495B',
  '#6C63B5',
  '#3A86C8',
  '#7FB069',
  '#C77DA3',
];

// Espelha @Roles(...) em GET /documents/compliance-overview.
const COMPLIANCE_ROLES = ['ADMIN', 'RH', 'DIRECTOR'];

export function AnalyticsTab() {
  const { data, isLoading } = useApiQuery<ContentAnalytics>(
    queryKeys.contentLibrary.analytics(),
    '/content-library/analytics/dashboard',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const canSeeCompliance = useHasRole(COMPLIANCE_ROLES);
  const { data: compliance, loading: complianceLoading } =
    useComplianceOverview(canSeeCompliance);

  if (isLoading) return <Skeleton rows={4} />;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <NavyStatCard
          tab="catalogue"
          icon={Library}
          label="Total de Conteúdos"
          value={data?.kpis.totalContent ?? 0}
          tone="blue"
        />
        <NavyStatCard
          tab="catalogue"
          icon={PlayCircle}
          label="Activos"
          value={data?.kpis.activeContent ?? 0}
          tone="green"
        />
        <NavyStatCard
          icon={Eye}
          label="Visualizações"
          value={data?.kpis.totalViews ?? 0}
          tone="orange"
        />
        <NavyStatCard
          icon={CheckCircle}
          label="Conclusões"
          value={data?.kpis.totalCompletions ?? 0}
          tone="red"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Format breakdown */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Distribuição por Formato
          </div>
          <CardBody>
            <div className="space-y-2">
              {(data?.formatBreakdown ?? []).map((f, i) => {
                const total = (data?.formatBreakdown ?? []).reduce(
                  (s, x) => s + x.count,
                  0,
                );
                const pct = total > 0 ? Math.round((f.count / total) * 100) : 0;
                return (
                  <div
                    key={formatLabel(f.format)}
                    className="flex items-center gap-3"
                  >
                    <span
                      className={`w-24 rounded px-1.5 py-0.5 text-center font-body text-micro font-medium ${FORMAT_BANNER_CLS[f.format] ?? FORMAT_BANNER_FALLBACK}`}
                    >
                      {formatLabel(f.format)}
                    </span>
                    <div className="flex-1">
                      <ProgressBar
                        value={pct}
                        color={FORMAT_BAR_COLORS[i % FORMAT_BAR_COLORS.length]}
                        className="h-2"
                      />
                    </div>
                    <span className="w-8 text-right font-body text-xs font-semibold text-ink-muted">
                      {f.count}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>

        {/* Most viewed */}
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Mais Vistos (30 dias)
          </div>
          <CardBody>
            <div className="space-y-3">
              {(data?.mostViewed ?? []).map((v, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="w-4 font-body text-xs font-bold text-ink-faint">
                    #{i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-body text-xs font-medium text-ink">
                      {v.content?.title}
                    </p>
                    {v.content?.type ? (
                      <span
                        className={`mt-0.5 inline-block rounded px-1.5 py-0.5 font-body text-micro font-medium ${FORMAT_BANNER_CLS[v.content.type] ?? FORMAT_BANNER_FALLBACK}`}
                      >
                        {formatLabel(v.content.type)}
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 font-body text-xs font-bold text-primary">
                    {v.weeklyViews} visualizações
                  </span>
                </div>
              ))}
              {(data?.mostViewed ?? []).length === 0 && (
                <EmptyState variant="inline" title="Sem dados ainda" />
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Recently added */}
      {(data?.recentlyAdded?.length ?? 0) > 0 && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Adicionados Recentemente
          </div>
          <CardBody>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {(data?.recentlyAdded ?? []).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 rounded-control p-2 hover:bg-surface-sunken"
                >
                  <span
                    className={`w-20 rounded px-1.5 py-0.5 text-center font-body text-micro font-medium ${FORMAT_BANNER_CLS[c.type] ?? FORMAT_BANNER_FALLBACK}`}
                  >
                    {formatLabel(c.type)}
                  </span>
                  <p className="flex-1 truncate font-body text-sm font-medium text-ink">
                    {c.title}
                  </p>
                  <p className="shrink-0 font-body text-micro text-ink-faint">
                    {formatDateNumeric(c.createdAt)}
                  </p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      {/* Compliance de leitura obrigatória — Documentos Corporativos (ADMIN/RH/DIRECTOR) */}
      {canSeeCompliance && (
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Compliance de Leitura Obrigatória
          </div>
          <CardBody>
            {complianceLoading ? (
              <Skeleton rows={3} />
            ) : compliance.length === 0 ? (
              <EmptyState
                variant="inline"
                title="Nenhum documento exige confirmação de leitura no momento"
              />
            ) : (
              <div className="space-y-3">
                {compliance.map((c) => (
                  <div key={c.id} className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-body text-xs font-medium text-ink">
                        {c.title}
                      </p>
                      <ProgressBar value={c.percentage} className="mt-1 h-2" />
                    </div>
                    <span className="shrink-0 font-body text-xs font-bold text-ink-muted">
                      {c.confirmedCount}/{c.totalRequired} ({c.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
