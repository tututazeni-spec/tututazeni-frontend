// components/evaluation/CompetenciesTab.tsx
// Separador "Competências" (docs/modulo_evaluation.md pt.6) — integração
// directa com o módulo Competências: reutiliza o motor de gap já existente
// (CompetenciesService.getCompetencyGap/getCompetencyGapForUser) em vez de
// duplicar o cálculo aqui. Mostra Competência → nível esperado → nível
// demonstrado → gap para o colaborador seleccionado (MGMT_ROLES) ou para o
// próprio (COLABORADOR).

'use client';

import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Sigma } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useHasRole } from '@/hooks/useCurrentRole';
import { MGMT_ROLES } from '@/lib/roles';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { DepartmentUserPicker } from '@/components/departments/DepartmentUserPicker';
import type { DirectoryUser } from '@/components/departments/departmentFormData';
import { IllustratedPanel } from './IllustratedPanel';
import type { CompetencyGapView } from './types';

export function CompetenciesTab() {
  const isMgmt = useHasRole(MGMT_ROLES);
  const [selected, setSelected] = useState<DirectoryUser | null>(null);

  const userId = isMgmt ? selected?.id : undefined;
  const url =
    isMgmt && userId
      ? `/competencies/user/${userId}/gap`
      : '/competencies/my/gap';

  const { data, isLoading: loading } = useApiQuery<CompetencyGapView>(
    isMgmt
      ? queryKeys.competencies.gap(userId ?? 'none')
      : queryKeys.competencies.gap('me'),
    url,
    { staleTime: STALE_TIME.DYNAMIC, enabled: !isMgmt || !!userId },
  );

  return (
    <div className="space-y-4">
      {isMgmt && (
        <Card>
          <CardBody>
            <DepartmentUserPicker
              label="Colaborador"
              htmlFor="comp-gap-user"
              value={selected}
              onChange={setSelected}
            />
          </CardBody>
        </Card>
      )}

      {isMgmt && !selected ? (
        <EmptyState
          title="Selecciona um colaborador"
          description="Escolhe um colaborador para ver a lacuna de competências face ao cargo actual."
        />
      ) : loading ? (
        <Skeleton
          rows={4}
          wrapperClassName="space-y-3"
          itemClassName="skeleton-shimmer h-16 rounded-card"
        />
      ) : data?.noPosition ? (
        <EmptyState
          title="Sem cargo atribuído"
          description="Este colaborador não tem um cargo associado — não é possível calcular a lacuna de competências."
        />
      ) : (data?.gaps.length ?? 0) === 0 ? (
        <EmptyState
          title="Sem competências mapeadas para o cargo"
          description="O cargo actual não tem competências requeridas configuradas."
        />
      ) : (
        <IllustratedPanel ariaLabel="Competências — Esperado vs. Demonstrado">
          <section
            aria-label="Competências — Esperado vs. Demonstrado"
            className="space-y-3"
          >
            <h3 className="font-display text-xl font-bold leading-tight text-ink sm:text-2xl">
              Competências — Esperado vs. Demonstrado
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <DonutStatCard label="Prontidão" value={data!.readinessPercent} />
              <NavyStatCard
                icon={AlertTriangle}
                label="Lacunas obrigatórias"
                value={data!.mandatoryGaps}
                tone="red"
              />
              <NavyStatCard
                icon={Sigma}
                label="Lacuna total"
                value={data!.totalGap}
                tone="orange"
              />
            </div>

            <ol className="space-y-2">
              {data!.gaps.map((g) => (
                <li
                  key={g.competency.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border bg-surface px-3 py-2 text-sm"
                >
                  <span className="flex flex-wrap items-center gap-2 text-ink">
                    <span>{g.competency.name}</span>
                    {g.priority === 'MANDATORY' && (
                      <Badge intent="neutral">Obrigatória</Badge>
                    )}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge intent="info">
                      {`Demonstrado: ${g.currentLevel} · Esperado: ${g.requiredLevel}`}
                    </Badge>
                    {g.met ? (
                      <Badge intent="success">
                        <CheckCircle2
                          size={11}
                          strokeWidth={1.75}
                          className="mr-1 inline"
                        />
                        Cumprida
                      </Badge>
                    ) : (
                      <Badge intent="warning">
                        <AlertTriangle
                          size={11}
                          strokeWidth={1.75}
                          className="mr-1 inline"
                        />
                        Lacuna de {g.gap}
                      </Badge>
                    )}
                    <span className="w-28">
                      <ProgressBar
                        value={
                          (g.currentLevel / Math.max(1, g.requiredLevel)) * 100
                        }
                      />
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </IllustratedPanel>
      )}
    </div>
  );
}
