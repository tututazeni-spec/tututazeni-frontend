// components/labour-relations/OccurrencesTab.tsx
// Aba 11.3 — Gestão de ocorrências: KPIs, fila de triagem, lista e kanban por estado.
// Cada utilizador só vê o que tem na lista de acesso do caso (decisão do backend).
'use client';

import { useState } from 'react';
import { CalendarDays, Percent, Siren, Timer } from 'lucide-react';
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
  useLrOccurrenceBoard,
  useLrOccurrenceKpis,
  useLrOccurrenceQueue,
  useLrOccurrences,
} from '@/hooks/useLabourRelations';
import { useHasRole } from '@/hooks/useCurrentRole';
import { formatDate } from '@/lib/format';
import {
  LR_MANAGE_ROLES,
  OCCURRENCE_STATUS,
  OCCURRENCE_STATUS_ORDER,
  SEVERITY,
} from './constants';
import { OccurrenceDetailModal } from './OccurrenceDetailModal';
import { OccurrenceFormModal } from './OccurrenceFormModal';
import type {
  LrOccurrenceStatus,
  LrOccurrenceSummary,
  LrSeverity,
} from './types';

type View = 'list' | 'board';
type StatusFilter = LrOccurrenceStatus | 'ALL';

const VIEWS = [
  { value: 'list' as View, label: 'Lista' },
  { value: 'board' as View, label: 'Kanban' },
];

const STATUS_OPTIONS = [
  { value: 'ALL' as StatusFilter, label: 'Todas' },
  ...OCCURRENCE_STATUS_ORDER.map((s) => ({
    value: s as StatusFilter,
    label: OCCURRENCE_STATUS[s].label,
  })),
];

function Row({
  o,
  onOpen,
}: {
  o: LrOccurrenceSummary;
  onOpen: (id: string) => void;
}) {
  return (
    <li>
      <Button
        intent="ghost"
        type="button"
        onClick={() => onOpen(o.id)}
        className="h-auto w-full flex-wrap justify-between gap-2 rounded-none py-3 text-left"
      >
        <div className="min-w-0">
          <p className="font-body text-sm font-semibold text-ink">
            {o.reference} · {o.type.name}
          </p>
          <p className="font-body text-xs text-ink-muted">
            {formatDate(o.occurredAt)}
            {o.location ? ` · ${o.location}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge>{SEVERITY[o.severity as LrSeverity]}</Badge>
          <StatusPill map={OCCURRENCE_STATUS} value={o.status} />
        </div>
      </Button>
    </li>
  );
}

export function OccurrencesTab() {
  const canManage = useHasRole(LR_MANAGE_ROLES);
  const [view, setView] = useState<View>('list');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const kpis = useLrOccurrenceKpis();
  const queue = useLrOccurrenceQueue(canManage);
  const list = useLrOccurrences({
    status: status === 'ALL' ? undefined : status,
    page,
  });
  const board = useLrOccurrenceBoard({}, view === 'board');

  const pending = queue.data?.length ?? 0;

  return (
    <div className="space-y-5">
      {canManage && pending > 0 && (
        <AlertCard
          variant="warning"
          title="Ocorrências por triar"
          message={`${pending} ${pending === 1 ? 'ocorrência aguarda' : 'ocorrências aguardam'} a decisão de triagem. Abra cada uma para a classificar.`}
          actionLabel="Ver por triar →"
          onAction={() => {
            setView('list');
            setStatus('REPORTED');
            setPage(1);
          }}
        />
      )}

      <QueryBoundary
        query={kpis}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(k) => (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={CalendarDays}
              label="Ocorrências no mês"
              value={k.monthCount}
            />
            <KpiCard icon={Siren} label="Total registado" value={k.total} />
            <KpiCard
              icon={Timer}
              label="Tempo médio de resolução"
              value={
                k.avgResolutionHours === null
                  ? '—'
                  : `${k.avgResolutionHours} h`
              }
            />
            <KpiCard
              icon={Percent}
              label="Encaminhadas para disciplinar"
              value={`${k.forwardedToDisciplinaryPct}%`}
            />
          </div>
        )}
      </QueryBoundary>

      <Card>
        <CardBody>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <PeriodPills
              label="Vista"
              options={VIEWS}
              value={view}
              onChange={setView}
            />
            {canManage && (
              <Button onClick={() => setCreating(true)}>
                Registar ocorrência
              </Button>
            )}
          </div>

          {view === 'list' ? (
            <div className="mt-4 space-y-3">
              <PeriodPills
                label="Estado"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(v) => {
                  setStatus(v);
                  setPage(1);
                }}
              />
              <QueryBoundary
                query={list}
                errorTitle="Não foi possível carregar as ocorrências"
              >
                {(res) =>
                  res.data.length === 0 ? (
                    <EmptyState
                      icon={Siren}
                      title="Sem ocorrências"
                      description="Só aparecem as ocorrências a que tem acesso."
                    />
                  ) : (
                    <>
                      <ul className="divide-y divide-line">
                        {res.data.map((o) => (
                          <Row key={o.id} o={o} onOpen={setOpenId} />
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
          ) : (
            <div className="mt-4">
              <QueryBoundary
                query={board}
                errorTitle="Não foi possível carregar o kanban"
              >
                {(cols) => (
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {OCCURRENCE_STATUS_ORDER.filter((s) => s !== 'VOIDED').map(
                      (s) => (
                        <div
                          key={s}
                          className="w-64 shrink-0 rounded-card bg-surface-sunken p-3"
                        >
                          <p className="mb-2 font-body text-xs font-semibold uppercase text-ink-muted">
                            {OCCURRENCE_STATUS[s].label} · {cols[s].length}
                          </p>
                          <ul className="space-y-2">
                            {cols[s].map((o) => (
                              <li key={o.id}>
                                <Button
                                  intent="ghost"
                                  type="button"
                                  onClick={() => setOpenId(o.id)}
                                  className="h-auto w-full flex-col items-start rounded-card bg-surface p-3 text-left shadow-sm"
                                >
                                  <p className="font-body text-sm font-semibold text-ink">
                                    {o.reference}
                                  </p>
                                  <p className="font-body text-xs text-ink-muted">
                                    {o.type.name} · {formatDate(o.occurredAt)}
                                  </p>
                                </Button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </QueryBoundary>
            </div>
          )}
        </CardBody>
      </Card>

      {creating && <OccurrenceFormModal onClose={() => setCreating(false)} />}
      {openId && (
        <OccurrenceDetailModal
          id={openId}
          canManage={canManage}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}
