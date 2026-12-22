// components/workforce-planning/HeadcountTab.tsx
// 12.2 Gestão de headcount: CONSULTA e CONTROLA — nunca edita colaboradores. Os números vêm de
// Users/Organization; aqui só se vê, compara com o aprovado e se pedem exceções.
'use client';

import { useMemo, useState } from 'react';
import {
  Briefcase,
  Camera,
  Clock,
  Download,
  Percent,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { AreaLineChart } from '@/components/ui/charts/AreaLineChart';
import { EmptyState } from '@/components/ui/EmptyState';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import {
  useApprovedVsReal,
  useDecideException,
  useHeadcountCurrent,
  useHeadcountExceptions,
  useHeadcountKpis,
  useHeadcountMovements,
  useHeadcountSnapshots,
  useTakeSnapshot,
} from '@/hooks/useWorkforcePlanning';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { HEADCOUNT_GROUPS, WFP_MANAGE_ROLES } from './constants';
import { downloadText, int, pct, periodLabel } from './format';
import { ReportActions } from './ReportActions';
import { errMsg, MiniBar, SectionTitle, StatCard, StatGrid } from './shared';
import type { ApprovedVsRealRow, HeadcountGroupBy } from './types';

type StateFilter = 'ALL' | 'DEFICIT' | 'SURPLUS';

const STATE_BADGE: Record<
  ApprovedVsRealRow['state'],
  { label: string; intent: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  BALANCED: { label: 'Equilibrado', intent: 'success' },
  DEFICIT: { label: 'Défice', intent: 'warning' },
  SURPLUS: { label: 'Excesso', intent: 'danger' },
  NO_BASELINE: { label: 'Sem aprovado', intent: 'neutral' },
};

export function HeadcountTab() {
  const toast = useToast();
  const canManage = useHasRole(WFP_MANAGE_ROLES);
  const [groupBy, setGroupBy] = useState<HeadcountGroupBy>('department');
  const [filter, setFilter] = useState<StateFilter>('ALL');

  const kpis = useHeadcountKpis();
  const current = useHeadcountCurrent(groupBy);
  const avr = useApprovedVsReal();
  const mv = useHeadcountMovements();
  const snaps = useHeadcountSnapshots();
  const exceptions = useHeadcountExceptions();
  const snapshot = useTakeSnapshot();
  const decide = useDecideException();

  const rows = useMemo(
    () =>
      (avr.data?.rows ?? []).filter(
        (r) => filter === 'ALL' || r.state === filter,
      ),
    [avr.data, filter],
  );
  const series = useMemo(
    () => [
      {
        label: 'Headcount',
        points: (snaps.data?.rows ?? [])
          .filter((s) => s.scopeKey === 'ALL')
          .map((s, i) => ({
            x: i,
            y: s.headcount,
            xLabel: periodLabel(s.period),
          })),
      },
    ],
    [snaps.data],
  );

  const exportCsv = () => {
    const header =
      'Departamento;Aprovado;Ocupado;FTE;Vagas abertas;Em curso;Diferença';
    const lines = (avr.data?.rows ?? []).map((r) =>
      [
        r.department,
        r.approved,
        r.occupied,
        r.fte,
        r.openVacancies,
        r.pipeline,
        r.delta,
      ].join(';'),
    );
    downloadText('headcount.csv', `\uFEFF${[header, ...lines].join('\n')}`);
  };

  const maxCount = Math.max(
    1,
    ...(current.data?.rows ?? []).map((r) => r.count ?? 0),
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <ReportActions kind="headcount" />
      </div>

      <QueryBoundary query={kpis}>
        {(k) => (
          <StatGrid>
            <StatCard
              icon={Users}
              label="Headcount atual"
              value={int(k.headcount)}
              sub={`${k.fte.toLocaleString('pt-PT')} FTE`}
            />
            <StatCard
              icon={Percent}
              label="Taxa de ocupação de posições"
              value={pct(k.occupancyPct)}
              tone="green"
            />
            <StatCard
              icon={Briefcase}
              label="Vagas abertas"
              value={int(k.openVacancies)}
              tone="orange"
            />
            <StatCard
              icon={Clock}
              label="Rotatividade (12 meses)"
              value={pct(k.turnoverPct12m)}
              sub={`Tempo médio de casa: ${k.avgTenureYears.toLocaleString('pt-PT')} anos`}
              tone="blue"
            />
          </StatGrid>
        )}
      </QueryBoundary>

      <Card>
        <CardBody className="space-y-4">
          <SectionTitle
            title="Headcount atual"
            hint="Dados lidos dos Utilizadores e da Organização. Género e idade só aparecem agregados."
          />
          <PeriodPills
            label="Agrupar por"
            options={HEADCOUNT_GROUPS}
            value={groupBy}
            onChange={setGroupBy}
          />
          <QueryBoundary query={current}>
            {(d) =>
              d.rows.length === 0 ? (
                <EmptyState
                  variant="inline"
                  title="Sem colaboradores para mostrar."
                />
              ) : (
                <ul className="space-y-2">
                  {d.rows.map((r) => (
                    <li
                      key={r.key}
                      className="grid grid-cols-[minmax(0,14rem)_1fr_4rem] items-center gap-3"
                    >
                      <span className="truncate font-body text-sm text-ink">
                        {r.label}
                      </span>
                      <MiniBar value={r.count ?? 0} max={maxCount} />
                      <span className="text-right font-body text-sm font-semibold text-ink">
                        {r.count === null ? '< mín.' : int(r.count)}
                      </span>
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryBoundary>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-4">
          <SectionTitle
            title="Aprovado vs. real"
            hint="O aprovado vem dos cargos da Organização (headcount planeado) ou do máximo do departamento."
            action={
              <Button size="sm" intent="secondary" onClick={exportCsv}>
                <Download size={14} aria-hidden /> Exportar CSV
              </Button>
            }
          />
          <PeriodPills
            label="Filtrar"
            options={[
              { value: 'ALL', label: 'Todos' },
              { value: 'DEFICIT', label: 'Com défice' },
              { value: 'SURPLUS', label: 'Com excesso' },
            ]}
            value={filter}
            onChange={setFilter}
          />
          <QueryBoundary query={avr}>
            {() =>
              rows.length === 0 ? (
                <EmptyState
                  variant="inline"
                  title="Nada para mostrar com este filtro."
                />
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Departamento</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Aprovado
                      </TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Ocupado
                      </TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Vagas
                      </TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Em curso
                      </TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Diferença
                      </TableHeaderCell>
                      <TableHeaderCell>Estado</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={String(r.departmentId)}>
                        <TableCell>{r.department}</TableCell>
                        <TableCell className="text-right">
                          {int(r.approved)}
                        </TableCell>
                        <TableCell className="text-right">
                          {int(r.occupied)}
                        </TableCell>
                        <TableCell className="text-right">
                          {int(r.openVacancies)}
                        </TableCell>
                        <TableCell className="text-right">
                          {int(r.pipeline)}
                        </TableCell>
                        <TableCell className="text-right">
                          {r.state === 'NO_BASELINE' ? '—' : int(r.delta)}
                        </TableCell>
                        <TableCell>
                          <Badge intent={STATE_BADGE[r.state].intent}>
                            {STATE_BADGE[r.state].label}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            }
          </QueryBoundary>
        </CardBody>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardBody className="space-y-3">
            <SectionTitle title="Movimentos (últimos 12 meses)" />
            <QueryBoundary query={mv}>
              {(m) => (
                <dl className="grid grid-cols-2 gap-3 font-body text-sm">
                  {[
                    ['Admissões', m.hires],
                    ['Saídas', m.exits],
                    ['Transferências', m.transfers],
                    ['Promoções', m.promotions],
                  ].map(([label, value]) => (
                    <div
                      key={String(label)}
                      className="rounded-card bg-surface-sunken p-3"
                    >
                      <dt className="text-xs text-ink-muted">{label}</dt>
                      <dd className="font-display text-xl font-bold text-ink">
                        {int(Number(value))}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </QueryBoundary>
          </CardBody>
        </Card>

        <Card>
          <CardBody className="space-y-3">
            <SectionTitle
              title="Evolução mensal"
              hint="Fotografia automática no dia 1 de cada mês."
              action={
                canManage && (
                  <Button
                    size="sm"
                    intent="secondary"
                    loading={snapshot.isPending}
                    onClick={() =>
                      snapshot.mutate(undefined, {
                        onSuccess: () =>
                          toast({
                            title: 'Fotografia do headcount guardada.',
                            intent: 'success',
                          }),
                        onError: (e) =>
                          toast({ title: errMsg(e), intent: 'danger' }),
                      })
                    }
                  >
                    <Camera size={14} aria-hidden /> Tirar agora
                  </Button>
                )
              }
            />
            {series[0].points.length < 2 ? (
              <EmptyState
                variant="inline"
                title="Ainda não há histórico suficiente."
                description="A primeira fotografia mensal é criada no dia 1."
              />
            ) : (
              <AreaLineChart series={series} height={180} />
            )}
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardBody className="space-y-3">
          <SectionTitle
            title="Exceções ao headcount aprovado"
            hint="Uma requisição que ultrapasse o aprovado exige exceção justificada."
          />
          <QueryBoundary query={exceptions}>
            {(list) =>
              list.length === 0 ? (
                <EmptyState variant="inline" title="Sem exceções registadas." />
              ) : (
                <ul className="divide-y divide-border">
                  {list.map((e) => (
                    <li
                      key={e.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="min-w-0">
                        <p className="font-body text-sm text-ink">
                          {e.justification}
                        </p>
                        <p className="font-body text-xs text-ink-muted">
                          +{e.quantity} ·{' '}
                          {new Date(e.createdAt).toLocaleDateString('pt-PT')}
                        </p>
                      </div>
                      {e.status === 'PENDING' && canManage ? (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() =>
                              decide.mutate(
                                { id: e.id, approve: true },
                                {
                                  onError: (err) =>
                                    toast({
                                      title: errMsg(err),
                                      intent: 'danger',
                                    }),
                                },
                              )
                            }
                          >
                            Aprovar
                          </Button>
                          <Button
                            size="sm"
                            intent="secondary"
                            onClick={() =>
                              decide.mutate(
                                { id: e.id, approve: false },
                                {
                                  onError: (err) =>
                                    toast({
                                      title: errMsg(err),
                                      intent: 'danger',
                                    }),
                                },
                              )
                            }
                          >
                            Rejeitar
                          </Button>
                        </div>
                      ) : (
                        <Badge
                          intent={
                            e.status === 'APPROVED'
                              ? 'success'
                              : e.status === 'REJECTED'
                                ? 'danger'
                                : 'warning'
                          }
                        >
                          {e.status === 'APPROVED'
                            ? 'Aprovada'
                            : e.status === 'REJECTED'
                              ? 'Rejeitada'
                              : 'Pendente'}
                        </Badge>
                      )}
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryBoundary>
        </CardBody>
      </Card>
    </div>
  );
}
