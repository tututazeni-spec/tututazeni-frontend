// components/evaluation360/AvaliadoresTab.tsx
// Separador "Avaliadores" (docs/evaluation360.md §5) — tabela de gestão das
// atribuições de um ciclo (uma linha por EvaluatorAssignment: avaliador +
// avaliado). Distinto de EvaluationCyclesTab (ciclos) e AvaliadosTab
// (avaliados) — mesmo selector de ciclo partilhado (cycleData.ts), porque
// esta é outra vista sobre o mesmo ciclo, não uma entidade própria com
// "ciclo activo" implícito.

'use client';

import { FilterPanelCard } from './FilterPanelCard';
import { useState } from 'react';
import type { CycleEvaluatorRow } from './types';
import {
  evaluatorAssignmentStatusLabel,
  evaluatorRoleLabel,
  evaluatorStatusBadgeClass,
} from './colors';
import { cn } from '@/lib/cn';
import { useCycleSelectorOptions } from './cycleData';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Select, type SelectItemOption } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Filter, MapPin } from 'lucide-react';

const ALL = 'ALL';

const STATUS_OPTIONS: SelectItemOption[] = [
  { value: ALL, label: 'Todos os estados' },
  { value: 'PENDING', label: 'Pendente' },
  { value: 'INVITED', label: 'Convite enviado' },
  { value: 'IN_PROGRESS', label: 'Em preenchimento' },
  { value: 'COMPLETED', label: 'Concluído' },
  { value: 'EXPIRED', label: 'Expirado' },
];

const ROLE_OPTIONS: SelectItemOption[] = [
  { value: ALL, label: 'Todos os tipos' },
  { value: 'SELF', label: 'Próprio' },
  { value: 'MANAGER', label: 'Gestor' },
  { value: 'PEER', label: 'Par' },
  { value: 'SUBORDINATE', label: 'Subordinado' },
  { value: 'EXTERNAL', label: 'Externo' },
];

export function AvaliadoresTab() {
  const { options: cycleOptions, loading: cyclesLoading } =
    useCycleSelectorOptions();
  const [cycleId, setCycleId] = useState('');

  const [status, setStatus] = useState(ALL);
  const [role, setRole] = useState(ALL);

  const params: Record<string, string> = { limit: '100' };
  if (status !== ALL) params.status = status;
  if (role !== ALL) params.role = role;

  const { data, isLoading } = useApiQuery<{
    data: CycleEvaluatorRow[];
    total: number;
  }>(
    queryKeys.evaluation360.cycleEvaluators(cycleId, params),
    `/evaluation360/cycles/${cycleId}/evaluators`,
    { params, staleTime: STALE_TIME.DYNAMIC, enabled: !!cycleId },
  );
  const rows = data?.data ?? [];

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="m-0 text-lg font-bold text-ink">Avaliadores</h2>
        <p className="m-0 mt-1 text-sm text-ink-muted">
          {cycleId && data
            ? `${data.total} atribuição(ões) neste ciclo`
            : 'Escolhe um ciclo de avaliação 360°.'}
        </p>
      </div>

      <FilterPanelCard>
        <div>
          <div className="text-xs font-semibold text-ink-muted mb-1">Ciclo</div>
          <Select
            items={cycleOptions}
            value={cycleId || undefined}
            onValueChange={setCycleId}
            placeholder={cyclesLoading ? 'A carregar…' : 'Escolher ciclo'}
            className="min-w-[220px]"
          />
        </div>
        <div>
          <div className="text-xs font-semibold text-ink-muted mb-1">
            Estado
          </div>
          <Select
            variant="underline"
            icon={MapPin}
            items={STATUS_OPTIONS}
            value={status}
            onValueChange={setStatus}
          />
        </div>
        <div>
          <div className="text-xs font-semibold text-ink-muted mb-1">
            Tipo de avaliador
          </div>
          <Select
            variant="underline"
            icon={Filter}
            items={ROLE_OPTIONS}
            value={role}
            onValueChange={setRole}
          />
        </div>
      </FilterPanelCard>

      {!cycleId && !cyclesLoading && (
        <div className="overflow-hidden rounded-[24px] border border-brand-line bg-surface p-5 shadow-[0_8px_24px_rgba(21,47,89,0.10)] font-body text-sm text-brand">
          <h3 className="-mx-5 -mt-5 mb-3 bg-brand-dark px-5 py-3 font-body text-xs font-semibold uppercase tracking-wider text-white">
            Avaliadores
          </h3>
          {cycleOptions.length === 0
            ? 'Ainda não existe nenhum ciclo de avaliação 360º.'
            : 'Escolhe um ciclo para ver os resultados.'}
        </div>
      )}
      {cycleId && isLoading && <Skeleton rows={3} />}
      {cycleId && !isLoading && rows.length === 0 && (
        <div className="overflow-hidden rounded-[24px] border border-brand-line bg-surface p-5 shadow-[0_8px_24px_rgba(21,47,89,0.10)] font-body text-sm text-brand">
          <h3 className="-mx-5 -mt-5 mb-3 bg-brand-dark px-5 py-3 font-body text-xs font-semibold uppercase tracking-wider text-white">
            Avaliadores
          </h3>
          Nenhum avaliador encontrado com estes filtros.
        </div>
      )}

      {rows.length > 0 && (
        <div className="overflow-x-auto rounded-[24px] border border-brand-line bg-surface shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
          <table className="w-full text-sm border-collapse min-w-[1100px]">
            <thead>
              <tr className="border-b border-border bg-brand-dark text-left text-[11px] font-semibold uppercase tracking-wider text-white">
                <th className="px-5 py-4">Avaliador</th>
                <th className="px-5 py-4">Cargo</th>
                <th className="px-5 py-4">Departamento</th>
                <th className="px-5 py-4">Relação com o avaliado</th>
                <th className="px-5 py-4">Tipo</th>
                <th className="px-5 py-4">Avaliado</th>
                <th className="px-5 py-4">Convite</th>
                <th className="px-5 py-4">Resposta</th>
                <th className="px-5 py-4">Estado</th>
                <th className="px-5 py-4 text-right">Progresso</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr
                  key={e.id}
                  className="border-b border-brand-line font-body text-black last:border-0"
                >
                  <td className="px-5 py-4 font-bold text-black">
                    {e.evaluatorName}
                  </td>
                  <td className="px-5 py-4 text-black">{e.position ?? '—'}</td>
                  <td className="px-5 py-4 text-black">
                    {e.department ?? '—'}
                  </td>
                  <td className="px-5 py-4 text-black">
                    {evaluatorRoleLabel[e.role] ?? e.role}
                  </td>
                  <td className="px-5 py-4 text-black">
                    {ROLE_OPTIONS.find((r) => r.value === e.role)?.label ??
                      e.role}
                  </td>
                  <td className="px-5 py-4 text-black">{e.evaluateeName}</td>
                  <td className="whitespace-nowrap px-5 py-4 text-black">
                    {e.invitedAt ? e.invitedAt.slice(0, 10) : 'Não enviado'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-black">
                    {e.respondedAt ? e.respondedAt.slice(0, 10) : '—'}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={cn(
                        'inline-block rounded-full px-3 py-1 text-xs font-bold text-white',
                        evaluatorStatusBadgeClass(e.status),
                      )}
                    >
                      {evaluatorAssignmentStatusLabel[e.status] ?? e.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right font-semibold tabular-nums text-black">
                    {e.progressPercent}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
