// components/ai-hr/workforce/WorkforceAnalyticsTab.tsx
// 16.7 AI Workforce Analytics: previsões agregadas da força de trabalho (efectivo, rotatividade,
// absentismo, horas extra, custo), com intervalos, cenários base/optimista/pessimista, anomalias
// com os grupos que mais contribuem e previsto × real. Só agregado; sem previsões individuais.

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  ClipboardCheck,
  RefreshCw,
  Target,
} from 'lucide-react';
import {
  useWorkforceAnalyze,
  useWorkforceDepartments,
  useWorkforceHistory,
  useWorkforceLatest,
  useWorkforceOverview,
} from '@/hooks/useAiHr';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  AreaLineChart,
  type AreaLineSeries,
} from '@/components/ui/charts/AreaLineChart';
import { AiBadge } from '../core/AiBadge';
import { BLOCK_LABELS } from '../constants';
import type {
  WorkforceMetric,
  WorkforceMetricKey,
  WorkforceOverview,
  WorkforcePayload,
} from '../types';

type Scenario = 'baseline' | 'optimistic' | 'pessimistic';

const SCENARIO_LABEL: Readonly<Record<Scenario, string>> = {
  baseline: 'Base',
  optimistic: 'Optimista',
  pessimistic: 'Pessimista',
};

const RELIABILITY: Readonly<
  Record<
    'ALTA' | 'MEDIA' | 'BAIXA',
    { label: string; intent: 'success' | 'warning' | 'danger' }
  >
> = {
  ALTA: { label: 'Fiabilidade alta', intent: 'success' },
  MEDIA: { label: 'Fiabilidade média', intent: 'warning' },
  BAIXA: { label: 'Fiabilidade baixa', intent: 'danger' },
};

const fmt = (v: number, unit: string) =>
  `${Number.isInteger(v) ? v : v.toFixed(1)}${unit}`;

export function WorkforceAnalyticsTab() {
  const overview = useWorkforceOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar a análise da força de trabalho"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="Previsões agregadas, nunca individuais"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="A análise da força de trabalho volta quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Análise da força de trabalho ainda não activa"
              message="Peça ao administrador ou ao RH para activar esta funcionalidade."
            />
          ) : (
            <Active overview={o} />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

function Active({ overview }: { overview: WorkforceOverview }) {
  const toast = useToast();
  const latest = useWorkforceLatest(overview.canView);
  const history = useWorkforceHistory(overview.canView);
  const analyze = useWorkforceAnalyze();
  const depts = useWorkforceDepartments(overview.canGenerate);
  const [deptId, setDeptId] = useState<string>('ALL');
  const [horizon, setHorizon] = useState<number>(6);
  const [fresh, setFresh] = useState<WorkforcePayload | null>(null);
  const [notice, setNotice] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const k = overview.kpis;
  const saved = latest.data?.suggestion ?? null;
  const payload = fresh ?? saved?.payload ?? null;

  const run = () => {
    setNotice(null);
    analyze.mutate(
      {
        horizon,
        ...(deptId !== 'ALL' ? { departmentId: Number(deptId) } : {}),
        refresh: true,
      },
      {
        onSuccess: (r) => {
          if (!r.ok) {
            setNotice({
              title: BLOCK_LABELS[r.status] ?? 'Não foi possível analisar',
              message: r.message,
            });
          } else {
            setFresh(r.payload);
            toast({
              title: r.reused
                ? 'Análise recente reutilizada'
                : 'Previsões geradas',
              intent: 'success',
            });
          }
        },
      },
    );
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          icon={BarChart3}
          label="Análises"
          value={k.analyses}
          sub="Nos últimos 90 dias"
        />
        <KpiCard
          icon={Target}
          label="Exactidão"
          value={k.accuracy === null ? '—' : `${k.accuracy}%`}
          sub="Previsto × realizado"
        />
        <KpiCard
          icon={AlertTriangle}
          label="Anomalias"
          value={k.anomalies}
          intent={k.anomalies ? 'warning' : 'success'}
          sub="Na última análise"
        />
        <KpiCard
          icon={ClipboardCheck}
          label="Lacuna face ao plano"
          value={k.planGap === null ? '—' : k.planGap}
          intent={k.planGap ? 'warning' : 'success'}
          sub="Lugares planeados − efectivo"
        />
      </div>

      {notice && (
        <AlertCard
          variant="danger"
          title={notice.title}
          message={notice.message}
        />
      )}

      <Card>
        <CardHeader className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-ink">
            Previsões da força de trabalho
          </h3>
          <AiBadge />
        </CardHeader>
        <CardBody className="space-y-4">
          {overview.canGenerate && (
            <div className="flex flex-wrap items-end gap-3">
              <PeriodPills
                label="Horizonte"
                options={[
                  { value: 3, label: '3 meses' },
                  { value: 6, label: '6 meses' },
                  { value: 12, label: '12 meses' },
                ]}
                value={horizon}
                onChange={setHorizon}
              />
              <div className="w-56">
                <Select
                  variant="underline"
                  icon={Building2}
                  items={[
                    { value: 'ALL', label: 'Toda a organização' },
                    ...(depts.data?.items ?? []).map((d) => ({
                      value: String(d.id),
                      label: d.name,
                    })),
                  ]}
                  value={deptId}
                  onValueChange={setDeptId}
                  className="w-full"
                />
              </div>
              <Button onClick={run} disabled={analyze.isPending}>
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
                {analyze.isPending
                  ? 'A calcular…'
                  : payload
                    ? 'Actualizar previsões'
                    : 'Gerar previsões'}
              </Button>
            </div>
          )}
          {latest.isLoading || analyze.isPending ? (
            <Skeleton
              rows={3}
              itemClassName="h-12 w-full rounded-card bg-surface-sunken"
              wrapperClassName="space-y-2"
            />
          ) : payload ? (
            <Result payload={payload} />
          ) : (
            <EmptyState
              icon={BarChart3}
              title="Ainda não há previsões"
              description={
                overview.canGenerate
                  ? 'Escolha o horizonte e gere a primeira análise.'
                  : 'Ainda não foi gerada nenhuma análise.'
              }
            />
          )}
        </CardBody>
      </Card>

      {(history.data?.items.length ?? 0) > 0 && (
        <Card>
          <CardHeader>
            <h3 className="text-base font-semibold text-ink">
              Análises anteriores
            </h3>
          </CardHeader>
          <CardBody>
            <ul className="divide-y divide-line text-sm">
              {history.data?.items.map((h) => (
                <li key={h.id} className="flex justify-between gap-3 py-2">
                  <span className="text-ink">{h.title}</span>
                  <span className="text-ink-muted">
                    {new Date(h.createdAt).toLocaleDateString('pt-PT')}
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
    </div>
  );
}

function Result({ payload }: { payload: WorkforcePayload }) {
  const available = payload.metrics.filter((m) => m.available);
  const [key, setKey] = useState<WorkforceMetricKey | null>(null);
  const [scenario, setScenario] = useState<Scenario>('baseline');

  if (payload.suppressed) {
    return (
      <AlertCard
        variant="warning"
        title="Grupo demasiado pequeno"
        message={payload.explanation.summary}
      />
    );
  }
  const metric = available.find((m) => m.key === key) ?? available[0];
  return (
    <div className="space-y-5">
      <div className="space-y-2 rounded-card bg-surface-sunken p-4">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold text-ink">Em resumo</h4>
          <Badge
            intent={payload.explanation.source === 'AI' ? 'info' : 'neutral'}
          >
            {payload.explanation.source === 'AI'
              ? 'Texto da IA'
              : 'Texto automático'}
          </Badge>
        </div>
        <p className="text-sm text-ink">{payload.explanation.summary}</p>
        {payload.explanation.drivers.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
            {payload.explanation.drivers.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}
        {payload.explanation.assumptionsToReview.length > 0 && (
          <div>
            <p className="text-xs font-semibold uppercase text-ink-muted">
              Pressupostos a rever
            </p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
              {payload.explanation.assumptionsToReview.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {available.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Sem dados históricos"
          description="Ainda não há histórico suficiente para calcular previsões."
        />
      ) : (
        <>
          <PeriodPills
            label="Indicador"
            options={available.map((m) => ({ value: m.key, label: m.label }))}
            value={metric.key}
            onChange={setKey}
          />
          <MetricView
            metric={metric}
            scenario={scenario}
            onScenario={setScenario}
          />
        </>
      )}

      {payload.planning && <PlanningBlock planning={payload.planning} />}

      {payload.influences.length > 0 && (
        <div>
          <h4 className="mb-1 text-sm font-semibold text-ink">
            Factores de influência
          </h4>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
            {payload.influences.map((i) => (
              <li key={i.code}>{i.text}</li>
            ))}
          </ul>
        </div>
      )}

      {payload.checks.length > 0 && (
        <div>
          <h4 className="mb-1 text-sm font-semibold text-ink">
            Previsto × realizado
            {payload.accuracy !== null && (
              <span className="ml-2 font-normal text-ink-muted">
                exactidão {payload.accuracy}%
              </span>
            )}
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-ink-muted">
                <tr>
                  <th className="py-1 pr-3">Indicador</th>
                  <th className="py-1 pr-3">Mês</th>
                  <th className="py-1 pr-3">Previsto</th>
                  <th className="py-1 pr-3">Real</th>
                  <th className="py-1">Desvio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {payload.checks.map((c) => (
                  <tr key={`${c.metric}-${c.month}`}>
                    <td className="py-1 pr-3">
                      {payload.metrics.find((m) => m.key === c.metric)?.label ??
                        c.metric}
                    </td>
                    <td className="py-1 pr-3">{c.month}</td>
                    <td className="py-1 pr-3">{c.predicted}</td>
                    <td className="py-1 pr-3">{c.actual}</td>
                    <td className="py-1">
                      {c.deviation > 0 ? '+' : ''}
                      {c.deviation}
                      {c.deviationPct !== null ? ` (${c.deviationPct}%)` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricView({
  metric,
  scenario,
  onScenario,
}: {
  metric: WorkforceMetric;
  scenario: Scenario;
  onScenario: (s: Scenario) => void;
}) {
  const f = metric.forecast;
  if (!f || f.insufficient) {
    return (
      <AlertCard
        variant="warning"
        title={metric.label}
        message={metric.explanation}
      />
    );
  }
  const series: AreaLineSeries[] = [
    {
      label: 'Histórico',
      points: f.history.map((p, i) => ({ x: i, y: p.value, xLabel: p.month })),
    },
    {
      label: SCENARIO_LABEL[scenario],
      points: [
        {
          x: f.history.length - 1,
          y: f.history[f.history.length - 1].value,
          xLabel: f.history[f.history.length - 1].month,
        },
        ...f[scenario].map((p, i) => ({
          x: f.history.length + i,
          y: p.value,
          xLabel: p.month,
        })),
      ],
    },
  ];
  const rel = metric.reliability ? RELIABILITY[metric.reliability] : null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <PeriodPills
          label="Cenário"
          options={(Object.keys(SCENARIO_LABEL) as Scenario[]).map((s) => ({
            value: s,
            label: SCENARIO_LABEL[s],
          }))}
          value={scenario}
          onChange={onScenario}
        />
        {rel && <Badge intent={rel.intent}>{rel.label}</Badge>}
        {f.seasonal && <Badge intent="info">Com sazonalidade</Badge>}
      </div>
      <AreaLineChart series={series} yFormat={(v) => fmt(v, metric.unit)} />
      <p className="text-sm text-ink-muted">{metric.explanation}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-ink-muted">
            <tr>
              <th className="py-1 pr-3">Mês</th>
              <th className="py-1 pr-3">{SCENARIO_LABEL[scenario]}</th>
              <th className="py-1">Intervalo</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {f[scenario].map((p) => (
              <tr key={p.month}>
                <td className="py-1 pr-3">{p.month}</td>
                <td className="py-1 pr-3 font-medium">
                  {fmt(p.value, metric.unit)}
                </td>
                <td className="py-1 text-ink-muted">
                  {fmt(p.low, metric.unit)} – {fmt(p.high, metric.unit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {metric.anomalies.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-ink">
            Valores fora do padrão
          </h4>
          {metric.anomalies.map((a) => {
            const c = metric.contributors.find((x) => x.month === a.month);
            return (
              <div
                key={a.month}
                className="rounded-card bg-surface-sunken p-3 text-sm"
              >
                <p className="text-ink">
                  <strong>{a.month}</strong>: {fmt(a.value, metric.unit)}{' '}
                  (esperado ≈ {fmt(a.expected, metric.unit)}) —{' '}
                  {a.direction === 'UP' ? 'acima' : 'abaixo'} do padrão.
                </p>
                {c && c.groups.length > 0 && (
                  <p className="mt-1 text-ink-muted">
                    Mais contribuíram:{' '}
                    {c.groups
                      .map(
                        (g) =>
                          `${g.label} (${g.delta > 0 ? '+' : ''}${g.delta})`,
                      )
                      .join(', ')}
                    {c.suppressed > 0
                      ? ` · ${c.suppressed} grupo(s) pequeno(s) não mostrado(s)`
                      : ''}
                    .
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PlanningBlock({
  planning,
}: {
  planning: NonNullable<WorkforcePayload['planning']>;
}) {
  return (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-ink">
        Previsão × plano de lugares
      </h4>
      <p className="text-sm text-ink-muted">
        Há {planning.plannedHeadcount} lugares planeados nos cargos e{' '}
        {planning.currentHeadcount} pessoas hoje (
        {planning.gap > 0
          ? `faltam ${planning.gap}`
          : planning.gap < 0
            ? `há ${-planning.gap} acima do plano`
            : 'plano cumprido'}
        ).
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-ink-muted">
            <tr>
              <th className="py-1 pr-3">Mês</th>
              <th className="py-1 pr-3">Efectivo previsto</th>
              <th className="py-1">Lugares por preencher</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {planning.months.map((m) => (
              <tr key={m.month}>
                <td className="py-1 pr-3">{m.month}</td>
                <td className="py-1 pr-3">{m.forecast}</td>
                <td className="py-1">{m.gap}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
