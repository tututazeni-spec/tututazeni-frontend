// components/labour-relations/DisciplinaryTab.tsx
// Aba 11.2 — Processos disciplinares: KPIs, fila por tomar, lista filtrável por estado.
// Cada utilizador só vê os processos em que tem acesso por caso (decisão do backend).
'use client';

import { useState } from 'react';
import { Gavel, Hourglass, Percent, Timer } from 'lucide-react';
import { StatusPill } from '@/components/compliance/shared';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useLrDisciplinaryKpis,
  useLrDisciplinaryList,
  useLrDisciplinaryQueue,
} from '@/hooks/useLabourRelations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { formatDate } from '@/lib/format';
import {
  DISCIPLINARY_ORIGIN,
  DISCIPLINARY_STATUS,
  DISCIPLINARY_STATUS_ORDER,
  LR_MANAGE_ROLES,
  LR_READ_ROLES,
  SEVERITY,
} from './constants';
import { DisciplinaryDetailModal } from './DisciplinaryDetailModal';
import { DisciplinaryFormModal } from './DisciplinaryFormModal';
import type { LrDisciplinaryStatus, LrDisciplinarySummary } from './types';

type StatusFilter = LrDisciplinaryStatus | 'ALL';

const STATUS_OPTIONS = [
  { value: 'ALL' as StatusFilter, label: 'Todos' },
  ...DISCIPLINARY_STATUS_ORDER.map((s) => ({
    value: s as StatusFilter,
    label: DISCIPLINARY_STATUS[s].label,
  })),
];

function Row({
  c,
  onOpen,
}: {
  c: LrDisciplinarySummary;
  onOpen: (id: string) => void;
}) {
  return (
    <li>
      <Button
        intent="ghost"
        type="button"
        onClick={() => onOpen(c.id)}
        className="h-auto w-full flex-wrap justify-between gap-2 rounded-none py-3 text-left"
      >
        <div className="min-w-0">
          <p className="font-body text-sm font-semibold text-ink">
            {c.reference} · {c.employeeName ?? 'Colaborador'}
          </p>
          <p className="font-body text-xs text-ink-muted">
            {DISCIPLINARY_ORIGIN[c.origin]} · aberto em{' '}
            {formatDate(c.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{SEVERITY[c.severity]}</Badge>
          <StatusPill map={DISCIPLINARY_STATUS} value={c.status} />
        </div>
      </Button>
    </li>
  );
}

export function DisciplinaryTab() {
  const canManage = useHasRole(LR_MANAGE_ROLES);
  // Os KPIs são agregados de todo o tenant: só quem pode ler o módulo os vê (e o pedido nem sai).
  const canReadKpis = useHasRole(LR_READ_ROLES);
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const kpis = useLrDisciplinaryKpis(canReadKpis);
  const queue = useLrDisciplinaryQueue(canManage);
  const list = useLrDisciplinaryList({
    status: status === 'ALL' ? undefined : status,
    page,
  });

  const pending = queue.data?.length ?? 0;

  return (
    <div className="space-y-5">
      {canManage && pending > 0 && (
        <AlertCard
          variant="warning"
          title="Pedidos de abertura por tomar"
          message={`${pending} ${pending === 1 ? 'pedido aguarda' : 'pedidos aguardam'} análise preliminar. Abra cada um para o tomar a seu cargo.`}
          actionLabel="Ver por tomar →"
          onAction={() => {
            setStatus('OPEN');
            setPage(1);
          }}
        />
      )}

      {canReadKpis && (
        <QueryBoundary
          query={kpis}
          errorTitle="Não foi possível carregar os indicadores"
        >
          {(k) => (
            <>
              {k.deadlinesAtRisk > 0 && (
                <AlertCard
                  variant="danger"
                  title="Prazos em risco"
                  message={`${k.deadlinesAtRisk} ${k.deadlinesAtRisk === 1 ? 'prazo está' : 'prazos estão'} ultrapassado ou perto do fim. Abra os processos para os tratar.`}
                />
              )}
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  icon={Gavel}
                  label="Processos ativos"
                  value={k.active}
                />
                <KpiCard
                  icon={Hourglass}
                  label="Prazos em risco"
                  value={k.deadlinesAtRisk}
                />
                <KpiCard
                  icon={Timer}
                  label="Prazo médio de conclusão"
                  value={
                    k.averageDaysToConclude === null
                      ? '—'
                      : `${k.averageDaysToConclude} dias`
                  }
                />
                <KpiCard
                  icon={Percent}
                  label="Taxa de recursos"
                  value={k.appealRate === null ? '—' : `${k.appealRate}%`}
                />
              </div>
            </>
          )}
        </QueryBoundary>
      )}

      <Card>
        <CardBody>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <PeriodPills
              label="Estado"
              options={STATUS_OPTIONS}
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            />
            {canManage && (
              <Button onClick={() => setCreating(true)}>Abrir processo</Button>
            )}
          </div>

          <div className="mt-4">
            <QueryBoundary
              query={list}
              errorTitle="Não foi possível carregar os processos"
            >
              {(res) =>
                res.data.length === 0 ? (
                  <EmptyState
                    icon={Gavel}
                    title="Sem processos disciplinares"
                    description="Só aparecem os processos a que tem acesso."
                  />
                ) : (
                  <>
                    <ul className="divide-y divide-line">
                      {res.data.map((c) => (
                        <Row key={c.id} c={c} onOpen={setOpenId} />
                      ))}
                    </ul>
                    <div className="flex items-center justify-between pt-2 font-body text-xs text-ink-muted">
                      <span>{res.total} no total</span>
                      <div className="flex gap-2">
                        <Button
                          intent="ghost"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => p - 1)}
                        >
                          Anterior
                        </Button>
                        <Button
                          intent="ghost"
                          disabled={page * res.limit >= res.total}
                          onClick={() => setPage((p) => p + 1)}
                        >
                          Seguinte
                        </Button>
                      </div>
                    </div>
                  </>
                )
              }
            </QueryBoundary>
          </div>
        </CardBody>
      </Card>

      {creating && (
        <DisciplinaryFormModal
          onClose={() => setCreating(false)}
          onCreated={setOpenId}
        />
      )}
      {openId && (
        <DisciplinaryDetailModal
          id={openId}
          canManage={canManage}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}
