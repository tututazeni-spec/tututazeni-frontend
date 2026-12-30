// components/roi-impact/ScenariosTab.tsx
// Tab "Cenários & Simulações" (docs/roi-impact.md §8): simula o impacto
// financeiro de decisões futuras de investimento em desenvolvimento — cada
// cenário guarda a sua própria projecção Otimista/Realista/Pessimista, e
// dois ou mais podem ser comparados lado a lado (mesmo formato do exemplo
// do spec: "Cenário A" vs. "Cenário B").

'use client';

import { useState } from 'react';
import {
  ChevronRight,
  GitCompareArrows,
  MoreHorizontal,
  Trash2,
} from 'lucide-react';
import { useApiQuery, useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useToast } from '@/providers/ToastProvider';
import { useConfirm } from '@/providers/ConfirmProvider';
import { NoHover } from '@/components/executive-reports/NoHover';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { BarChart } from '@/components/ui/charts/BarChart';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { NewScenarioModal } from './NewScenarioModal';
import { ScenarioDetailModal } from './ScenarioDetailModal';
import { ScenarioCompareModal } from './ScenarioCompareModal';
import { fmt$, INITIATIVE_TYPE_LABELS } from './utils';
import type { ScenarioListData } from './types';
import { Checkbox } from '@/components/ui/Checkbox';

export function ScenariosTab() {
  const notify = useToast();
  const confirm = useConfirm();
  const [showNew, setShowNew] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [comparing, setComparing] = useState(false);

  const { data, isLoading } = useApiQuery<ScenarioListData>(
    queryKeys.roiImpact.scenarios(),
    '/roi-impact/scenarios',
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const remove = useApiMutation(
    (id: number) => apiClient.delete(`/roi-impact/scenarios/${id}`),
    {
      invalidateKeys: [queryKeys.roiImpact.scenarios()],
      onSuccess: () => notify({ title: 'Cenário removido', intent: 'success' }),
      onError: (e) =>
        notify({
          title: 'Erro ao remover',
          description: e.message,
          intent: 'danger',
        }),
    },
  );

  const confirmRemove = async (id: number, name: string) => {
    const ok = await confirm({
      title: 'Apagar este cenário?',
      message: `"${name}" é eliminado. Esta ação não pode ser desfeita.`,
      confirmLabel: 'Apagar',
      destructive: true,
    });
    if (ok) remove.mutate(id);
  };

  const scenarios = data?.scenarios ?? [];

  const toggleSelected = (id: number) =>
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <p className="font-body text-sm text-ink-muted">
          Simula o impacto financeiro de decisões futuras de investimento em
          desenvolvimento — cada cenário projecta os casos Otimista, Realista e
          Pessimista.
        </p>
        <div className="flex shrink-0 gap-2">
          <Button
            size="sm"
            intent="secondary"
            disabled={selected.length < 2}
            onClick={() => setComparing(true)}
          >
            <GitCompareArrows size={14} strokeWidth={1.75} className="mr-1" />
            Comparar ({selected.length})
          </Button>
          <Button size="sm" onClick={() => setShowNew(true)}>
            Novo Cenário
          </Button>
        </div>
      </div>

      {scenarios.filter((s) => s.roiPercent != null).length > 1 && (
        <Card>
          <CardBody>
            <p className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
              ROI projectado por cenário
            </p>
            <BarChart
              orientation="horizontal"
              categories={scenarios
                .filter((s) => s.roiPercent != null)
                .map((s) => s.name)}
              series={[
                {
                  label: 'ROI projectado',
                  values: scenarios
                    .filter((s) => s.roiPercent != null)
                    .map((s) => s.roiPercent!),
                },
              ]}
              yFormat={(v) => `${v}%`}
            />
          </CardBody>
        </Card>
      )}

      <NoHover>
        <div className="overflow-hidden rounded-panel bg-gradient-to-br from-brand/65 via-brand-mid/65 to-brand-dark/65 pb-4 text-white shadow-[0_8px_24px_rgba(15,31,61,0.25)]">
          <div className="px-5 py-3">
            <h4 className="font-display text-sm font-semibold text-white">
              Cenários simulados
            </h4>
          </div>
          <div className="mx-4 rounded-card bg-surface p-4 text-ink [&_.overflow-x-auto]:overflow-x-hidden [&_td]:break-words [&_td]:px-2 [&_th]:px-2 [&_th]:text-micro">
            {isLoading ? (
              <Skeleton
                rows={4}
                wrapperClassName="space-y-3 p-4"
                itemClassName="h-12 rounded-card bg-surface-sunken"
              />
            ) : scenarios.length === 0 ? (
              <EmptyState
                title="Sem cenários simulados ainda"
                description="Cria o primeiro cenário para projectar o ROI de uma iniciativa futura."
                className="border-none"
              />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHead className="bg-brand-dark">
                    <TableRow className="hover:bg-transparent">
                      <TableHeaderCell className="w-8 text-white" />
                      <TableHeaderCell className="text-white">
                        Cenário
                      </TableHeaderCell>
                      <TableHeaderCell className="text-white">
                        Iniciativa
                      </TableHeaderCell>
                      <TableHeaderCell className="text-white">
                        Público-alvo
                      </TableHeaderCell>
                      <TableHeaderCell className="text-white">
                        Custo estimado
                      </TableHeaderCell>
                      <TableHeaderCell className="text-white">
                        ROI projectado
                      </TableHeaderCell>
                      <TableHeaderCell className="text-white">
                        Payback
                      </TableHeaderCell>
                      <TableHeaderCell className="text-white" />
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {scenarios.map((s) => (
                      <TableRow
                        key={s.id}
                        className="cursor-pointer"
                        onClick={() => setDetailId(s.id)}
                      >
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selected.includes(s.id)}
                            onChange={() => toggleSelected(s.id)}
                            aria-label={`Selecionar ${s.name} para comparação`}
                          />
                        </TableCell>
                        <TableCell>
                          <p className="text-ink">{s.name}</p>
                          {s.targetAudienceCount != null && (
                            <p className="text-xs text-ink-faint">
                              {s.targetAudienceCount} colaboradores
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-xs">
                          {INITIATIVE_TYPE_LABELS[s.initiativeType] ??
                            s.initiativeType}
                        </TableCell>
                        <TableCell>{s.targetAudienceCount ?? '—'}</TableCell>
                        <TableCell>{fmt$(s.estimatedCost)}</TableCell>
                        <TableCell>
                          {s.roiPercent != null ? (
                            <span className="font-semibold text-ink">
                              {s.roiPercent}%
                            </span>
                          ) : (
                            <Badge intent="warning">Sem projecção</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {s.paybackMonths != null
                            ? `${s.paybackMonths} meses`
                            : '—'}
                        </TableCell>
                        <TableCell onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              intent="secondary"
                              onClick={() => setDetailId(s.id)}
                            >
                              <ChevronRight size={14} strokeWidth={1.75} />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                aria-label={`Ações do cenário ${s.name}`}
                                className="rounded-control p-1.5 text-ink-muted outline-none focus-visible:ring-2 focus-visible:ring-brand"
                              >
                                <MoreHorizontal size={16} strokeWidth={1.75} />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  disabled={remove.isPending}
                                  onSelect={() => confirmRemove(s.id, s.name)}
                                >
                                  <Trash2
                                    size={13}
                                    strokeWidth={1.75}
                                    className="mr-2 inline"
                                  />
                                  Apagar
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </div>
      </NoHover>

      {showNew && <NewScenarioModal onClose={() => setShowNew(false)} />}
      {detailId != null && (
        <ScenarioDetailModal id={detailId} onClose={() => setDetailId(null)} />
      )}
      {comparing && (
        <ScenarioCompareModal
          ids={selected}
          onClose={() => setComparing(false)}
        />
      )}
    </div>
  );
}
