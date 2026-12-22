// components/ai-hr/performance/PerformanceInsightsTab.tsx
// 16.4 AI Performance Insights: padrões agregados de desempenho, enviesamento de avaliadores
// (só RH/Admin/Auditoria), rascunho de resumo de feedback e guia de conversa para o gestor.
// A IA nunca atribui notas: só ajuda quem avalia. Sem monitorização contínua.

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  Download,
  BarChart3,
  ClipboardList,
  RefreshCw,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
  User,
  Users,
} from 'lucide-react';
import {
  usePerformanceAnalyze,
  usePerformanceBiasReports,
  usePerformanceConversationGuide,
  usePerformanceCycles,
  usePerformanceFeedback,
  usePerformanceFeedbackSummary,
  usePerformanceHistory,
  usePerformanceLatest,
  usePerformanceOverview,
  usePerformancePeople,
} from '@/hooks/useAiHr';
import { downloadFromApi } from '@/lib/download';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { Select } from '@/components/ui/Select';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { AiBadge } from '../core/AiBadge';
import { BLOCK_LABELS } from '../constants';
import type {
  PerformanceDirection,
  PerformanceFactor,
  PerformanceFactorStrength,
  PerformanceGuidePayload,
  PerformanceOverview,
  PerformancePayload,
  PerformanceSummaryPayload,
} from '../types';

type PaneId = 'patterns' | 'bias' | 'summary' | 'guide';

const STRENGTH_LABELS: Readonly<Record<PerformanceFactorStrength, string>> = {
  NEGLIGIBLE: 'Sem relação visível',
  WEAK: 'Relação fraca',
  MODERATE: 'Relação moderada',
  STRONG: 'Relação forte',
};

const GOAL_STATUS: Readonly<Record<string, string>> = {
  ON_TRACK: 'No rumo',
  AT_RISK: 'Em risco',
  OFF_TRACK: 'Fora do rumo',
  COMPLETED: 'Concluído',
};

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

function DirectionIcon({ d }: { d: PerformanceDirection }) {
  if (d === 'UP')
    return <TrendingUp className="h-4 w-4 text-success" aria-label="A subir" />;
  if (d === 'DOWN')
    return (
      <TrendingDown className="h-4 w-4 text-danger" aria-label="A descer" />
    );
  return <span className="text-xs text-ink-muted">estável</span>;
}

export function PerformanceInsightsTab() {
  const overview = usePerformanceOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar os insights de desempenho"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="A IA ajuda quem avalia, não avalia"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="Os insights de desempenho voltam quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Insights de desempenho ainda não activos"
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

function Active({ overview }: { overview: PerformanceOverview }) {
  const [pane, setPane] = useState<PaneId>('patterns');
  const k = overview.kpis;
  const panes: { value: PaneId; label: string }[] = [
    { value: 'patterns', label: 'Padrões' },
    ...(overview.canSeeBias
      ? [{ value: 'bias' as const, label: 'Calibração dos avaliadores' }]
      : []),
    ...(overview.canGenerate
      ? [
          { value: 'summary' as const, label: 'Resumo de feedback' },
          { value: 'guide' as const, label: 'Guia de conversa' },
        ]
      : []),
  ];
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
          icon={ClipboardList}
          label="Ciclos analisados"
          value={k.cyclesAnalysed}
          sub="Na última análise"
        />
        <KpiCard
          icon={AlertTriangle}
          label="Equipas em atenção"
          value={k.teamsFlagged}
          intent={k.teamsFlagged ? 'warning' : 'success'}
          sub="Sinais ao nível da equipa"
        />
        {overview.canSeeBias ? (
          <KpiCard
            icon={ShieldCheck}
            label="Avaliadores a rever"
            value={k.biasFlagged ?? '—'}
            intent={k.biasFlagged ? 'warning' : 'success'}
            sub="Sinais para calibração"
          />
        ) : (
          <KpiCard
            icon={Users}
            label="Rascunhos meus"
            value={k.drafts}
            sub="Resumos e guias"
          />
        )}
      </div>

      <PeriodPills
        label="Secção"
        options={panes}
        value={pane}
        onChange={setPane}
      />

      {pane === 'patterns' && <PatternsPane overview={overview} />}
      {pane === 'bias' && overview.canSeeBias && (
        <BiasPane overview={overview} />
      )}
      {pane === 'summary' && <PersonPane mode="summary" overview={overview} />}
      {pane === 'guide' && <PersonPane mode="guide" overview={overview} />}
    </div>
  );
}

// ── Padrões agregados ──────────────────────────────────────────────────────

function PatternsPane({ overview }: { overview: PerformanceOverview }) {
  const toast = useToast();
  const latest = usePerformanceLatest(overview.canView);
  const history = usePerformanceHistory(overview.canView);
  const cycles = usePerformanceCycles(overview.canGenerate);
  const analyze = usePerformanceAnalyze();
  const feedback = usePerformanceFeedback();
  const [cycleId, setCycleId] = useState('');
  const [fresh, setFresh] = useState<{
    id: string;
    payload: PerformancePayload;
  } | null>(null);
  const [notice, setNotice] = useState<{
    variant: 'warning' | 'danger';
    title: string;
    message: string;
  } | null>(null);

  const saved = latest.data?.suggestion ?? null;
  const current =
    fresh ?? (saved ? { id: saved.id, payload: saved.payload } : null);

  const run = (refresh: boolean) => {
    setNotice(null);
    analyze.mutate(
      { ...(cycleId ? { cycleId: Number(cycleId) } : {}), refresh },
      {
        onSuccess: (r) => {
          if (!r.ok) {
            setNotice({
              variant: 'danger',
              title: BLOCK_LABELS[r.status] ?? 'Não foi possível analisar',
              message: r.message,
            });
          } else if ('insufficientData' in r) {
            setNotice({
              variant: 'warning',
              title: 'Ainda não há dados suficientes',
              message: r.reason,
            });
          } else {
            setFresh({ id: r.suggestionId, payload: r.payload });
            toast({
              title: r.reused
                ? 'Análise recente reutilizada'
                : 'Análise gerada',
              intent: 'success',
            });
          }
        },
      },
    );
  };

  return (
    <div className="space-y-5">
      {notice && (
        <AlertCard
          variant={notice.variant}
          title={notice.title}
          message={notice.message}
        />
      )}
      <Card>
        <CardHeader className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-ink">
            Padrões de desempenho
          </h3>
          <AiBadge />
        </CardHeader>
        <CardBody className="space-y-4">
          {overview.canGenerate && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-64">
                <Select
                  variant="underline"
                  icon={RefreshCw}
                  items={[
                    { value: 'LATEST', label: 'Ciclo mais recente' },
                    ...(cycles.data?.items ?? []).map((c) => ({
                      value: String(c.id),
                      label: c.name,
                    })),
                  ]}
                  value={cycleId || 'LATEST'}
                  onValueChange={(v) => setCycleId(v === 'LATEST' ? '' : v)}
                  className="w-full"
                />
              </div>
              <Button
                onClick={() => run(Boolean(current))}
                disabled={analyze.isPending}
              >
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
                {analyze.isPending
                  ? 'A analisar…'
                  : current
                    ? 'Actualizar análise'
                    : 'Gerar análise'}
              </Button>
            </div>
          )}
          {latest.isLoading || analyze.isPending ? (
            <Skeleton
              rows={3}
              itemClassName="h-12 w-full rounded-card bg-surface-sunken"
              wrapperClassName="space-y-2"
            />
          ) : current ? (
            <PatternsResult
              payload={current.payload}
              minGroupSize={overview.minGroupSize}
              onFeedback={(helpful) =>
                feedback.mutate(
                  { id: current.id, helpful },
                  {
                    onSuccess: () =>
                      toast({
                        title: 'Obrigado pelo feedback',
                        intent: 'success',
                      }),
                  },
                )
              }
            />
          ) : (
            <EmptyState
              icon={BarChart3}
              title="Ainda não há análises"
              description={
                overview.canGenerate
                  ? 'Escolha o ciclo e gere a primeira análise.'
                  : 'Ainda não foi gerada nenhuma análise.'
              }
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-base font-semibold text-ink">
            Histórico de análises
          </h3>
        </CardHeader>
        <CardBody>
          {(history.data?.items ?? []).length === 0 ? (
            <p className="text-sm text-ink-muted">Sem análises ainda.</p>
          ) : (
            <ul className="divide-y divide-border">
              {(history.data?.items ?? []).map((h) => (
                <li
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                >
                  <span className="text-ink">
                    {h.scopeLabel}
                    {h.cycle ? ` · ${h.cycle.name}` : ''}
                  </span>
                  <span className="flex items-center gap-3 text-ink-muted">
                    <span>{new Date(h.createdAt).toLocaleString('pt-PT')}</span>
                    <span>{h.people} pessoa(s)</span>
                    {h.alerts > 0 && (
                      <Badge intent="warning">{h.alerts} alerta(s)</Badge>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function PatternsResult({
  payload,
  minGroupSize,
  onFeedback,
}: {
  payload: PerformancePayload;
  minGroupSize: number;
  onFeedback: (helpful: boolean) => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <span className="font-medium text-ink">{payload.scopeLabel}</span>
        {payload.cycle && <span>· {payload.cycle.name}</span>}
        <span>· {new Date(payload.generatedAt).toLocaleString('pt-PT')}</span>
      </div>
      <p className="text-sm text-ink">{payload.summary}</p>

      {payload.suppressed ? (
        <EmptyState
          icon={ShieldCheck}
          title="Resultados ocultos para proteger a privacidade"
          description={`Há menos de ${minGroupSize} pessoas avaliadas neste âmbito.`}
        />
      ) : (
        <>
          {payload.alerts.length > 0 && (
            <div className="space-y-3">
              {payload.alerts.map((a) => (
                <AlertCard
                  key={`${a.key}-${a.code}`}
                  variant={a.severity === 'CRITICAL' ? 'danger' : 'warning'}
                  title={`Equipa «${a.label}» merece atenção`}
                  message={a.message}
                />
              ))}
            </div>
          )}

          <Section title="Evolução por ciclo" empty={!payload.overall}>
            {payload.overall && <TrendRow trend={payload.overall} />}
            <ul className="mt-2 divide-y divide-border">
              {payload.groups.map((g) => (
                <li key={g.key}>
                  <TrendRow trend={g} />
                </li>
              ))}
            </ul>
            {payload.suppressedGroups > 0 && (
              <p className="mt-2 text-xs text-ink-muted">
                {payload.suppressedGroups} grupo(s) ocultos por terem menos de{' '}
                {minGroupSize} pessoas.
              </p>
            )}
          </Section>

          <div className="grid gap-5 md:grid-cols-2">
            <Section
              title="Dimensões mais fortes"
              empty={!payload.dimensions?.strongest.length}
            >
              <DimensionList items={payload.dimensions?.strongest ?? []} />
            </Section>
            <Section
              title="Dimensões a desenvolver"
              empty={!payload.dimensions?.weakest.length}
            >
              <DimensionList items={payload.dimensions?.weakest ?? []} />
            </Section>
          </div>

          <Section
            title="Desempenho e outros factores"
            empty={payload.factors.length === 0}
          >
            <ul className="space-y-2">
              {payload.factors.map((f) => (
                <FactorRow key={f.factor} factor={f} />
              ))}
            </ul>
            <p className="mt-2 text-xs text-ink-muted">
              Correlação não implica causalidade: são padrões do grupo, não
              explicações.
            </p>
          </Section>
        </>
      )}

      <div className="flex items-center gap-2 text-sm text-ink-muted">
        Esta análise foi útil?
        <Button intent="ghost" size="sm" onClick={() => onFeedback(true)}>
          <ThumbsUp className="h-4 w-4" aria-label="Útil" />
        </Button>
        <Button intent="ghost" size="sm" onClick={() => onFeedback(false)}>
          <ThumbsDown className="h-4 w-4" aria-label="Não útil" />
        </Button>
      </div>
    </div>
  );
}

function TrendRow({ trend }: { trend: PerformancePayload['groups'][number] }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
      <span className="text-ink">{trend.label}</span>
      <span className="flex items-center gap-3 text-ink-muted">
        {trend.points.map((p) => (
          <span key={p.cycleId} title={`${p.people} pessoas`}>
            {p.cycleName}: <strong className="text-ink">{p.avg}</strong>
          </span>
        ))}
        {trend.delta !== null && (
          <span className="flex items-center gap-1">
            <DirectionIcon d={trend.direction} />
            {signed(trend.delta)}
          </span>
        )}
      </span>
    </div>
  );
}

function DimensionList({
  items,
}: {
  items: { key: string; label: string; avg: number; people: number }[];
}) {
  return (
    <ul className="space-y-2">
      {items.map((d) => (
        <li key={d.key} className="text-sm">
          <div className="flex justify-between text-ink">
            <span>{d.label}</span>
            <span className="text-ink-muted">{d.avg} / 100</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-sunken">
            <div
              className="h-full bg-primary"
              style={{ width: `${Math.max(2, Math.min(100, d.avg))}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function FactorRow({ factor }: { factor: PerformanceFactor }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 text-sm">
      <span className="text-ink">{factor.label}</span>
      <span className="flex items-center gap-3 text-ink-muted">
        <span>{factor.people} pessoas</span>
        <Badge intent={factor.strength === 'NEGLIGIBLE' ? 'neutral' : 'info'}>
          {STRENGTH_LABELS[factor.strength]}
          {factor.direction === 'NONE'
            ? ''
            : factor.direction === 'POSITIVE'
              ? ' (positiva)'
              : ' (negativa)'}
        </Badge>
      </span>
    </li>
  );
}

// ── Calibração dos avaliadores (RH/Admin/Auditoria) ────────────────────────

function BiasPane({ overview }: { overview: PerformanceOverview }) {
  const toast = useToast();
  const [exporting, setExporting] = useState<'xlsx' | 'pdf' | null>(null);
  const exportReport = async (format: 'xlsx' | 'pdf') => {
    setExporting(format);
    try {
      await downloadFromApi(
        `/ai-hr/performance-insights/bias-reports/export/${format}`,
        {
          fallbackName: `calibracao-avaliadores.${format}`,
          errorMessage: 'Não foi possível exportar a calibração',
        },
      );
    } catch (e) {
      toast({
        title: e instanceof Error ? e.message : 'Não foi possível exportar',
        intent: 'danger',
      });
    } finally {
      setExporting(null);
    }
  };
  const latest = usePerformanceLatest(overview.canView);
  const reports = usePerformanceBiasReports(overview.canSeeBias);
  const bias = latest.data?.suggestion?.payload.bias ?? null;
  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        <h3 className="text-base font-semibold text-ink">
          Calibração dos avaliadores
        </h3>
        <AiBadge />
      </CardHeader>
      <CardBody className="space-y-4">
        <AlertCard
          variant="warning"
          title="Acesso restrito ao RH"
          message="Estes sinais servem para preparar a calibração, nunca para julgar avaliadores. Verifique sempre o contexto antes de agir."
        />
        {!bias ? (
          <EmptyState
            icon={ShieldCheck}
            title="Ainda sem análise de calibração"
            description="Gere a análise no separador Padrões (perfis RH e Admin) para ver os sinais."
          />
        ) : (
          <>
            <p className="text-sm text-ink">
              Média da organização {bias.orgMean} (variação {bias.orgSd}).{' '}
              {bias.analysedReviewers} avaliador(es) analisados
              {bias.suppressedReviewers > 0
                ? `, ${bias.suppressedReviewers} com poucas avaliações para comparar`
                : ''}
              .
            </p>
            {bias.note && (
              <AlertCard
                variant="info"
                title="Comparação limitada"
                message={bias.note}
              />
            )}
            <ul className="space-y-3">
              {bias.findings.map((f) => (
                <li
                  key={f.reviewerId}
                  className="rounded-card border border-border p-3 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {f.reviewerName}
                    </span>
                    <span className="flex items-center gap-3 text-ink-muted">
                      <span>{f.reviews} avaliações</span>
                      <span>média {f.mean}</span>
                      <span>{signed(f.deviation)} face à organização</span>
                      {f.calibrationShift !== null && (
                        <span>
                          calibração {signed(f.calibrationShift)} em média
                        </span>
                      )}
                    </span>
                  </div>
                  {f.signals.length === 0 ? (
                    <p className="mt-1 text-ink-muted">Sem sinais a rever.</p>
                  ) : (
                    <ul className="mt-2 space-y-1">
                      {f.signals.map((s) => (
                        <li key={s.code}>
                          <Badge intent="warning">{s.label}</Badge>
                          <span className="ml-2 text-ink-muted">
                            {s.detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                intent="secondary"
                size="sm"
                disabled={exporting !== null}
                onClick={() => void exportReport('xlsx')}
              >
                <Download className="mr-2 h-4 w-4" aria-hidden />
                {exporting === 'xlsx' ? 'A exportar…' : 'Exportar Excel'}
              </Button>
              <Button
                intent="secondary"
                size="sm"
                disabled={exporting !== null}
                onClick={() => void exportReport('pdf')}
              >
                <Download className="mr-2 h-4 w-4" aria-hidden />
                {exporting === 'pdf' ? 'A exportar…' : 'Exportar PDF'}
              </Button>
            </div>
            <p className="text-xs text-ink-muted">
              Relatórios guardados: {reports.data?.items.length ?? 0}.
            </p>
          </>
        )}
      </CardBody>
    </Card>
  );
}

// ── Resumo de feedback e guia de conversa (por pessoa) ─────────────────────

function PersonPane({
  mode,
  overview,
}: {
  mode: 'summary' | 'guide';
  overview: PerformanceOverview;
}) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [userId, setUserId] = useState('');
  const people = usePerformancePeople(q, overview.canGenerate);
  const summary = usePerformanceFeedbackSummary();
  const guide = usePerformanceConversationGuide();
  const [notice, setNotice] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [summaryOut, setSummaryOut] = useState<{
    id: string;
    payload: PerformanceSummaryPayload;
  } | null>(null);
  const [guideOut, setGuideOut] = useState<{
    id: string;
    payload: PerformanceGuidePayload;
  } | null>(null);
  const feedback = usePerformanceFeedback();
  const needsSearch = overview.orgWide && !q.trim();
  const pending = summary.isPending || guide.isPending;

  const run = () => {
    if (!userId) return;
    setNotice(null);
    const body = { userId: Number(userId) };
    const fail = (message: string) => setNotice(message);
    if (mode === 'summary') {
      summary.mutate(body, {
        onSuccess: (r) => {
          if (!r.ok) return fail(r.message);
          setSummaryOut({ id: r.suggestionId, payload: r.payload });
          setDraft(r.payload.draft);
        },
      });
    } else {
      guide.mutate(body, {
        onSuccess: (r) => {
          if (!r.ok) return fail(r.message);
          setGuideOut({ id: r.suggestionId, payload: r.payload });
        },
      });
    }
  };

  const out = mode === 'summary' ? summaryOut : guideOut;
  const rate = (helpful: boolean) =>
    out &&
    feedback.mutate(
      { id: out.id, helpful },
      {
        onSuccess: () =>
          toast({ title: 'Obrigado pelo feedback', intent: 'success' }),
      },
    );

  return (
    <Card>
      <CardHeader className="flex items-center gap-2">
        <h3 className="text-base font-semibold text-ink">
          {mode === 'summary' ? 'Resumo de feedback' : 'Guia de conversa'}
        </h3>
        <AiBadge />
      </CardHeader>
      <CardBody className="space-y-4">
        <AlertCard
          variant="info"
          title="Rascunho para quem avalia"
          message={
            mode === 'summary'
              ? 'Resume só comentários do processo formal de avaliação, sem identificadores. Reveja e edite antes de usar; não contém notas.'
              : 'Sugere pontos, perguntas e linguagem construtiva a partir dos factos do ciclo. Não atribui nem altera notas.'
          }
        />
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-64">
            <Input
              variant="underline"
              aria-label="Pesquisar pessoa"
              placeholder={
                overview.orgWide
                  ? 'Escreva parte do nome'
                  : 'Filtrar a minha equipa'
              }
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setUserId('');
              }}
            />
          </div>
          <div className="w-64">
            <Select
              variant="underline"
              icon={User}
              placeholder={
                needsSearch ? 'Pesquise primeiro por nome' : 'Escolha a pessoa'
              }
              items={(people.data?.items ?? []).map((p) => ({
                value: String(p.id),
                label: `${p.fullName}${p.department ? ` — ${p.department}` : ''}`,
              }))}
              value={userId || undefined}
              onValueChange={setUserId}
              disabled={needsSearch}
              className="w-full"
            />
          </div>
          <Button onClick={run} disabled={!userId || pending}>
            {pending
              ? 'A preparar…'
              : mode === 'summary'
                ? 'Gerar resumo'
                : 'Gerar guia'}
          </Button>
        </div>

        {notice && (
          <AlertCard
            variant="danger"
            title="Não foi possível gerar"
            message={notice}
          />
        )}
        {pending && (
          <Skeleton
            rows={3}
            itemClassName="h-12 w-full rounded-card bg-surface-sunken"
            wrapperClassName="space-y-2"
          />
        )}

        {!pending && mode === 'summary' && summaryOut && (
          <SummaryResult
            payload={summaryOut.payload}
            draft={draft}
            onDraft={setDraft}
          />
        )}
        {!pending && mode === 'guide' && guideOut && (
          <GuideResult payload={guideOut.payload} />
        )}
        {!pending && !out && (
          <EmptyState
            icon={Users}
            title="Escolha uma pessoa da sua hierarquia"
            description="Só pode usar esta ferramenta para pessoas que avalia ou lidera."
          />
        )}

        {out && (
          <div className="flex items-center gap-2 text-sm text-ink-muted">
            Este rascunho foi útil?
            <Button intent="ghost" size="sm" onClick={() => rate(true)}>
              <ThumbsUp className="h-4 w-4" aria-label="Útil" />
            </Button>
            <Button intent="ghost" size="sm" onClick={() => rate(false)}>
              <ThumbsDown className="h-4 w-4" aria-label="Não útil" />
            </Button>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

function SummaryResult({
  payload,
  draft,
  onDraft,
}: {
  payload: PerformanceSummaryPayload;
  draft: string;
  onDraft: (v: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <span className="font-medium text-ink">{payload.subjectName}</span>
        <span>· {payload.cycle.name}</span>
        <span>· {payload.commentsConsidered} comentário(s) considerados</span>
        {!payload.aiAvailable && (
          <Badge intent="neutral">Só regras (IA indisponível)</Badge>
        )}
      </div>
      {payload.sensitiveCount > 0 && (
        <AlertCard
          variant="warning"
          title="Possível conteúdo sensível nos comentários"
          message={`${payload.sensitiveCount} comentário(s) não foram analisados nem são mostrados. Encaminhe o assunto, com revisão humana, pelo canal adequado.`}
        />
      )}
      <Section title="Rascunho (editável)" empty={false}>
        <Textarea
          aria-label="Rascunho do resumo"
          value={draft}
          onChange={(e) => onDraft(e.target.value)}
          rows={6}
        />
      </Section>
      <div className="grid gap-5 md:grid-cols-2">
        <Section title="Pontos fortes" empty={payload.strengths.length === 0}>
          <BulletList items={payload.strengths} />
        </Section>
        <Section
          title="A desenvolver"
          empty={payload.improvements.length === 0}
        >
          <BulletList items={payload.improvements} />
        </Section>
      </div>
      <Section title="Temas e exemplos" empty={payload.themes.length === 0}>
        <ul className="space-y-2">
          {payload.themes.map((t) => (
            <li
              key={t.label}
              className="rounded-card border border-border p-3 text-sm"
            >
              <div className="font-medium text-ink">{t.label}</div>
              <p className="text-ink-muted">{t.summary}</p>
              {t.examples.map((e) => (
                <p key={e} className="mt-1 text-ink">
                  «{e}»
                </p>
              ))}
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

function GuideResult({ payload }: { payload: PerformanceGuidePayload }) {
  const f = payload.facts;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <span className="font-medium text-ink">{payload.subjectName}</span>
        <span>· {payload.cycle.name}</span>
        {!payload.aiAvailable && (
          <Badge intent="neutral">Só regras (IA indisponível)</Badge>
        )}
      </div>
      {f.goals.length > 0 && (
        <Section title="Objectivos do ciclo" empty={false}>
          <ul className="space-y-1 text-sm">
            {f.goals.map((g) => (
              <li key={g.title} className="flex justify-between gap-2">
                <span className="text-ink">{g.title}</span>
                <span className="text-ink-muted">
                  {GOAL_STATUS[g.status] ?? g.status} · {g.progress}%
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      <p className="text-sm text-ink">{payload.opening}</p>
      <Section
        title="Pontos a discutir"
        empty={payload.discussionPoints.length === 0}
      >
        <BulletList items={payload.discussionPoints} />
      </Section>
      <Section
        title="Perguntas sugeridas"
        empty={payload.questions.length === 0}
      >
        <BulletList items={payload.questions} />
      </Section>
      <Section
        title="Linguagem construtiva"
        empty={payload.language.length === 0}
      >
        <ul className="space-y-2 text-sm">
          {payload.language.map((l) => (
            <li key={l.avoid} className="rounded-card border border-border p-3">
              <p className="text-ink-muted">
                Evitar: <span className="line-through">{l.avoid}</span>
              </p>
              <p className="text-ink">Preferir: {l.prefer}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Depois da conversa" empty={payload.followUp.length === 0}>
        <BulletList items={payload.followUp} />
      </Section>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
      {items.map((i) => (
        <li key={i}>{i}</li>
      ))}
    </ul>
  );
}

function Section({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h4 className="mb-2 text-sm font-semibold text-ink">{title}</h4>
      {empty ? (
        <p className="text-sm text-ink-muted">Nada a mostrar.</p>
      ) : (
        children
      )}
    </section>
  );
}
