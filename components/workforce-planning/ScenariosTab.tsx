// components/workforce-planning/ScenariosTab.tsx
// 12.8 Cenários de força de trabalho — SANDBOX: nada aqui altera colaboradores, contratos ou
// salários. Cenários de redução/reorganização são restritos a uma lista de pessoas e cada abertura
// é auditada. Escolher um cenário regista a decisão; promovê-lo cria só uma nova versão em rascunho
// de um plano de efetivos, que segue o fluxo normal de aprovação.
'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  GitCompare,
  Lock,
  Play,
  Plus,
  Scale,
  TrendingDown,
  Users,
  Wallet,
} from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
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
import { Textarea } from '@/components/ui/Textarea';
import { useHasRole } from '@/hooks/useCurrentRole';
import {
  exportScenarioCsv,
  useChooseScenario,
  useCloneScenario,
  useComputeScenario,
  useCreateScenario,
  usePromoteScenario,
  useScenario,
  useScenarioCompare,
  useScenarioJob,
  useScenarios,
  useWfpPlans,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import {
  SCENARIO_ASSUMPTIONS,
  SCENARIO_STATUS,
  SCENARIO_TYPE,
  WFP_APPROVE_ROLES,
  WFP_MANAGE_ROLES,
} from './constants';
import {
  compact,
  downloadText,
  int,
  money,
  num,
  periodLabel,
  signed,
} from './format';
import {
  errMsg,
  FormModal,
  optNum,
  SectionTitle,
  StatCard,
  StatGrid,
  StatusPill,
  THIS_YEAR,
} from './shared';
import { ReportActions } from './ReportActions';
import type { ScenarioType } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

const SENS_LABEL: Record<string, string> = {
  volumeGrowthPct: 'Crescimento do volume',
  turnoverPct: 'Rotatividade',
  salaryAdjustPct: 'Reajuste salarial',
  inflationPct: 'Inflação',
  extraHeadcount: 'Colaboradores a acrescentar',
  reductionHeadcount: 'Colaboradores a reduzir',
};

const SENSITIVE: ScenarioType[] = ['REDUCTION', 'REORGANIZATION'];

export function ScenariosTab() {
  const toast = useToast();
  const canManage = useHasRole(WFP_MANAGE_ROLES);
  const canApprove = useHasRole(WFP_APPROVE_ROLES);
  const list = useScenarios();
  const [selected, setSelected] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [promoting, setPromoting] = useState(false);

  const rows = useMemo(() => list.data?.rows ?? [], [list.data]);
  const id = selected ?? rows[0]?.id ?? null;
  const detail = useScenario(id);
  const compare = useScenarioCompare(picked);
  const job = useScenarioJob(jobId);
  const compute = useComputeScenario();
  const clone = useCloneScenario();

  const refetchDetail = detail.refetch;
  const refetchList = list.refetch;
  useEffect(() => {
    if (job.data?.status === 'DONE') {
      toast({ title: 'Cálculo concluído.', intent: 'success' });
      setJobId(null);
      void refetchDetail();
      void refetchList();
    } else if (job.data?.status === 'FAILED') {
      toast({ title: job.data.error ?? 'O cálculo falhou.', intent: 'danger' });
      setJobId(null);
    }
  }, [job.data?.status, job.data?.error, toast, refetchDetail, refetchList]);

  const togglePick = (sid: string) =>
    setPicked((p) =>
      p.includes(sid)
        ? p.filter((x) => x !== sid)
        : p.length >= 4
          ? p
          : [...p, sid],
    );

  const exportCsv = async () => {
    if (!id) return;
    try {
      const r = await exportScenarioCsv(id);
      downloadText(r.filename, r.content);
    } catch (e) {
      toast({ title: errMsg(e), intent: 'danger' });
    }
  };

  return (
    <div className="space-y-6">
      <AlertCard
        variant="info"
        title="Ambiente de simulação"
        message="Os cenários nunca alteram dados reais. Os de redução e reorganização são restritos à lista de pessoas definida e cada abertura fica registada."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle
          title="Cenários"
          hint="Compare até 4 cenários marcando-os na lista."
        />
        {canManage && (
          <Button onClick={() => setCreating(true)}>
            <Plus size={16} aria-hidden /> Novo cenário
          </Button>
        )}
      </div>

      <QueryBoundary query={list}>
        {() =>
          rows.length === 0 ? (
            <EmptyState
              icon={GitCompare}
              title="Ainda não há cenários."
              description="Crie um cenário base e compare-o com expansão, redução ou automatização."
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
              <ul className="space-y-2">
                {rows.map((r) => (
                  <li key={r.id}>
                    <Card
                      interactive
                      onClick={() => setSelected(r.id)}
                      className={r.id === id ? 'ring-2 ring-brand' : undefined}
                    >
                      <CardBody className="space-y-1.5 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-body text-sm font-semibold text-ink">
                            {r.name}
                          </p>
                          <Checkbox
                            aria-label={`Comparar ${r.name}`}
                            checked={picked.includes(r.id)}
                            onClick={(e) => e.stopPropagation()}
                            onChange={() => togglePick(r.id)}
                          />
                        </div>
                        <p className="font-body text-xs text-ink-muted">
                          {r.code} · v{r.version} · {SCENARIO_TYPE[r.type]}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusPill map={SCENARIO_STATUS} value={r.status} />
                          {r.restricted && (
                            <Badge intent="warning" dot={false}>
                              <Lock size={11} aria-hidden /> Restrito
                            </Badge>
                          )}
                        </div>
                      </CardBody>
                    </Card>
                  </li>
                ))}
              </ul>

              <div className="space-y-6">
                <QueryBoundary query={detail}>
                  {(d) => {
                    const s = d.scenario.summary;
                    const hc = d.results.map((r, i) => ({
                      x: i,
                      y: num(r.headcount),
                      xLabel: periodLabel(r.period),
                    }));
                    const cost = d.results.map((r, i) => ({
                      x: i,
                      y: num(r.personnelCost) + num(r.implementationCost),
                      xLabel: periodLabel(r.period),
                    }));
                    const busy = d.scenario.status === 'COMPUTING' || !!jobId;
                    return (
                      <Card>
                        <CardBody className="space-y-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="font-display text-lg font-bold text-ink">
                                {d.scenario.name}
                              </h3>
                              <p className="font-body text-xs text-ink-muted">
                                {SCENARIO_TYPE[d.scenario.type]} · início{' '}
                                {periodLabel(d.scenario.startPeriod)} ·{' '}
                                {d.scenario.horizonMonths} meses
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {canManage && (
                                <Button
                                  size="sm"
                                  loading={compute.isPending || busy}
                                  onClick={() =>
                                    compute.mutate(d.scenario.id, {
                                      onSuccess: (r) => setJobId(r.jobId),
                                      onError: (e) =>
                                        toast({
                                          title: errMsg(e),
                                          intent: 'danger',
                                        }),
                                    })
                                  }
                                >
                                  <Play size={14} aria-hidden />{' '}
                                  {s ? 'Recalcular' : 'Calcular'}
                                </Button>
                              )}
                              {canManage && (
                                <Button
                                  size="sm"
                                  intent="secondary"
                                  onClick={() =>
                                    clone.mutate(d.scenario.id, {
                                      onSuccess: (n) => {
                                        setSelected(n.id);
                                        toast({
                                          title: 'Nova versão criada.',
                                          intent: 'success',
                                        });
                                      },
                                      onError: (e) =>
                                        toast({
                                          title: errMsg(e),
                                          intent: 'danger',
                                        }),
                                    })
                                  }
                                >
                                  <Copy size={14} aria-hidden /> Nova versão
                                </Button>
                              )}
                              {s && (
                                <Button
                                  size="sm"
                                  intent="secondary"
                                  onClick={() => void exportCsv()}
                                >
                                  <Download size={14} aria-hidden /> CSV
                                </Button>
                              )}
                              {s && (
                                <ReportActions
                                  kind="scenario"
                                  id={d.scenario.id}
                                />
                              )}
                            </div>
                          </div>

                          {busy && (
                            <p
                              className="font-body text-sm text-ink-muted"
                              role="status"
                            >
                              A calcular… {job.data?.progress ?? 0}%
                            </p>
                          )}

                          {s ? (
                            <>
                              <StatGrid>
                                <StatCard
                                  icon={Wallet}
                                  label="Custo total (período)"
                                  value={money(s.totalCost)}
                                  sub={`Implementação: ${money(s.totalImplementationCost)}`}
                                />
                                <StatCard
                                  icon={Users}
                                  label="Headcount no fim"
                                  value={int(Math.round(s.endHeadcount))}
                                  sub={`${signed(Math.round(s.headcountVariation))} vs. hoje`}
                                  tone="blue"
                                />
                                <StatCard
                                  icon={Scale}
                                  label="Poupança / investimento"
                                  value={money(s.savingOrInvestment)}
                                  sub="vs. cenário sem alterações"
                                  tone={
                                    num(s.savingOrInvestment) > 0
                                      ? 'orange'
                                      : 'green'
                                  }
                                />
                                <StatCard
                                  icon={TrendingDown}
                                  label="Lacunas críticas abertas"
                                  value={
                                    s.criticalGapsOpen == null
                                      ? '—'
                                      : int(s.criticalGapsOpen)
                                  }
                                  tone="red"
                                  sub={
                                    s.sourcePayrollPeriod
                                      ? `Payroll de ${s.sourcePayrollPeriod}`
                                      : undefined
                                  }
                                />
                              </StatGrid>
                              <div className="grid gap-5 lg:grid-cols-2">
                                <div>
                                  <p className="mb-2 font-body text-sm font-semibold text-ink">
                                    Headcount por mês
                                  </p>
                                  <AreaLineChart
                                    height={180}
                                    series={[
                                      { label: 'Headcount', points: hc },
                                    ]}
                                  />
                                </div>
                                <div>
                                  <p className="mb-2 font-body text-sm font-semibold text-ink">
                                    Custo por mês
                                  </p>
                                  <AreaLineChart
                                    height={180}
                                    yFormat={compact}
                                    series={[{ label: 'Custo', points: cost }]}
                                  />
                                </div>
                              </div>
                              {s.sensitivity.length > 0 && (
                                <div>
                                  <p className="mb-2 font-body text-sm font-semibold text-ink">
                                    Análise de sensibilidade (±10 % em cada
                                    pressuposto)
                                  </p>
                                  <Table>
                                    <TableHead>
                                      <TableRow>
                                        <TableHeaderCell>
                                          Pressuposto
                                        </TableHeaderCell>
                                        <TableHeaderCell className="text-right">
                                          Variação
                                        </TableHeaderCell>
                                        <TableHeaderCell className="text-right">
                                          Custo total
                                        </TableHeaderCell>
                                        <TableHeaderCell className="text-right">
                                          Impacto
                                        </TableHeaderCell>
                                      </TableRow>
                                    </TableHead>
                                    <TableBody>
                                      {s.sensitivity.map((x, i) => (
                                        <TableRow key={`${x.key}-${i}`}>
                                          <TableCell>
                                            {SENS_LABEL[x.key] ?? x.key}
                                          </TableCell>
                                          <TableCell className="text-right">
                                            {signed(x.deltaPct)} %
                                          </TableCell>
                                          <TableCell className="text-right">
                                            {money(x.totalCost)}
                                          </TableCell>
                                          <TableCell className="text-right">
                                            {x.variationPct == null
                                              ? '—'
                                              : `${signed(x.variationPct)} %`}
                                          </TableCell>
                                        </TableRow>
                                      ))}
                                    </TableBody>
                                  </Table>
                                </div>
                              )}
                            </>
                          ) : (
                            !busy && (
                              <EmptyState
                                variant="inline"
                                title="Ainda não calculado."
                                description="Carregue em «Calcular» para ver os resultados."
                              />
                            )
                          )}

                          <div className="flex flex-wrap gap-2">
                            {canApprove && d.scenario.status === 'COMPUTED' && (
                              <Button
                                size="sm"
                                onClick={() => setChoosing(true)}
                              >
                                Escolher este cenário
                              </Button>
                            )}
                            {canManage && d.scenario.status === 'CHOSEN' && (
                              <Button
                                size="sm"
                                onClick={() => setPromoting(true)}
                              >
                                Promover a plano de efetivos
                              </Button>
                            )}
                          </div>
                          {d.scenario.decisionNote && (
                            <p className="rounded-card bg-surface-sunken p-3 font-body text-sm text-ink">
                              <strong>Decisão:</strong>{' '}
                              {d.scenario.decisionNote}
                            </p>
                          )}
                          {choosing && (
                            <ChooseModal
                              id={d.scenario.id}
                              onClose={() => setChoosing(false)}
                            />
                          )}
                          {promoting && (
                            <PromoteModal
                              id={d.scenario.id}
                              onClose={() => setPromoting(false)}
                            />
                          )}
                        </CardBody>
                      </Card>
                    );
                  }}
                </QueryBoundary>

                {picked.length >= 2 && (
                  <Card>
                    <CardBody className="space-y-3">
                      <SectionTitle title="Comparação lado a lado" />
                      <QueryBoundary query={compare}>
                        {(c) => (
                          <Table>
                            <TableHead>
                              <TableRow>
                                <TableHeaderCell>Indicador</TableHeaderCell>
                                {c.scenarios.map((s) => (
                                  <TableHeaderCell
                                    key={s.id}
                                    className="text-right"
                                  >
                                    {s.name}
                                  </TableHeaderCell>
                                ))}
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {[
                                [
                                  'Custo total',
                                  (s: (typeof c.scenarios)[number]) =>
                                    s.summary
                                      ? money(s.summary.totalCost)
                                      : '—',
                                ],
                                [
                                  'Custo de implementação',
                                  (s: (typeof c.scenarios)[number]) =>
                                    s.summary
                                      ? money(s.summary.totalImplementationCost)
                                      : '—',
                                ],
                                [
                                  'Headcount no fim',
                                  (s: (typeof c.scenarios)[number]) =>
                                    s.summary
                                      ? int(Math.round(s.summary.endHeadcount))
                                      : '—',
                                ],
                                [
                                  'Variação de headcount',
                                  (s: (typeof c.scenarios)[number]) =>
                                    s.summary
                                      ? signed(
                                          Math.round(
                                            s.summary.headcountVariation,
                                          ),
                                        )
                                      : '—',
                                ],
                                [
                                  'Poupança / investimento',
                                  (s: (typeof c.scenarios)[number]) =>
                                    s.summary
                                      ? money(s.summary.savingOrInvestment)
                                      : '—',
                                ],
                                [
                                  'Lacunas críticas abertas',
                                  (s: (typeof c.scenarios)[number]) =>
                                    s.summary?.criticalGapsOpen == null
                                      ? '—'
                                      : int(s.summary.criticalGapsOpen),
                                ],
                              ].map(([label, fn]) => (
                                <TableRow key={String(label)}>
                                  <TableCell className="font-semibold">
                                    {String(label)}
                                  </TableCell>
                                  {c.scenarios.map((s) => (
                                    <TableCell
                                      key={s.id}
                                      className="text-right"
                                    >
                                      {(fn as (x: typeof s) => string)(s)}
                                    </TableCell>
                                  ))}
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        )}
                      </QueryBoundary>
                    </CardBody>
                  </Card>
                )}
              </div>
            </div>
          )
        }
      </QueryBoundary>

      {creating && (
        <NewScenarioModal
          onClose={() => setCreating(false)}
          onCreated={setSelected}
        />
      )}
    </div>
  );
}

const PRESETS: Partial<Record<ScenarioType, Record<string, string>>> = {
  EXPANSION: { VOLUME_GROWTH_PCT: '15', EXTRA_HEADCOUNT: '20' },
  REDUCTION: { REDUCTION_HEADCOUNT: '10', HIRING_FREEZE: '1' },
  AUTOMATION: { AUTOMATION_SAVING_PCT: '10' },
  OPTIMISTIC: { VOLUME_GROWTH_PCT: '20', TURNOVER_PCT: '5' },
  PESSIMISTIC: {
    VOLUME_GROWTH_PCT: '-10',
    TURNOVER_PCT: '15',
    HIRING_FREEZE: '1',
  },
};

const NEW_SCENARIO_MODAL_STEPS = [
  'Cenário',
  'Pressupostos',
  'Descrição',
] as const;

function NewScenarioModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const toast = useToast();
  const create = useCreateScenario();
  const [name, setName] = useState('');
  const [type, setType] = useState<ScenarioType>('EXPANSION');
  const [start, setStart] = useState(`${THIS_YEAR + 1}-01`);
  const [months, setMonths] = useState('12');
  const [description, setDescription] = useState('');
  const [values, setValues] = useState<Record<string, string>>(
    PRESETS.EXPANSION ?? {},
  );
  const [error, setError] = useState('');
  const sensitive = SENSITIVE.includes(type);

  const stepper = useStepper(NEW_SCENARIO_MODAL_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Novo cenário"
      description={
        sensitive
          ? 'Cenário sensível: fica restrito a si e às pessoas que indicar depois.'
          : undefined
      }
      onClose={onClose}
      pending={create.isPending}
      error={error}
      wide
      onSubmit={() => {
        if (!name.trim() || !/^\d{4}-\d{2}$/.test(start)) {
          setError('Indique o nome e o mês de início (AAAA-MM).');
          return;
        }
        create.mutate(
          {
            name: name.trim(),
            type,
            description: description.trim() || undefined,
            startPeriod: start,
            horizonMonths: optNum(months) ?? 12,
            assumptions: Object.entries(values)
              .map(([key, v]) => ({ key, value: optNum(v) }))
              .filter(
                (a): a is { key: string; value: number } =>
                  a.value !== undefined,
              ),
          },
          {
            onSuccess: (s) => {
              toast({
                title: 'Cenário criado. Carregue em «Calcular».',
                intent: 'success',
              });
              onCreated(s.id);
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nome" htmlFor="wfp-sc-name">
            <Input
              id="wfp-sc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label="Tipo" htmlFor="wfp-sc-type">
            <NativeSelect
              id="wfp-sc-type"
              className="w-full"
              value={type}
              onChange={(e) => {
                const t = e.target.value as ScenarioType;
                setType(t);
                setValues(PRESETS[t] ?? {});
              }}
            >
              {Object.entries(SCENARIO_TYPE).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Mês de início (AAAA-MM)" htmlFor="wfp-sc-start">
            <Input
              id="wfp-sc-start"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </FormField>
          <FormField label="Horizonte (meses)" htmlFor="wfp-sc-months">
            <Input
              id="wfp-sc-months"
              type="number"
              min={1}
              max={60}
              value={months}
              onChange={(e) => setMonths(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          {SCENARIO_ASSUMPTIONS.map((a) => (
            <FormField
              key={a.key}
              label={a.label}
              htmlFor={`wfp-sc-${a.key}`}
              hint={a.hint || undefined}
            >
              <Input
                id={`wfp-sc-${a.key}`}
                type="number"
                step="0.1"
                value={values[a.key] ?? ''}
                onChange={(e) =>
                  setValues((p) => ({ ...p, [a.key]: e.target.value }))
                }
              />
            </FormField>
          ))}
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <FormField label="Descrição" htmlFor="wfp-sc-desc">
          <Textarea
            id="wfp-sc-desc"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

function ChooseModal({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const choose = useChooseScenario();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Escolher cenário"
      description="Regista a decisão e a justificação. Não altera nenhum dado real."
      onClose={onClose}
      pending={choose.isPending}
      error={error}
      submitDisabled={!note.trim()}
      onSubmit={() =>
        choose.mutate(
          { id, decisionNote: note.trim() },
          {
            onSuccess: () => {
              toast({ title: 'Decisão registada.', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        )
      }
    >
      <FormField label="Justificação" htmlFor="wfp-choose-note">
        <Textarea
          id="wfp-choose-note"
          rows={4}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function PromoteModal({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const plans = useWfpPlans();
  const promote = usePromoteScenario();
  const [planId, setPlanId] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Promover a plano de efetivos"
      description="Cria uma nova versão em rascunho do plano escolhido, que segue o fluxo normal de aprovação."
      onClose={onClose}
      pending={promote.isPending}
      error={error}
      submitDisabled={!planId}
      submitLabel="Promover"
      onSubmit={() =>
        promote.mutate(
          { id, planId },
          {
            onSuccess: (r) => {
              toast({
                title: `Nova versão do plano criada (rascunho).`,
                intent: 'success',
                description: r.planVersionId,
              });
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        )
      }
    >
      <FormField label="Plano" htmlFor="wfp-promote-plan">
        <NativeSelect
          id="wfp-promote-plan"
          className="w-full"
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
        >
          <option value="">Selecione…</option>
          {(plans.data ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} · {p.fiscalYear}
            </option>
          ))}
        </NativeSelect>
      </FormField>
    </FormModal>
  );
}
