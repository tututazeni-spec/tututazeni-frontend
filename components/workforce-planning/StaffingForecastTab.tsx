// components/workforce-planning/StaffingForecastTab.tsx
// 12.1 Planeamento de efetivos: planos versionados (rascunho → revisão → aprovado → vigente),
// fatores de previsão editáveis, previsão calculada no backend, planeado vs. realizado e
// comparação entre versões. O plano nunca altera colaboradores reais.
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Plus,
  Sparkles,
  TrendingUp,
  UserMinus,
  Users,
} from 'lucide-react';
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
  useCloneVersion,
  useCreatePlan,
  usePlanCompare,
  usePlanVersion,
  usePlanVsActual,
  useRunForecast,
  useUpdateFactors,
  useVersionAction,
  useWfpPlans,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import {
  HORIZON,
  METHOD,
  PERIODICITY,
  VERSION_STATUS,
  WFP_APPROVE_ROLES,
  WFP_MANAGE_ROLES,
} from './constants';
import { int, pct, periodLabel, signed } from './format';
import {
  ActionBar,
  actionLabel,
  ApprovalTrail,
  DepartmentSelect,
  errMsg,
  FormModal,
  nextActions,
  optNum,
  ReasonModal,
  SectionTitle,
  StatCard,
  StatGrid,
  StatusPill,
  THIS_YEAR,
  useDepartmentName,
} from './shared';
import { ReportActions } from './ReportActions';
import type {
  CreatePlanBody,
  ForecastFactors,
  StrategicObjective,
  WfpForecastMethod,
  WfpHorizon,
  WfpPeriodicity,
  WfpPlan,
  WorkflowAction,
} from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

export function StaffingForecastTab() {
  const toast = useToast();
  const canManage = useHasRole(WFP_MANAGE_ROLES);
  const canApprove = useHasRole(WFP_APPROVE_ROLES);
  const plans = useWfpPlans();
  const [planId, setPlanId] = useState<string | null>(null);
  const [versionId, setVersionId] = useState<string | null>(null);
  const [compareWith, setCompareWith] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingFactors, setEditingFactors] = useState(false);
  const [actionNeeds, setActionNeeds] = useState<WorkflowAction | null>(null);

  const list = useMemo(() => plans.data ?? [], [plans.data]);
  const plan = list.find((p) => p.id === planId) ?? list[0] ?? null;

  useEffect(() => {
    if (!plan) return;
    const first = plan.activeVersion ?? plan.latestVersion;
    if (!versionId || !plan.versions.some((v) => v.id === versionId)) {
      setVersionId(first?.id ?? null);
    }
  }, [plan, versionId]);

  const detail = usePlanVersion(versionId);
  const vsActual = usePlanVsActual(versionId);
  const compare = usePlanCompare(versionId, compareWith);
  const act = useVersionAction();
  const clone = useCloneVersion();
  const forecast = useRunForecast();
  const deptName = useDepartmentName();

  const runAction = (action: WorkflowAction, comment?: string) => {
    if (!versionId) return;
    act.mutate(
      { versionId, action, comment },
      {
        onSuccess: () => {
          toast({
            title: `${actionLabel(action)}: concluído.`,
            intent: 'success',
          });
          setActionNeeds(null);
        },
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle
          title="Planos de efetivos"
          hint="Cada plano tem versões; só a vigente conta."
        />
        {canManage && (
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} aria-hidden /> Novo plano
          </Button>
        )}
      </div>

      <QueryBoundary query={plans}>
        {() =>
          list.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="Ainda não há planos de efetivos."
              description="Crie o primeiro plano para prever quantas pessoas vai precisar."
              action={
                canManage
                  ? { label: 'Novo plano', onClick: () => setCreating(true) }
                  : undefined
              }
            />
          ) : (
            <>
              <PeriodPills
                label="Plano"
                options={list.map((p) => ({
                  value: p.id,
                  label: `${p.name} · ${p.fiscalYear}`,
                }))}
                value={plan?.id ?? ''}
                onChange={(id) => {
                  setPlanId(id);
                  setVersionId(null);
                  setCompareWith(null);
                }}
              />

              {plan && (
                <Card>
                  <CardBody className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display text-lg font-bold text-ink">
                          {plan.name}
                        </h3>
                        <p className="font-body text-xs text-ink-muted">
                          {plan.code} · {HORIZON[plan.horizon]} ·{' '}
                          {PERIODICITY[plan.periodicity]} ·{' '}
                          {METHOD[plan.method]} · {plan.currency}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <NativeSelect
                          aria-label="Versão"
                          density="sm"
                          value={versionId ?? ''}
                          onChange={(e) => setVersionId(e.target.value)}
                        >
                          {plan.versions.map((v) => (
                            <option key={v.id} value={v.id}>
                              v{v.version} — {VERSION_STATUS[v.status].label}
                            </option>
                          ))}
                        </NativeSelect>
                        {canManage && versionId && (
                          <Button
                            size="sm"
                            intent="secondary"
                            loading={clone.isPending}
                            onClick={() =>
                              clone.mutate(versionId, {
                                onSuccess: (v) => {
                                  setVersionId(v.id);
                                  toast({
                                    title: `Nova versão v${v.version} criada em rascunho.`,
                                    intent: 'success',
                                  });
                                },
                                onError: (e) =>
                                  toast({ title: errMsg(e), intent: 'danger' }),
                              })
                            }
                          >
                            <Copy size={14} aria-hidden /> Nova versão
                          </Button>
                        )}
                      </div>
                    </div>

                    {Array.isArray(plan.strategicObjectives) &&
                      plan.strategicObjectives.length > 0 && (
                        <div>
                          <p className="font-body text-xs font-semibold text-ink-muted">
                            Alinhamento estratégico
                          </p>
                          <ul className="mt-1 flex flex-wrap gap-2">
                            {plan.strategicObjectives.map(
                              (o: StrategicObjective) => (
                                <li key={o.title}>
                                  <Badge intent="info" dot={false}>
                                    {o.title}
                                  </Badge>
                                </li>
                              ),
                            )}
                          </ul>
                        </div>
                      )}

                    <QueryBoundary query={detail}>
                      {(d) => (
                        <div className="space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <StatusPill
                              map={VERSION_STATUS}
                              value={d.version.status}
                            />
                            <ReportActions kind="plan" id={d.version.id} />
                            <ActionBar
                              actions={nextActions(d.version.status, 'PLAN', {
                                manage: canManage,
                                approve: canApprove,
                              })}
                              pending={act.isPending}
                              onAct={(a) =>
                                a === 'REJECT' || a === 'RETURN'
                                  ? setActionNeeds(a)
                                  : runAction(a)
                              }
                            />
                          </div>

                          <StatGrid>
                            <StatCard
                              icon={Users}
                              label="Efetivo atual"
                              value={int(d.kpis.currentHeadcount)}
                            />
                            <StatCard
                              icon={TrendingUp}
                              label="Previsto no fim do período"
                              value={int(d.kpis.endPlanned)}
                              tone="green"
                            />
                            <StatCard
                              icon={Sparkles}
                              label="Variação líquida prevista"
                              value={signed(d.kpis.netVariation)}
                              tone="blue"
                            />
                            <StatCard
                              icon={UserMinus}
                              label="Rotatividade prevista"
                              value={pct(d.kpis.expectedTurnoverPct)}
                              tone="orange"
                            />
                          </StatGrid>

                          {canManage && d.editable && (
                            <div className="flex flex-wrap items-center gap-2 rounded-card bg-surface-sunken p-3">
                              <Button
                                size="sm"
                                intent="secondary"
                                onClick={() => setEditingFactors(true)}
                              >
                                Fatores de previsão
                              </Button>
                              {(
                                [
                                  'COMBINED',
                                  'TREND',
                                  'RATIO',
                                ] as WfpForecastMethod[]
                              ).map((m) => (
                                <Button
                                  key={m}
                                  size="sm"
                                  loading={forecast.isPending}
                                  onClick={() =>
                                    forecast.mutate(
                                      { versionId: d.version.id, method: m },
                                      {
                                        onSuccess: (r) =>
                                          toast({
                                            title: `Previsão calculada (${r.lines} linhas).`,
                                            intent: 'success',
                                          }),
                                        onError: (e) =>
                                          toast({
                                            title: errMsg(e),
                                            intent: 'danger',
                                          }),
                                      },
                                    )
                                  }
                                >
                                  Calcular — {METHOD[m]}
                                </Button>
                              ))}
                            </div>
                          )}

                          <div className="grid gap-5 lg:grid-cols-2">
                            <div>
                              <p className="mb-2 font-body text-sm font-semibold text-ink">
                                Atual → previsto por período
                              </p>
                              {d.totals.every((t) => t.planned === 0) ? (
                                <EmptyState
                                  variant="inline"
                                  title="Sem previsão calculada."
                                  description="Defina os fatores e calcule a previsão."
                                />
                              ) : (
                                <Table>
                                  <TableHead>
                                    <TableRow>
                                      <TableHeaderCell>Período</TableHeaderCell>
                                      <TableHeaderCell className="text-right">
                                        Previsto
                                      </TableHeaderCell>
                                      <TableHeaderCell className="text-right">
                                        Entradas
                                      </TableHeaderCell>
                                      <TableHeaderCell className="text-right">
                                        Saídas
                                      </TableHeaderCell>
                                      <TableHeaderCell className="text-right">
                                        Variação
                                      </TableHeaderCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {d.totals.map((t) => (
                                      <TableRow key={t.period}>
                                        <TableCell>
                                          {periodLabel(t.period)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {int(t.planned)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {int(t.hires)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {int(t.exits)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {signed(t.planned - t.current)}
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              )}
                            </div>

                            <div>
                              <p className="mb-2 font-body text-sm font-semibold text-ink">
                                Planeado vs. realizado
                              </p>
                              <QueryBoundary query={vsActual}>
                                {(v) => {
                                  const planned = v.rows.map((r, i) => ({
                                    x: i,
                                    y: r.planned,
                                    xLabel: periodLabel(r.period),
                                  }));
                                  const actual = v.rows
                                    .map((r, i) => ({
                                      x: i,
                                      y: r.actual,
                                      xLabel: periodLabel(r.period),
                                    }))
                                    .filter(
                                      (
                                        p,
                                      ): p is {
                                        x: number;
                                        y: number;
                                        xLabel: string;
                                      } => p.y !== null,
                                    );
                                  return planned.length < 2 ? (
                                    <EmptyState
                                      variant="inline"
                                      title="Sem dados para comparar."
                                    />
                                  ) : (
                                    <AreaLineChart
                                      height={200}
                                      series={[
                                        { label: 'Planeado', points: planned },
                                        ...(actual.length
                                          ? [
                                              {
                                                label: 'Realizado',
                                                points: actual,
                                              },
                                            ]
                                          : []),
                                      ]}
                                    />
                                  );
                                }}
                              </QueryBoundary>
                            </div>
                          </div>

                          {d.positions.length > 0 && (
                            <details className="rounded-card border border-border p-3">
                              <summary className="cursor-pointer font-body text-sm font-semibold text-ink">
                                Detalhe por departamento ({d.positions.length}{' '}
                                linhas)
                              </summary>
                              <div className="mt-3 max-h-80 overflow-auto">
                                <Table>
                                  <TableHead>
                                    <TableRow>
                                      <TableHeaderCell>Unidade</TableHeaderCell>
                                      <TableHeaderCell>Período</TableHeaderCell>
                                      <TableHeaderCell className="text-right">
                                        Atual
                                      </TableHeaderCell>
                                      <TableHeaderCell className="text-right">
                                        Previsto
                                      </TableHeaderCell>
                                      <TableHeaderCell className="text-right">
                                        Variação
                                      </TableHeaderCell>
                                    </TableRow>
                                  </TableHead>
                                  <TableBody>
                                    {d.positions.slice(0, 400).map((p, i) => (
                                      <TableRow
                                        key={`${p.departmentId}-${p.period}-${i}`}
                                      >
                                        <TableCell>
                                          {deptName(p.departmentId)}
                                        </TableCell>
                                        <TableCell>
                                          {periodLabel(p.period)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {int(p.currentHeadcount)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {int(p.plannedHeadcount)}
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {signed(
                                            p.plannedHeadcount -
                                              p.currentHeadcount,
                                          )}
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </details>
                          )}

                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-body text-sm text-ink-muted">
                              Comparar com
                            </span>
                            <NativeSelect
                              aria-label="Comparar com a versão"
                              density="sm"
                              value={compareWith ?? ''}
                              onChange={(e) =>
                                setCompareWith(e.target.value || null)
                              }
                            >
                              <option value="">—</option>
                              {plan.versions
                                .filter((v) => v.id !== versionId)
                                .map((v) => (
                                  <option key={v.id} value={v.id}>
                                    v{v.version}
                                  </option>
                                ))}
                            </NativeSelect>
                          </div>
                          {compareWith && (
                            <QueryBoundary query={compare}>
                              {(c) => (
                                <div className="rounded-card bg-surface-sunken p-3 font-body text-sm text-ink">
                                  <p>
                                    Efetivo previsto no fim: v{c.a.version}{' '}
                                    <strong>{int(c.a.kpis.endPlanned)}</strong>{' '}
                                    → v{c.b.version}{' '}
                                    <strong>{int(c.b.kpis.endPlanned)}</strong>{' '}
                                    ({c.diffs.length} diferenças por
                                    unidade/período).
                                  </p>
                                </div>
                              )}
                            </QueryBoundary>
                          )}

                          <ApprovalTrail items={d.approvals} />
                        </div>
                      )}
                    </QueryBoundary>
                  </CardBody>
                </Card>
              )}
            </>
          )
        }
      </QueryBoundary>

      {creating && (
        <NewPlanModal
          onClose={() => setCreating(false)}
          onCreated={(p) => {
            setPlanId(p.id);
            setVersionId(p.versions[0]?.id ?? null);
          }}
        />
      )}
      {editingFactors && detail.data && (
        <FactorsModal
          versionId={detail.data.version.id}
          initial={detail.data.version.factors ?? {}}
          notes={detail.data.version.notes ?? ''}
          onClose={() => setEditingFactors(false)}
        />
      )}
      {actionNeeds && (
        <ReasonModal
          title={actionLabel(actionNeeds)}
          onClose={() => setActionNeeds(null)}
          onSubmit={(reason) => runAction(actionNeeds, reason)}
          pending={act.isPending}
        />
      )}
    </div>
  );
}

const NEW_PLAN_MODAL_STEPS = ['Plano', 'Objetivos'] as const;

function NewPlanModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (p: WfpPlan) => void;
}) {
  const toast = useToast();
  const create = useCreatePlan();
  const [name, setName] = useState('');
  const [year, setYear] = useState(String(THIS_YEAR + 1));
  const [horizon, setHorizon] = useState<WfpHorizon>('ANNUAL');
  const [periodicity, setPeriodicity] = useState<WfpPeriodicity>('QUARTERLY');
  const [method, setMethod] = useState<WfpForecastMethod>('COMBINED');
  const [objectives, setObjectives] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const fiscalYear = optNum(year);
    if (!name.trim() || !fiscalYear) {
      setError('Indique o nome e o ano fiscal.');
      return;
    }
    const body: CreatePlanBody = {
      name: name.trim(),
      fiscalYear,
      horizon,
      periodicity,
      method,
      strategicObjectives: objectives
        .split('\n')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((title) => ({ title })),
    };
    create.mutate(body, {
      onSuccess: (p) => {
        toast({ title: 'Plano criado em rascunho.', intent: 'success' });
        onCreated(p);
        onClose();
      },
      onError: (e) => setError(errMsg(e)),
    });
  };

  const validateStep = (s: number): string => {
    if (s === 0 && (!name.trim() || !optNum(year))) {
      return 'Indique o nome e o ano fiscal.';
    }
    return '';
  };
  const stepper = useStepper(NEW_PLAN_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Novo plano de efetivos"
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      submitLabel="Criar plano"
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Nome" htmlFor="wfp-plan-name">
          <Input
            id="wfp-plan-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Ano fiscal" htmlFor="wfp-plan-year">
            <Input
              id="wfp-plan-year"
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          </FormField>
          <FormField label="Horizonte" htmlFor="wfp-plan-horizon">
            <NativeSelect
              id="wfp-plan-horizon"
              className="w-full"
              value={horizon}
              onChange={(e) => setHorizon(e.target.value as WfpHorizon)}
            >
              {Object.entries(HORIZON).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Periodicidade" htmlFor="wfp-plan-periodicity">
            <NativeSelect
              id="wfp-plan-periodicity"
              className="w-full"
              value={periodicity}
              onChange={(e) => setPeriodicity(e.target.value as WfpPeriodicity)}
            >
              {Object.entries(PERIODICITY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Método de previsão" htmlFor="wfp-plan-method">
            <NativeSelect
              id="wfp-plan-method"
              className="w-full"
              value={method}
              onChange={(e) => setMethod(e.target.value as WfpForecastMethod)}
            >
              {Object.entries(METHOD).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField
          label="Objetivos estratégicos (um por linha)"
          htmlFor="wfp-plan-objectives"
          hint="Alinhamento do plano com a estratégia da empresa."
        >
          <Textarea
            id="wfp-plan-objectives"
            rows={3}
            value={objectives}
            onChange={(e) => setObjectives(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

function FactorsModal({
  versionId,
  initial,
  notes,
  onClose,
}: {
  versionId: string;
  initial: ForecastFactors;
  notes: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const update = useUpdateFactors();
  const [growth, setGrowth] = useState(String(initial.growthPct ?? 0));
  const [turnover, setTurnover] = useState(String(initial.turnoverPct ?? 0));
  const [retirements, setRetirements] = useState(
    String(initial.retirements ?? 0),
  );
  const [absenteeism, setAbsenteeism] = useState(
    String(initial.absenteeismPct ?? 0),
  );
  const [text, setText] = useState(notes);
  const [error, setError] = useState('');

  const field = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void,
    hint?: string,
  ) => (
    <FormField label={label} htmlFor={id} hint={hint}>
      <Input
        id={id}
        type="number"
        step="0.1"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </FormField>
  );

  return (
    <FormModal
      title="Fatores de previsão"
      description="Pressupostos editáveis e auditados. Nada é aplicado a colaboradores reais."
      onClose={onClose}
      pending={update.isPending}
      error={error}
      onSubmit={() =>
        update.mutate(
          {
            versionId,
            notes: text,
            factors: {
              ...initial,
              growthPct: optNum(growth) ?? 0,
              turnoverPct: optNum(turnover) ?? 0,
              retirements: optNum(retirements) ?? 0,
              absenteeismPct: optNum(absenteeism) ?? 0,
            },
          },
          {
            onSuccess: () => {
              toast({ title: 'Fatores guardados.', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {field(
          'wfp-f-growth',
          'Crescimento do negócio (% ao ano)',
          growth,
          setGrowth,
        )}
        {field(
          'wfp-f-turnover',
          'Rotatividade esperada (% ao ano)',
          turnover,
          setTurnover,
        )}
        {field(
          'wfp-f-retire',
          'Reformas esperadas (nº de pessoas)',
          retirements,
          setRetirements,
        )}
        {field(
          'wfp-f-abs',
          'Absentismo (%)',
          absenteeism,
          setAbsenteeism,
          'Reforço de cobertura necessário.',
        )}
      </div>
      <FormField label="Notas" htmlFor="wfp-f-notes">
        <Textarea
          id="wfp-f-notes"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
