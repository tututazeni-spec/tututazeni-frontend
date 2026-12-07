// components/evaluation/SettingsTab.tsx
// Separador "Configurações" (docs/modulo_evaluation.md ponto 12) — vista
// agregada e só de leitura sobre a configuração que já existe por peça
// (Escalas/Critérios/Modelos têm CRUD próprio nos separadores dedicados) +
// as listas fixas dos enums do domínio (tipos, estados, fluxo de aprovação,
// visibilidade). Não inventa um mecanismo novo de configuração para o que
// já é código em vez de dados configuráveis — ver evaluation.service.ts
// getSettings().

'use client';

import { FileText, ListChecks, Ruler } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { Skeleton } from '@/components/ui/Skeleton';
import { QueryError } from '@/components/ui/QueryError';
import {
  PURPOSE_LABEL,
  STAGE_LABEL,
  STATUS_MAP,
  TYPE_LABEL,
} from './constants';
import type { EvaluationSettings } from './types';
import { EmptyState } from '@/components/ui/EmptyState';

/** Estados do ciclo em cor sólida com letras brancas. */
const STATUS_SOLID: Record<string, string> = {
  DRAFT: 'bg-ink-muted text-white',
  PUBLISHED: 'bg-info text-white',
  ACTIVE: 'bg-success text-white',
  PAUSED: 'bg-warning text-white',
  CALIBRATING: 'bg-warning text-white',
  COMPLETED: 'bg-primary text-white',
  ARCHIVED: 'bg-ink-muted text-white',
};

const VISIBILITY_LABEL: Record<string, string> = {
  MANAGER_ONLY: 'Apenas o gestor',
  SELF_AND_MANAGER: 'Colaborador e gestor',
  HR_ONLY: 'Apenas RH',
  ALL: 'Todos os intervenientes',
};

export function SettingsTab() {
  const { data, isLoading, error, refetch } = useApiQuery<EvaluationSettings>(
    queryKeys.evaluation.settings(),
    '/evaluations/settings',
  );

  if (isLoading) {
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-3"
        itemClassName="skeleton-shimmer h-24 rounded-card"
      />
    );
  }

  if (error || !data) {
    return <QueryError error={error} onRetry={refetch} />;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <NavyStatCard
          icon={Ruler}
          label="Escalas configuradas"
          value={data.scales.length}
          tone="blue"
        />
        <NavyStatCard
          tab="criteria"
          icon={ListChecks}
          label="Critérios activos"
          value={data.criteriaCount}
          tone="green"
        />
        <NavyStatCard
          tab="templates"
          icon={FileText}
          label="Modelos activos"
          value={data.templatesCount}
          tone="orange"
        />
      </div>

      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
          Fluxo de Aprovação
        </div>
        <CardBody>
          <div className="flex flex-wrap items-center gap-2">
            {data.approvalFlow.map((stage, i) => (
              <div key={stage} className="flex items-center gap-2">
                <Badge intent="info" className="bg-info text-white">
                  {STAGE_LABEL[stage] ?? stage}
                </Badge>
                {i < data.approvalFlow.length - 1 && (
                  <span className="text-black">→</span>
                )}
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Tipos de Avaliação
          </div>
          <CardBody>
            <div className="flex flex-wrap gap-2">
              {data.evalPurposes.map((p) => (
                <Badge
                  key={p}
                  intent="neutral"
                  className="bg-primary text-white"
                >
                  {PURPOSE_LABEL[p] ?? p}
                </Badge>
              ))}
            </div>
          </CardBody>
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Tipos de Avaliador
          </div>
          <CardBody>
            <div className="flex flex-wrap gap-2">
              {data.evalTypes.map((t) => (
                <Badge key={t} intent="neutral" className="bg-info text-white">
                  {TYPE_LABEL[t] ?? t}
                </Badge>
              ))}
            </div>
          </CardBody>
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Estados do Ciclo
          </div>
          <CardBody>
            <div className="flex flex-wrap gap-2">
              {data.cycleStatuses.map((s) => (
                <Badge
                  key={s}
                  intent="neutral"
                  className={STATUS_SOLID[s] ?? 'bg-ink-muted text-white'}
                >
                  {STATUS_MAP[s]?.label ?? s}
                </Badge>
              ))}
            </div>
          </CardBody>
        </Card>
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
            Visibilidade dos Resultados
          </div>
          <CardBody>
            <div className="flex flex-wrap gap-2">
              {data.resultsVisibilityOptions.map((v) => (
                <Badge
                  key={v}
                  intent="neutral"
                  className="bg-ink-muted text-white"
                >
                  {VISIBILITY_LABEL[v] ?? v}
                </Badge>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
          Escalas
        </div>
        <CardBody>
          {data.scales.length === 0 && (
            <EmptyState variant="inline" title="Sem escalas criadas" />
          )}
          <div className="space-y-2">
            {data.scales.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between border-b border-border py-2 text-sm last:border-b-0"
              >
                <span className="text-black">
                  {s.name}{' '}
                  {s.isDefault && (
                    <Badge intent="success" className="bg-success text-white">
                      Por omissão
                    </Badge>
                  )}
                </span>
                <span className="text-xs text-black">
                  {s.minValue}–{s.maxValue}
                </span>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
