// components/workforce-planning/ProductivityTab.tsx
// 12.9 Análise de produtividade — SEMPRE ao nível de equipa/unidade, nunca vigilância individual.
// Funciona com métricas definidas manualmente (lançamento ou CSV); sem dados mostra um assistente.
'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  Clock,
  Gauge,
  Plus,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { AreaLineChart } from '@/components/ui/charts/AreaLineChart';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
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
import { Textarea } from '@/components/ui/Textarea';
import { useHasRole } from '@/hooks/useCurrentRole';
import {
  useCreateMetric,
  useImportPointsCsv,
  useProductivityByDepartment,
  useProductivityDashboard,
  useProductivityMetrics,
  useUpsertPoints,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import { METRIC_KIND, WFP_MANAGE_ROLES, WFP_PROPOSE_ROLES } from './constants';
import { int, money, pct, periodLabel } from './format';
import {
  DepartmentSelect,
  errMsg,
  FormModal,
  optNum,
  SectionTitle,
  StatCard,
  StatGrid,
} from './shared';
import type { MetricKind } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type Range = '3' | '6' | '12';

const UTIL: Record<
  'UNDERUSED' | 'BALANCED' | 'OVERLOADED',
  { label: string; intent: 'info' | 'success' | 'danger' }
> = {
  UNDERUSED: { label: 'Subutilização', intent: 'info' },
  BALANCED: { label: 'Equilibrado', intent: 'success' },
  OVERLOADED: { label: 'Sobrecarga', intent: 'danger' },
};

const monthKey = (offset: number): string => {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() - offset);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

const fmt = (v: number | null, digits = 1): string =>
  v === null
    ? '—'
    : v.toLocaleString('pt-PT', { maximumFractionDigits: digits });

export function ProductivityTab() {
  const canManage = useHasRole(WFP_MANAGE_ROLES);
  const canEnter = useHasRole(WFP_PROPOSE_ROLES);
  const [range, setRange] = useState<Range>('6');
  const [metricId, setMetricId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [entering, setEntering] = useState(false);

  const params = useMemo(
    () => ({ from: monthKey(Number(range) - 1), to: monthKey(0) }),
    [range],
  );
  const dashboard = useProductivityDashboard(params);
  const metrics = useProductivityMetrics();
  const byDept = useProductivityByDepartment(metricId);

  return (
    <div className="space-y-6">
      <AlertCard
        variant="info"
        title="Análise por equipa, não por pessoa"
        message="Os indicadores mostram unidades e equipas. Nunca se expõe desempenho individual, e as correlações são só indicativas."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodPills
          label="Período"
          options={[
            { value: '3', label: '3 meses' },
            { value: '6', label: '6 meses' },
            { value: '12', label: '12 meses' },
          ]}
          value={range}
          onChange={setRange}
        />
        <div className="flex gap-2">
          {canEnter && (metrics.data?.rows.length ?? 0) > 0 && (
            <Button
              size="sm"
              intent="secondary"
              onClick={() => setEntering(true)}
            >
              <Upload size={14} aria-hidden /> Lançar valores
            </Button>
          )}
          {canManage && (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus size={14} aria-hidden /> Nova métrica
            </Button>
          )}
        </div>
      </div>

      <QueryBoundary query={dashboard}>
        {(d) => {
          if (!d.configured) {
            return (
              <EmptyState
                icon={Gauge}
                title="Vamos configurar a produtividade"
                description={`${d.hint} Passo 1: defina uma métrica. Passo 2: lance valores por mês (ou importe um CSV).`}
                action={
                  canManage
                    ? {
                        label: 'Definir primeira métrica',
                        onClick: () => setCreating(true),
                      }
                    : undefined
                }
              />
            );
          }
          const util = d.utilization;
          return (
            <>
              {d.suppressed && (
                <AlertCard
                  variant="warning"
                  title="Equipa demasiado pequena"
                  message="Os rácios ficam ocultos quando a unidade tem menos pessoas do que o mínimo definido, para não identificar ninguém."
                />
              )}
              <StatGrid>
                <StatCard
                  icon={Users}
                  label="Resultado por FTE"
                  value={fmt(d.ratios?.resultPerFte ?? null)}
                  tone="blue"
                  sub={`${fmt(d.factors.fte)} FTE (Equivalente a Tempo Inteiro) · ${d.factors.headcount} pessoas`}
                />
                <StatCard
                  icon={Clock}
                  label="Resultado por hora trabalhada"
                  value={fmt(d.ratios?.resultPerHour ?? null, 2)}
                  sub={`${fmt(d.factors.workedHours, 0)} h (Assiduidade)`}
                />
                <StatCard
                  icon={Wallet}
                  label="Custo de pessoal / receita"
                  value={
                    d.ratios?.personnelCostToRevenuePct != null
                      ? pct(d.ratios.personnelCostToRevenuePct)
                      : '—'
                  }
                  tone="orange"
                  sub={
                    d.ratios?.costPerUnit != null
                      ? `Custo por unidade: ${money(d.ratios.costPerUnit)}`
                      : undefined
                  }
                />
                <StatCard
                  icon={Activity}
                  label="Utilização da capacidade"
                  value={util.ratio != null ? pct(util.ratio * 100, 0) : '—'}
                  tone="green"
                  sub={
                    util.state
                      ? UTIL[util.state].label
                      : 'Defina uma métrica de carga (horas)'
                  }
                />
              </StatGrid>

              <div className="grid gap-6 lg:grid-cols-2">
                {d.metrics.map((m) => (
                  <Card key={m.id}>
                    <CardBody className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-body text-sm font-semibold text-ink">
                            {m.name}
                          </p>
                          <p className="font-body text-xs text-ink-muted">
                            {METRIC_KIND[m.kind]} · {m.unit}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display text-lg font-bold text-ink">
                            {fmt(m.total, 0)}
                          </p>
                          {m.vsTargetPct != null && (
                            <Badge
                              intent={
                                m.vsTargetPct >= 100 ? 'success' : 'warning'
                              }
                            >
                              {pct(m.vsTargetPct, 0)} da meta
                            </Badge>
                          )}
                        </div>
                      </div>
                      <AreaLineChart
                        height={150}
                        series={[
                          {
                            label: m.name,
                            points: m.series.map((s, i) => ({
                              x: i,
                              y: s.value,
                              xLabel: periodLabel(s.period),
                            })),
                          },
                        ]}
                      />
                      <Button
                        size="xs"
                        intent="ghost"
                        onClick={() => setMetricId(m.id)}
                      >
                        Comparar entre unidades
                      </Button>
                    </CardBody>
                  </Card>
                ))}
              </div>

              <Card>
                <CardBody className="space-y-3">
                  <SectionTitle
                    title="Fatores explicativos (agregados)"
                    hint={d.disclaimer}
                  />
                  <dl className="grid grid-cols-2 gap-3 font-body text-sm lg:grid-cols-4">
                    {[
                      [
                        'Absentismo',
                        d.factors.absenteeismPct == null
                          ? '—'
                          : pct(d.factors.absenteeismPct),
                      ],
                      ['Horas extra', `${fmt(d.factors.overtimeHours, 0)} h`],
                      [
                        'Rotatividade (12 m)',
                        d.factors.turnoverPct12m == null
                          ? '—'
                          : pct(d.factors.turnoverPct12m),
                      ],
                      [
                        'Antiguidade média',
                        `${fmt(d.factors.avgTenureYears)} anos`,
                      ],
                    ].map(([k, v]) => (
                      <div
                        key={k}
                        className="rounded-card bg-surface-sunken p-3"
                      >
                        <dt className="text-xs text-ink-muted">{k}</dt>
                        <dd className="font-display text-lg font-bold text-ink">
                          {v}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  {d.correlations.length > 0 && (
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeaderCell>Métrica</TableHeaderCell>
                          <TableHeaderCell>Fator</TableHeaderCell>
                          <TableHeaderCell className="text-right">
                            Correlação (indicativa)
                          </TableHeaderCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {d.correlations.map((c) => (
                          <TableRow key={`${c.metric}-${c.factor}`}>
                            <TableCell>{c.metric}</TableCell>
                            <TableCell>{c.factor}</TableCell>
                            <TableCell className="text-right">
                              {c.r === null ? '—' : c.r.toLocaleString('pt-PT')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                  <p className="font-body text-xs text-ink-muted">
                    Correlação não é causalidade — use estes valores só como
                    pista para investigar.
                  </p>
                  {util.state && (
                    <Badge intent={UTIL[util.state].intent}>
                      {UTIL[util.state].label}: carga{' '}
                      {fmt(util.workloadHours, 0)} h para capacidade de{' '}
                      {fmt(util.capacityHours, 0)} h
                    </Badge>
                  )}
                </CardBody>
              </Card>

              {metricId && (
                <Card>
                  <CardBody className="space-y-3">
                    <SectionTitle
                      title="Comparação entre unidades"
                      hint="Mês corrente. Unidades pequenas ficam ocultas."
                    />
                    <QueryBoundary query={byDept}>
                      {(c) =>
                        c.rows.length === 0 ? (
                          <EmptyState
                            variant="inline"
                            title="Sem valores por unidade neste mês."
                          />
                        ) : (
                          <Table>
                            <TableHead>
                              <TableRow>
                                <TableHeaderCell>Unidade</TableHeaderCell>
                                <TableHeaderCell className="text-right">
                                  Valor ({c.unit})
                                </TableHeaderCell>
                                <TableHeaderCell className="text-right">
                                  Pessoas
                                </TableHeaderCell>
                                <TableHeaderCell className="text-right">
                                  Por FTE
                                </TableHeaderCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {c.rows.map((r) => (
                                <TableRow key={String(r.departmentId)}>
                                  <TableCell>{r.department}</TableCell>
                                  <TableCell className="text-right">
                                    {fmt(r.value, 0)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {r.suppressed ? '< mín.' : int(r.headcount)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {r.suppressed ? '—' : fmt(r.perFte)}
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
              )}
            </>
          );
        }}
      </QueryBoundary>

      {creating && <NewMetricModal onClose={() => setCreating(false)} />}
      {entering && <EnterValuesModal onClose={() => setEntering(false)} />}
    </div>
  );
}

function NewMetricModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const create = useCreateMetric();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<MetricKind>('VOLUME');
  const [unit, setUnit] = useState('unidades');
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Nova métrica de produtividade"
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!name.trim() || !unit.trim()) {
          setError('Indique o nome e a unidade.');
          return;
        }
        create.mutate(
          {
            name: name.trim(),
            kind,
            unit: unit.trim(),
            target: optNum(target),
          },
          {
            onSuccess: () => {
              toast({ title: 'Métrica criada.', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        );
      }}
    >
      <FormField label="Nome" htmlFor="wfp-m-name">
        <Input
          id="wfp-m-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tipo" htmlFor="wfp-m-kind">
          <NativeSelect
            id="wfp-m-kind"
            className="w-full"
            value={kind}
            onChange={(e) => setKind(e.target.value as MetricKind)}
          >
            {Object.entries(METRIC_KIND).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Unidade" htmlFor="wfp-m-unit">
          <Input
            id="wfp-m-unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          />
        </FormField>
        <FormField label="Meta mensal (opcional)" htmlFor="wfp-m-target">
          <Input
            id="wfp-m-target"
            type="number"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </FormField>
      </div>
    </FormModal>
  );
}

const ENTER_VALUES_MODAL_STEPS = ['Métrica e valor', 'Importar CSV'] as const;

function EnterValuesModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const metrics = useProductivityMetrics();
  const upsert = useUpsertPoints();
  const importCsv = useImportPointsCsv();
  const [metricId, setMetricId] = useState('');
  const [period, setPeriod] = useState(monthKey(1));
  const [dept, setDept] = useState<number | undefined>();
  const [value, setValue] = useState('');
  const [csv, setCsv] = useState('');
  const [error, setError] = useState('');
  const metric = metricId || metrics.data?.rows[0]?.id || '';

  const done = (msg: string) => {
    toast({ title: msg, intent: 'success' });
    onClose();
  };

  const stepper = useStepper(ENTER_VALUES_MODAL_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Lançar valores"
      description="Um valor por mês e unidade; ou cole um CSV com cabeçalho period,departmentId,value."
      onClose={onClose}
      pending={upsert.isPending || importCsv.isPending}
      error={error}
      wide
      onSubmit={() => {
        if (!metric) {
          setError('Escolha a métrica.');
          return;
        }
        if (csv.trim()) {
          importCsv.mutate(
            { id: metric, csv },
            {
              onSuccess: (r) =>
                done(
                  `${r.upserted} valores importados${r.rejected ? `, ${r.rejected} rejeitados` : ''}.`,
                ),
              onError: (e) => setError(errMsg(e)),
            },
          );
          return;
        }
        const v = optNum(value);
        if (v === undefined) {
          setError('Indique o valor.');
          return;
        }
        upsert.mutate(
          { id: metric, points: [{ period, departmentId: dept, value: v }] },
          {
            onSuccess: () => done('Valor guardado.'),
            onError: (e) => setError(errMsg(e)),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Métrica" htmlFor="wfp-v-metric">
          <NativeSelect
            id="wfp-v-metric"
            className="w-full"
            value={metric}
            onChange={(e) => setMetricId(e.target.value)}
          >
            {(metrics.data?.rows ?? []).map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Mês (AAAA-MM)" htmlFor="wfp-v-period">
            <Input
              id="wfp-v-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            />
          </FormField>
          <FormField label="Unidade" htmlFor="wfp-v-dept">
            <DepartmentSelect
              id="wfp-v-dept"
              value={dept}
              onChange={setDept}
              allLabel="Toda a organização"
            />
          </FormField>
          <FormField label="Valor" htmlFor="wfp-v-value">
            <Input
              id="wfp-v-value"
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Ou importar CSV" htmlFor="wfp-v-csv">
          <Textarea
            id="wfp-v-csv"
            rows={4}
            placeholder="period,departmentId,value"
            value={csv}
            onChange={(e) => setCsv(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}
