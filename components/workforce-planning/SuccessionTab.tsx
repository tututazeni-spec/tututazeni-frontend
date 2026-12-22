// components/workforce-planning/SuccessionTab.tsx
// 12.7 Planeamento de sucessão — visão estratégica sobre o que o módulo Carreira já guarda
// (posições críticas e sucessores). Conteúdo CONFIDENCIAL: cada leitura fica auditada e o
// colaborador não vê o seu estatuto de sucessor.
'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Crown,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  UserX,
} from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { Textarea } from '@/components/ui/Textarea';
import { useHasRole } from '@/hooks/useCurrentRole';
import {
  useNineBox,
  useSaveContingency,
  useSuccessionAlerts,
  useSuccessionOverview,
  useSuccessionPipeline,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import { READINESS_LABEL, RISK_LABEL, WFP_MANAGE_ROLES } from './constants';
import { dayLabel, int, pct } from './format';
import { errMsg, FormModal, SectionTitle, StatCard, StatGrid } from './shared';
import type { NineBoxCell, RiskLevel } from './types';

const RISK_INTENT: Record<
  RiskLevel,
  'success' | 'info' | 'warning' | 'danger'
> = {
  LOW: 'success',
  MEDIUM: 'info',
  HIGH: 'warning',
  CRITICAL: 'danger',
};

const AXIS = ['HIGH', 'MEDIUM', 'LOW'] as const;
const AXIS_LABEL: Record<(typeof AXIS)[number], string> = {
  HIGH: 'Alto',
  MEDIUM: 'Médio',
  LOW: 'Baixo',
};

export function SuccessionTab() {
  const overview = useSuccessionOverview();
  const alerts = useSuccessionAlerts();
  const nine = useNineBox();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <div className="space-y-6">
      <AlertCard
        variant="info"
        title="Informação confidencial"
        message="A lista de sucessores é sensível: só RH, direção, auditoria e a chefia da própria área a veem, e cada consulta fica registada. O colaborador não vê o seu estatuto."
      />

      <QueryBoundary query={overview}>
        {(o) => (
          <>
            <StatGrid>
              <StatCard
                icon={Crown}
                label="Posições críticas"
                value={int(o.kpis.criticalPositions)}
              />
              <StatCard
                icon={ShieldCheck}
                label="Com sucessor pronto"
                value={pct(o.kpis.withReadySuccessorPct)}
                tone="green"
              />
              <StatCard
                icon={ShieldAlert}
                label="Cobertura de sucessão"
                value={pct(o.kpis.coveragePct)}
                tone="blue"
                sub={`Risco médio: ${o.kpis.avgRisk ?? '—'}`}
              />
              <StatCard
                icon={TrendingUp}
                label="Promoção interna (12 meses)"
                value={pct(o.kpis.internalPromotionRatePct)}
                tone="orange"
              />
            </StatGrid>

            {alerts.data &&
              (alerts.data.noSuccessor.length > 0 ||
                alerts.data.exitSoon.length > 0) && (
                <AlertCard
                  variant="warning"
                  title={`${alerts.data.noSuccessor.length} ${alerts.data.noSuccessor.length === 1 ? 'posição crítica sem sucessor' : 'posições críticas sem sucessor'}`}
                  message={
                    alerts.data.exitSoon.length > 0
                      ? `${alerts.data.exitSoon.length} titular(es) próximos da saída. Defina sucessores e planos de contingência.`
                      : 'Defina sucessores e planos de contingência.'
                  }
                />
              )}

            <Card>
              <CardBody className="space-y-4">
                <SectionTitle
                  title="Posições críticas"
                  hint="Sucessores e prontidão vêm do módulo Carreira."
                />
                {o.positions.length === 0 ? (
                  <EmptyState
                    icon={Crown}
                    title="Sem posições críticas definidas."
                    description="Defina-as no módulo Carreira para as acompanhar aqui."
                  />
                ) : (
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>Posição</TableHeaderCell>
                        <TableHeaderCell>Departamento</TableHeaderCell>
                        <TableHeaderCell>Impacto</TableHeaderCell>
                        <TableHeaderCell>Risco de saída</TableHeaderCell>
                        <TableHeaderCell className="text-right">
                          Sucessores
                        </TableHeaderCell>
                        <TableHeaderCell className="text-right">
                          Prontos agora
                        </TableHeaderCell>
                        <TableHeaderCell>Alertas</TableHeaderCell>
                        <TableHeaderCell> </TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {o.positions.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-semibold">
                            {p.position}
                          </TableCell>
                          <TableCell>{p.department ?? '—'}</TableCell>
                          <TableCell>
                            <Badge intent={RISK_INTENT[p.businessImpact]}>
                              {RISK_LABEL[p.businessImpact]}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge intent={RISK_INTENT[p.exitRisk]}>
                              {RISK_LABEL[p.exitRisk]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {int(p.successors)} / {p.minSuccessorsRequired}
                          </TableCell>
                          <TableCell className="text-right">
                            {int(p.readyNow)}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {p.noSuccessor && (
                                <Badge intent="danger" dot={false}>
                                  Sem sucessor
                                </Badge>
                              )}
                              {!p.noSuccessor && p.noReadySuccessor && (
                                <Badge intent="warning" dot={false}>
                                  Nenhum pronto
                                </Badge>
                              )}
                              {p.expiredReadiness > 0 && (
                                <Badge intent="warning" dot={false}>
                                  Prontidão expirada
                                </Badge>
                              )}
                              {p.exitSoon && (
                                <Badge intent="warning" dot={false}>
                                  Saída próxima
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Button
                              size="xs"
                              intent="secondary"
                              onClick={() => setOpen(p.id)}
                            >
                              Pipeline
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardBody>
            </Card>
          </>
        )}
      </QueryBoundary>

      <Card>
        <CardBody className="space-y-3">
          <SectionTitle
            title="Matriz desempenho × potencial"
            hint="Dados agregados. Grupos pequenos ficam ocultos para não identificar ninguém."
          />
          <QueryBoundary query={nine}>
            {(n) => {
              const cell = (
                perf: string,
                pot: string,
              ): NineBoxCell | undefined =>
                n.cells.find(
                  (c) => c.performance === perf && c.potential === pot,
                );
              return n.cells.length === 0 ? (
                <EmptyState
                  variant="inline"
                  title="Sem avaliações publicadas suficientes."
                />
              ) : (
                <div className="grid max-w-xl grid-cols-[auto_repeat(3,1fr)] gap-1.5 font-body text-xs">
                  <span />
                  {[...AXIS].reverse().map((p) => (
                    <span
                      key={p}
                      className="text-center font-semibold text-ink-muted"
                    >
                      Desempenho {AXIS_LABEL[p].toLowerCase()}
                    </span>
                  ))}
                  {AXIS.map((pot) => (
                    <FragmentRow key={pot} pot={pot} cell={cell} />
                  ))}
                </div>
              );
            }}
          </QueryBoundary>
        </CardBody>
      </Card>

      {open !== null && (
        <PipelineModal id={open} onClose={() => setOpen(null)} />
      )}
    </div>
  );
}

function FragmentRow({
  pot,
  cell,
}: {
  pot: (typeof AXIS)[number];
  cell: (perf: string, pot: string) => NineBoxCell | undefined;
}) {
  return (
    <>
      <span className="self-center pr-2 text-right font-semibold text-ink-muted">
        Potencial {AXIS_LABEL[pot].toLowerCase()}
      </span>
      {([...AXIS].reverse() as (typeof AXIS)[number][]).map((perf) => {
        const c = cell(perf, pot);
        return (
          <div
            key={perf}
            className="flex h-16 items-center justify-center rounded-card bg-surface-sunken font-display text-lg font-bold text-ink"
          >
            {c ? (c.count === null ? '< mín.' : c.count) : '—'}
          </div>
        );
      })}
    </>
  );
}

function PipelineModal({ id, onClose }: { id: number; onClose: () => void }) {
  const toast = useToast();
  const canManage = useHasRole(WFP_MANAGE_ROLES);
  const q = useSuccessionPipeline(id);
  const [editing, setEditing] = useState(false);

  return (
    <>
      <Modal open onOpenChange={(o) => !o && onClose()}>
        <ModalContent
          title="Pipeline de sucessão"
          description="Consulta confidencial — fica registada."
          className="max-h-[90vh] max-w-2xl overflow-y-auto"
        >
          <QueryBoundary query={q}>
            {(d) => (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="font-display text-lg font-bold text-ink">
                    {d.position.name}
                  </p>
                  <p className="font-body text-xs text-ink-muted">
                    Risco de saída: {RISK_LABEL[d.exitRisk]}
                    {d.expectedExitDate
                      ? ` · saída prevista ${dayLabel(d.expectedExitDate)}`
                      : ''}{' '}
                    · mínimo de sucessores: {d.minSuccessorsRequired}
                  </p>
                </div>
                {d.successors.length === 0 ? (
                  <EmptyState
                    icon={UserX}
                    variant="inline"
                    title="Sem sucessores identificados."
                  />
                ) : (
                  <ul className="divide-y divide-border">
                    {d.successors.map((s) => (
                      <li
                        key={s.id}
                        className="flex items-center justify-between gap-3 py-2 font-body text-sm"
                      >
                        <span className="text-ink">{s.fullName}</span>
                        <span className="flex items-center gap-2">
                          <Badge
                            intent={
                              s.readiness === 'READY_NOW' ? 'success' : 'info'
                            }
                          >
                            {READINESS_LABEL[s.readiness] ?? s.readiness}
                          </Badge>
                          {s.matchScore != null && (
                            <span className="text-xs text-ink-muted">
                              {Math.round(s.matchScore)}%
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="rounded-card bg-surface-sunken p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 font-body text-sm font-semibold text-ink">
                      <AlertTriangle size={14} aria-hidden /> Plano de
                      contingência
                    </p>
                    {canManage && (
                      <Button
                        size="xs"
                        intent="secondary"
                        onClick={() => setEditing(true)}
                      >
                        {d.contingency ? 'Editar' : 'Definir'}
                      </Button>
                    )}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap font-body text-sm text-ink-muted">
                    {d.contingency?.actions ??
                      'Sem plano definido para uma saída inesperada.'}
                  </p>
                </div>
              </div>
            )}
          </QueryBoundary>
        </ModalContent>
      </Modal>
      {editing && (
        <ContingencyModal
          id={id}
          initial={q.data?.contingency?.actions ?? ''}
          onClose={() => setEditing(false)}
          onSaved={() =>
            toast({
              title: 'Plano de contingência guardado.',
              intent: 'success',
            })
          }
        />
      )}
    </>
  );
}

function ContingencyModal({
  id,
  initial,
  onClose,
  onSaved,
}: {
  id: number;
  initial: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const save = useSaveContingency();
  const [actions, setActions] = useState(initial);
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Plano de contingência"
      onClose={onClose}
      pending={save.isPending}
      error={error}
      submitDisabled={!actions.trim()}
      onSubmit={() =>
        save.mutate(
          { id, actions: actions.trim() },
          {
            onSuccess: () => {
              onSaved();
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        )
      }
    >
      <FormField
        label="Ações se o titular sair inesperadamente"
        htmlFor="wfp-cont"
      >
        <Textarea
          id="wfp-cont"
          rows={5}
          value={actions}
          onChange={(e) => setActions(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
