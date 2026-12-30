// components/workforce-planning/HrBudgetTab.tsx
// 12.6 Planeamento orçamental de RH: custo real de partida do Payroll + contratações aprovadas +
// saídas previstas + pressupostos explícitos. Valores em Decimal (strings vindas do backend),
// nenhuma taxa ou encargo fixo no código. Fluxo: revisão → validação (Finanças) → aprovação (Direção).
'use client';

import { platformCurrency } from '@/lib/format';
import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Copy,
  Download,
  Gauge,
  Plus,
  Scale,
  Settings2,
  Users,
  Wand2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { AreaLineChart } from '@/components/ui/charts/AreaLineChart';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { useHasRole } from '@/hooks/useCurrentRole';
import {
  exportBudgetCsv,
  useBudget,
  useBudgetAction,
  useBudgetCompare,
  useBudgetVsActual,
  useBudgets,
  useCloneBudget,
  useCreateBudget,
  useProjectBudget,
  useSetAssumptions,
  useWfpSettings,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import {
  BUDGET_CATEGORY,
  MONTH_NAMES,
  VERSION_STATUS,
  WFP_APPROVE_ROLES,
  WFP_MANAGE_ROLES,
} from './constants';
import { compact, downloadText, money, num, pct } from './format';
import {
  ActionBar,
  actionLabel,
  ApprovalTrail,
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
} from './shared';
import { ReportActions } from './ReportActions';
import type { BudgetCategory, WorkflowAction } from './types';

const ASSUMPTION_LABEL: Record<string, string> = {
  INFLATION_PCT: 'Inflação (% ao ano)',
  SALARY_ADJUST_PCT: 'Reajuste salarial (%)',
  PROMOTION_PCT: 'Promoções (% da massa salarial)',
  EMPLOYER_CHARGES_PCT: 'Encargos patronais (%)',
};

export function HrBudgetTab() {
  const toast = useToast();
  const canManage = useHasRole(WFP_MANAGE_ROLES);
  const canApprove = useHasRole(WFP_APPROVE_ROLES);
  const budgets = useBudgets();
  const settings = useWfpSettings();
  const [selected, setSelected] = useState<string | null>(null);
  const [currency, setCurrency] = useState<string | undefined>();
  const [compareWith, setCompareWith] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [assumptions, setAssumptions] = useState(false);
  const [reasonFor, setReasonFor] = useState<WorkflowAction | null>(null);

  const rows = useMemo(() => budgets.data?.rows ?? [], [budgets.data]);
  const id = selected ?? rows[0]?.id ?? null;
  useEffect(() => {
    if (selected && !rows.some((r) => r.id === selected)) setSelected(null);
  }, [rows, selected]);

  const detail = useBudget(id, currency);
  const vs = useBudgetVsActual(id);
  const compare = useBudgetCompare(id, compareWith);
  const act = useBudgetAction();
  const project = useProjectBudget();
  const clone = useCloneBudget();

  const run = (action: WorkflowAction, comment?: string) => {
    if (!id) return;
    act.mutate(
      { id, action, comment },
      {
        onSuccess: () => {
          toast({
            title: `${actionLabel(action)}: concluído.`,
            intent: 'success',
          });
          setReasonFor(null);
        },
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );
  };

  const exportCsv = async () => {
    if (!id) return;
    try {
      const r = await exportBudgetCsv(id);
      downloadText(r.filename, r.content);
    } catch (e) {
      toast({ title: errMsg(e), intent: 'danger' });
    }
  };

  const currencies = ['', ...Object.keys(settings.data?.exchangeRates ?? {})];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle
          title="Orçamento de RH"
          hint="Projeção dos custos com pessoal, versionada e com aprovação."
        />
        <div className="flex flex-wrap items-center gap-2">
          {rows.length > 0 && (
            <NativeSelect
              aria-label="Orçamento"
              density="sm"
              value={id ?? ''}
              onChange={(e) => {
                setSelected(e.target.value);
                setCompareWith(null);
              }}
            >
              {rows.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} {b.fiscalYear} · v{b.version}
                  {b.isForecast ? ' (reprevisão)' : ''} —{' '}
                  {VERSION_STATUS[b.status].label}
                </option>
              ))}
            </NativeSelect>
          )}
          {canManage && (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus size={14} aria-hidden /> Novo orçamento
            </Button>
          )}
        </div>
      </div>

      <QueryBoundary query={budgets}>
        {() =>
          rows.length === 0 ? (
            <EmptyState
              icon={Calculator}
              title="Ainda não há orçamentos de RH."
              description="Crie um orçamento e projete-o a partir do último período emitido no Payroll."
              action={
                canManage
                  ? {
                      label: 'Novo orçamento',
                      onClick: () => setCreating(true),
                    }
                  : undefined
              }
            />
          ) : (
            <QueryBoundary query={detail}>
              {(d) => {
                const cur = d.displayCurrency;
                const planned = d.totals.byMonth.map((v, i) => ({
                  x: i,
                  y: num(v),
                  xLabel: MONTH_NAMES[i] as string,
                }));
                const actual = (vs.data?.rows ?? []).flatMap((r, i) =>
                  r.actual === null
                    ? []
                    : [
                        {
                          x: i,
                          y: num(r.actual),
                          xLabel: MONTH_NAMES[i] as string,
                        },
                      ],
                );
                const cats = Object.entries(d.totals.byCategory).sort(
                  (a, b) => num(b[1]) - num(a[1]),
                );
                return (
                  <div className="space-y-6">
                    <Card>
                      <CardBody className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusPill
                              map={VERSION_STATUS}
                              value={d.budget.status}
                            />
                            {d.budget.isForecast && (
                              <Badge intent="info" dot={false}>
                                Reprevisão
                              </Badge>
                            )}
                            <span className="font-body text-xs text-ink-muted">
                              {d.budget.code} · v{d.budget.version} ·{' '}
                              {d.budget.currency}
                            </span>
                          </div>
                          <ActionBar
                            actions={nextActions(d.budget.status, 'BUDGET', {
                              manage: canManage,
                              approve: canApprove,
                            })}
                            pending={act.isPending}
                            onAct={(a) =>
                              a === 'REJECT' || a === 'RETURN'
                                ? setReasonFor(a)
                                : run(a)
                            }
                          />
                        </div>

                        <StatGrid>
                          <StatCard
                            icon={Calculator}
                            label="Custo total previsto"
                            value={money(d.totals.total, cur)}
                          />
                          <StatCard
                            icon={Users}
                            label="Custo médio por colaborador"
                            value={
                              d.kpis.avgCostPerEmployee
                                ? money(d.kpis.avgCostPerEmployee, cur)
                                : '—'
                            }
                            tone="blue"
                          />
                          <StatCard
                            icon={Gauge}
                            label="Orçamento consumido"
                            value={pct(vs.data?.consumedPct ?? null)}
                            tone="green"
                          />
                          <StatCard
                            icon={Scale}
                            label="Desvio vs. orçamento"
                            value={
                              vs.data ? money(vs.data.deviation, cur) : '—'
                            }
                            sub={
                              vs.data?.deviationPct != null
                                ? pct(vs.data.deviationPct)
                                : undefined
                            }
                            tone={
                              vs.data && num(vs.data.deviation) > 0
                                ? 'red'
                                : 'green'
                            }
                          />
                        </StatGrid>

                        <div className="flex flex-wrap items-center gap-2">
                          {canManage && d.editable && (
                            <>
                              <Button
                                size="sm"
                                intent="secondary"
                                onClick={() => setAssumptions(true)}
                              >
                                <Settings2 size={14} aria-hidden /> Pressupostos
                              </Button>
                              <Button
                                size="sm"
                                loading={project.isPending}
                                onClick={() =>
                                  project.mutate(
                                    { id: d.budget.id },
                                    {
                                      onSuccess: (r) =>
                                        toast({
                                          title: `Projeção feita a partir do Payroll de ${r.basePeriod} (${r.lines} linhas).`,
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
                                <Wand2 size={14} aria-hidden /> Projetar a
                                partir do Payroll
                              </Button>
                            </>
                          )}
                          {canManage && (
                            <>
                              <Button
                                size="sm"
                                intent="secondary"
                                onClick={() =>
                                  clone.mutate(
                                    { id: d.budget.id },
                                    {
                                      onSuccess: (b) => {
                                        setSelected(b.id);
                                        toast({
                                          title:
                                            'Nova versão criada em rascunho.',
                                          intent: 'success',
                                        });
                                      },
                                      onError: (e) =>
                                        toast({
                                          title: errMsg(e),
                                          intent: 'danger',
                                        }),
                                    },
                                  )
                                }
                              >
                                <Copy size={14} aria-hidden /> Nova versão
                              </Button>
                              <Button
                                size="sm"
                                intent="secondary"
                                onClick={() =>
                                  clone.mutate(
                                    { id: d.budget.id, forecast: true },
                                    {
                                      onSuccess: (b) => {
                                        setSelected(b.id);
                                        toast({
                                          title:
                                            'Reprevisão criada em rascunho.',
                                          intent: 'success',
                                        });
                                      },
                                      onError: (e) =>
                                        toast({
                                          title: errMsg(e),
                                          intent: 'danger',
                                        }),
                                    },
                                  )
                                }
                              >
                                Reprever
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            intent="secondary"
                            onClick={() => void exportCsv()}
                          >
                            <Download size={14} aria-hidden /> Exportar CSV
                          </Button>
                          <ReportActions kind="budget" id={d.budget.id} />
                          {currencies.length > 1 && (
                            <NativeSelect
                              aria-label="Moeda de apresentação"
                              density="sm"
                              value={currency ?? ''}
                              onChange={(e) =>
                                setCurrency(e.target.value || undefined)
                              }
                            >
                              {currencies.map((c) => (
                                <option key={c} value={c}>
                                  {c || `Moeda base (${d.budget.currency})`}
                                </option>
                              ))}
                            </NativeSelect>
                          )}
                        </div>

                        <div className="grid gap-5 lg:grid-cols-2">
                          <div>
                            <p className="mb-2 font-body text-sm font-semibold text-ink">
                              Orçamento vs. realizado (mês a mês)
                            </p>
                            {planned.every((p) => p.y === 0) ? (
                              <EmptyState
                                variant="inline"
                                title="Sem linhas orçamentadas."
                                description="Projete a partir do Payroll ou adicione linhas."
                              />
                            ) : (
                              <AreaLineChart
                                height={200}
                                yFormat={compact}
                                series={[
                                  { label: 'Orçamentado', points: planned },
                                  ...(actual.length
                                    ? [
                                        {
                                          label: 'Realizado (Payroll)',
                                          points: actual,
                                        },
                                      ]
                                    : []),
                                ]}
                              />
                            )}
                          </div>
                          <div>
                            <p className="mb-2 font-body text-sm font-semibold text-ink">
                              Por rubrica
                            </p>
                            {cats.length === 0 ? (
                              <EmptyState
                                variant="inline"
                                title="Sem rubricas."
                              />
                            ) : (
                              <Table>
                                <TableBody>
                                  {cats.map(([k, v]) => (
                                    <TableRow key={k}>
                                      <TableCell>
                                        {BUDGET_CATEGORY[k as BudgetCategory] ??
                                          k}
                                      </TableCell>
                                      <TableCell className="text-right font-semibold">
                                        {money(v, cur)}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            )}
                          </div>
                        </div>

                        {d.assumptions.length > 0 && (
                          <div>
                            <p className="mb-1 font-body text-xs font-semibold text-ink-muted">
                              Pressupostos usados
                            </p>
                            <ul className="flex flex-wrap gap-2">
                              {d.assumptions.map((a) => (
                                <li key={a.id}>
                                  <Badge intent="neutral" dot={false}>
                                    {ASSUMPTION_LABEL[a.key] ?? a.key}:{' '}
                                    {num(a.value)}
                                  </Badge>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {rows.filter(
                          (r) =>
                            r.rootId === d.budget.rootId &&
                            r.id !== d.budget.id,
                        ).length > 0 && (
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-body text-sm text-ink-muted">
                              Comparar com a versão
                            </span>
                            <NativeSelect
                              aria-label="Comparar com"
                              density="sm"
                              value={compareWith ?? ''}
                              onChange={(e) =>
                                setCompareWith(e.target.value || null)
                              }
                            >
                              <option value="">—</option>
                              {rows
                                .filter(
                                  (r) =>
                                    r.rootId === d.budget.rootId &&
                                    r.id !== d.budget.id,
                                )
                                .map((r) => (
                                  <option key={r.id} value={r.id}>
                                    v{r.version}
                                  </option>
                                ))}
                            </NativeSelect>
                          </div>
                        )}
                        {compareWith && (
                          <QueryBoundary query={compare}>
                            {(c) => (
                              <div className="rounded-card bg-surface-sunken p-3 font-body text-sm text-ink">
                                v{c.a.version} {money(c.a.total, cur)} → v
                                {c.b.version} {money(c.b.total, cur)} (
                                <strong>
                                  {num(c.delta) >= 0 ? '+' : ''}
                                  {money(c.delta, cur)}
                                </strong>
                                )
                              </div>
                            )}
                          </QueryBoundary>
                        )}
                        <ApprovalTrail items={d.approvals} />
                      </CardBody>
                    </Card>

                    {vs.data && (
                      <Card>
                        <CardBody className="space-y-3">
                          <SectionTitle
                            title="Desvios mensais"
                            hint="Realizado = custo patronal total emitido no Payroll."
                          />
                          <Table>
                            <TableHead>
                              <TableRow>
                                <TableHeaderCell>Mês</TableHeaderCell>
                                <TableHeaderCell className="text-right">
                                  Orçamentado
                                </TableHeaderCell>
                                <TableHeaderCell className="text-right">
                                  Realizado
                                </TableHeaderCell>
                                <TableHeaderCell className="text-right">
                                  Desvio
                                </TableHeaderCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {vs.data.rows.map((r, i) => (
                                <TableRow key={r.period}>
                                  <TableCell>{MONTH_NAMES[i]}</TableCell>
                                  <TableCell className="text-right">
                                    {money(r.planned, d.budget.currency)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {r.actual
                                      ? money(r.actual, d.budget.currency)
                                      : '—'}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    {r.variance ? (
                                      <Badge
                                        intent={
                                          r.exceeded ? 'danger' : 'success'
                                        }
                                      >
                                        {money(r.variance, d.budget.currency)}
                                        {r.variancePct != null
                                          ? ` (${pct(r.variancePct)})`
                                          : ''}
                                      </Badge>
                                    ) : (
                                      '—'
                                    )}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardBody>
                      </Card>
                    )}

                    {assumptions && (
                      <AssumptionsModal
                        id={d.budget.id}
                        initial={Object.fromEntries(
                          d.assumptions.map((a) => [a.key, num(a.value)]),
                        )}
                        onClose={() => setAssumptions(false)}
                      />
                    )}
                  </div>
                );
              }}
            </QueryBoundary>
          )
        }
      </QueryBoundary>

      {creating && (
        <NewBudgetModal
          onClose={() => setCreating(false)}
          onCreated={setSelected}
          baseCurrency={settings.data?.baseCurrency ?? platformCurrency()}
        />
      )}
      {reasonFor && (
        <ReasonModal
          title={actionLabel(reasonFor)}
          pending={act.isPending}
          onClose={() => setReasonFor(null)}
          onSubmit={(r) => run(reasonFor, r)}
        />
      )}
    </div>
  );
}

function NewBudgetModal({
  onClose,
  onCreated,
  baseCurrency,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
  baseCurrency: string;
}) {
  const toast = useToast();
  const create = useCreateBudget();
  const [name, setName] = useState('Orçamento de pessoal');
  const [year, setYear] = useState(String(THIS_YEAR + 1));
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Novo orçamento de RH"
      description={`Moeda base: ${baseCurrency}. Os pressupostos arrancam das Definições e dos encargos reais do Payroll.`}
      onClose={onClose}
      pending={create.isPending}
      error={error}
      submitLabel="Criar"
      onSubmit={() => {
        const fiscalYear = optNum(year);
        if (!name.trim() || !fiscalYear) {
          setError('Indique o nome e o ano fiscal.');
          return;
        }
        create.mutate(
          { name: name.trim(), fiscalYear },
          {
            onSuccess: (b) => {
              toast({
                title: 'Orçamento criado em rascunho.',
                intent: 'success',
              });
              onCreated(b.id);
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        );
      }}
    >
      <FormField label="Nome" htmlFor="wfp-bud-name">
        <Input
          id="wfp-bud-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <FormField label="Ano fiscal" htmlFor="wfp-bud-year">
        <Input
          id="wfp-bud-year"
          type="number"
          value={year}
          onChange={(e) => setYear(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function AssumptionsModal({
  id,
  initial,
  onClose,
}: {
  id: string;
  initial: Record<string, number>;
  onClose: () => void;
}) {
  const toast = useToast();
  const save = useSetAssumptions();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(initial).map(([k, v]) => [k, String(v)])),
  );
  const [error, setError] = useState('');
  const keys = Object.keys(ASSUMPTION_LABEL);
  return (
    <FormModal
      title="Pressupostos do orçamento"
      description="Cada alteração fica registada na auditoria. Câmbio e outras taxas configuram-se nas Definições."
      onClose={onClose}
      pending={save.isPending}
      error={error}
      onSubmit={() =>
        save.mutate(
          {
            id,
            assumptions: keys
              .filter((k) => optNum(values[k] ?? '') !== undefined)
              .map((k) => ({ key: k, value: optNum(values[k]) as number })),
          },
          {
            onSuccess: () => {
              toast({
                title:
                  'Pressupostos guardados. Volte a projetar para os aplicar.',
                intent: 'success',
              });
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {keys.map((k) => (
          <FormField
            key={k}
            label={ASSUMPTION_LABEL[k]}
            htmlFor={`wfp-ass-${k}`}
          >
            <Input
              id={`wfp-ass-${k}`}
              type="number"
              step="0.01"
              value={values[k] ?? ''}
              onChange={(e) =>
                setValues((p) => ({ ...p, [k]: e.target.value }))
              }
            />
          </FormField>
        ))}
      </div>
    </FormModal>
  );
}
