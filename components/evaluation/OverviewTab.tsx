// components/evaluation/OverviewTab.tsx
// Separador "Visão Geral" — progresso pessoal, pendentes urgentes e
// resultados/radar próprios. Dados próprios (useApiQuery) + apresentação,
// mesmo padrão auto-contido usado em components/payslips/page.tsx.
// Extraído de app/(platform)/evaluation/page.tsx.
//
// `userId` nunca é passado pelo container (page.tsx renderiza
// `<OverviewTab />` sem prop) — resultsQ fica sempre `enabled: false` e
// `myResults` é sempre null. Comportamento idêntico ao ficheiro original,
// não corrigido aqui (fora do âmbito de um refactor estrutural).

'use client';

import { BarFill } from '@/components/ui/BarFill';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  ChevronRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Layers,
  PlayCircle,
  Star,
  Users,
} from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { useHasRole } from '@/hooks/useCurrentRole';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { MGMT_ROLES } from '@/lib/roles';
import { AlertCard } from '@/components/ui/AlertCard';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import {
  RATE_BANDS,
  SpeedometerStatCard,
} from '@/components/ui/charts/SpeedometerStatCard';
import { NavyStatCard } from '@/components/ui/NavyStatCard';
import { Lift } from './Lift';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { RadarChart } from './RadarChart';
import { SubmitEvaluationModal } from './SubmitEvaluationModal';
import { SCORE_BG, SCORE_COLOR, TYPE_LABEL } from './constants';
import type {
  EvalRequest,
  EvalResults,
  MyProgress,
  OverviewDashboard,
} from './types';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatDateNumeric } from '@/lib/format';

const DIST_CONFIG = [
  { key: 'exceptional', label: 'Excepcional', bg: 'bg-success' },
  { key: 'above', label: 'Acima', bg: 'bg-[#1877F2]' },
  { key: 'expected', label: 'Esperado', bg: 'bg-[#E99A16]' },
  { key: 'below', label: 'Abaixo', bg: 'bg-[#EF4657]' },
] as const;

// docs/modulo_evaluation.md ponto 1 — bloco organizacional, visível só a
// quem gere avaliações (mesmo scoping de CyclesTab/AnalyticsTab). Backend
// já ramifica sozinho (getOverviewDashboard), mas o pedido também é
// mostrado aqui para não montar/pedir o endpoint a quem nunca o vê.
function OrganizationOverview() {
  const { data } = useApiQuery<OverviewDashboard>(
    queryKeys.evaluation.overview(),
    '/evaluations/overview',
    { staleTime: STALE_TIME.DYNAMIC },
  );
  if (!data || data.scope !== 'organization') return null;

  const distTotal = Object.values(data.distribution).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <Lift i={1}>
          <NavyStatCard
            tab="cycles"
            icon={PlayCircle}
            label="Em curso"
            value={data.kpis.inProgress}
            tone="blue"
          />
        </Lift>
        <Lift i={2}>
          <NavyStatCard
            tab="pending"
            icon={Clock}
            label="Pendentes"
            value={data.kpis.pending}
            tone="orange"
          />
        </Lift>
        <Lift i={3}>
          <NavyStatCard
            tab="results"
            icon={CheckCircle2}
            label="Concluídas"
            value={data.kpis.completed}
            tone="green"
          />
        </Lift>
        <Lift i={3}>
          <SpeedometerStatCard
            label="Taxa Conclusão · Organização"
            value={data.kpis.completionRate}
            bands={RATE_BANDS}
            display={`${Math.round(data.kpis.completionRate)}%`}
          />
        </Lift>
        <Lift i={4}>
          <NavyStatCard
            tab="analytics"
            icon={Star}
            label="Média Desempenho"
            value={data.kpis.avgScore.toFixed(1)}
            tone="orange"
          />
        </Lift>
        <Lift i={5}>
          <NavyStatCard
            icon={Users}
            label="Colaboradores Avaliados"
            value={data.kpis.evaluatedCount}
            tone="blue"
          />
        </Lift>
      </div>

      {data.alerts.length > 0 && (
        <AlertCard
          variant="danger"
          title={`${data.alerts[0].count} ${data.alerts[0].count === 1 ? 'avaliação em atraso' : 'avaliações em atraso'}`}
          message="Passaram do prazo e ainda não foram concluídas. Contacte os avaliadores para as fechar."
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Lift i={3} draggable={false} className="h-full">
          <Card className="h-full overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide flex items-center gap-2">
              <ClipboardCheck size={15} strokeWidth={1.75} /> Distribuição das
              classificações
            </div>
            <CardBody>
              <div className="space-y-2">
                {DIST_CONFIG.map((d) => {
                  const count = data.distribution[d.key] ?? 0;
                  const pct =
                    distTotal > 0 ? Math.round((count / distTotal) * 100) : 0;
                  return (
                    <div key={d.key}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-ink-muted">{d.label}</span>
                        <span className="font-semibold text-ink">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-surface-sunken overflow-hidden">
                        <BarFill className={`h-full ${d.bg}`} percent={pct} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="text-xs text-ink-faint mt-3">
                <Layers
                  size={12}
                  strokeWidth={1.75}
                  className="inline align-[-2px]"
                />{' '}
                {data.activeCycles} ciclo(s) activo(s) · {data.toEvaluateCount}{' '}
                colaborador(es) por avaliar
              </p>
            </CardBody>
          </Card>
        </Lift>

        <Lift i={3} draggable={false} className="h-full">
          <Card className="h-full overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide flex items-center gap-2">
              <CalendarClock size={15} strokeWidth={1.75} /> Próximos prazos
            </div>
            <CardBody>
              <div className="space-y-2">
                {data.upcomingDeadlines.slice(0, 5).map((d) => (
                  <div key={d.id} className="flex items-center gap-2 text-sm">
                    <Avatar
                      name={d.evaluated.fullName}
                      url={d.evaluated.avatarUrl}
                      size="lg"
                    />
                    <span className="flex-1 text-ink-muted truncate">
                      {d.evaluated.fullName}
                    </span>
                    <span className="text-xs text-ink-faint">
                      {d.dueDate ? formatDateNumeric(d.dueDate) : '—'}
                    </span>
                  </div>
                ))}
                {data.upcomingDeadlines.length === 0 && (
                  <EmptyState variant="inline" title="Sem prazos próximos" />
                )}
              </div>
            </CardBody>
          </Card>
        </Lift>
      </div>
    </div>
  );
}

export interface OverviewTabProps {
  userId?: number;
}

export function OverviewTab({ userId }: OverviewTabProps) {
  const qc = useQueryClient();
  const [toSubmit, setToSubmit] = useState<EvalRequest | null>(null);
  const isManagement = useHasRole(MGMT_ROLES);
  const progressQ = useApiQuery<MyProgress>(
    queryKeys.evaluation.myProgress(),
    '/evaluations/my-progress',
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const pendingQ = useApiQuery<EvalRequest[]>(
    queryKeys.evaluation.pending(),
    '/evaluations/pending',
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const resultsQ = useApiQuery<EvalResults>(
    queryKeys.evaluation.results(userId ?? 0),
    `/evaluations/results/${userId}`,
    { enabled: !!userId, retry: false, staleTime: STALE_TIME.DYNAMIC },
  );
  const progress = progressQ.data ?? null;
  const pending = pendingQ.data ?? [];
  const myResults =
    resultsQ.data && resultsQ.data.hasResults !== false ? resultsQ.data : null;
  const loading = progressQ.isLoading;

  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="grid grid-cols-2 md:grid-cols-4 gap-4"
        itemClassName="skeleton-shimmer h-[155px] rounded-panel"
      />
    );

  return (
    <div className="space-y-6">
      {isManagement && <OrganizationOverview />}

      {/* My completion progress */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Lift i={0}>
          <NavyStatCard
            tab="results"
            icon={CheckCircle2}
            label="Concluídas"
            value={progress?.completed ?? 0}
            tone="green"
          />
        </Lift>
        <Lift i={1}>
          <NavyStatCard
            tab="pending"
            icon={Clock}
            label="Pendentes"
            value={progress?.pending ?? 0}
            tone="orange"
          />
        </Lift>
        <Lift i={4}>
          <SpeedometerStatCard
            label="Taxa Conclusão · Minha"
            value={progress?.completionRate ?? 0}
            bands={RATE_BANDS}
            display={`${Math.round(progress?.completionRate ?? 0)}%`}
          />
        </Lift>
        <Lift i={2}>
          <NavyStatCard
            tab="analytics"
            icon={Star}
            label="Pontuação Mais Recente"
            value={myResults ? myResults.finalScore.toFixed(1) : '–'}
            sub={myResults?.scoreLabel}
            tone="orange"
          />
        </Lift>
      </div>

      {/* Pending evaluations urgent banner */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <AlertCard
            variant="warning"
            title={`${pending.length} ${pending.length === 1 ? 'avaliação pendente' : 'avaliações pendentes'}`}
            message="Aguardam a sua resposta. Abra cada uma para a preencher."
          />
          <div className="space-y-3">
            {pending.slice(0, 3).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setToSubmit(r)}
                aria-label={`Preencher avaliação de ${r.evaluated.fullName}`}
                className="relative flex w-full cursor-pointer items-center gap-4 overflow-hidden rounded-[18px] border border-brand-line bg-surface px-4 py-[11px] text-left shadow-[0_4px_12px_rgba(21,47,89,0.10)] transition-colors hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6EFD]/50"
              >
                <Avatar
                  name={r.evaluated.fullName}
                  url={r.evaluated.avatarUrl}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {r.evaluated.fullName}
                  </p>
                  <p className="text-xs text-ink-faint">
                    {TYPE_LABEL[r.type]} · {r.cycle?.name}
                  </p>
                </div>
                {r.dueDate && (
                  <span className="text-xs text-ink font-semibold shrink-0">
                    {formatDateNumeric(r.dueDate)}
                  </span>
                )}
                <ChevronRight
                  size={14}
                  strokeWidth={1.75}
                  className="text-ink-faint"
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {toSubmit && (
        <SubmitEvaluationModal
          requestId={toSubmit.id}
          cycleId={toSubmit.cycle?.id}
          evaluatedName={toSubmit.evaluated.fullName}
          evaluatedId={toSubmit.evaluated.id}
          onClose={() => setToSubmit(null)}
          onSuccess={() =>
            qc.invalidateQueries({ queryKey: queryKeys.evaluation.all })
          }
        />
      )}

      {/* My results radar */}
      {myResults && (
        <Lift i={3}>
          <Card className="overflow-hidden">
            <div className="px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide">
              Os Meus Resultados
            </div>
            <CardBody>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Score breakdown */}
                <div>
                  <div
                    className={`rounded-card border p-4 mb-4 ${SCORE_BG(myResults.finalScore)}`}
                  >
                    <p className="text-xs text-ink-faint mb-0.5">
                      Pontuação final
                    </p>
                    <p
                      className={`text-4xl font-black ${SCORE_COLOR(myResults.finalScore)}`}
                    >
                      {myResults.finalScore.toFixed(1)}
                    </p>
                    <p className="text-sm text-ink-muted font-medium">
                      {myResults.scoreLabel}
                    </p>
                  </div>

                  {/* By type */}
                  <div className="space-y-2">
                    {Object.entries(myResults.byType).map(([type, score]) => (
                      <div key={type}>
                        <div className="flex justify-between text-xs mb-0.5">
                          <span className="text-ink-muted">
                            {TYPE_LABEL[type] ?? type}
                          </span>
                          <span className={`font-bold ${SCORE_COLOR(+score)}`}>
                            {(+score).toFixed(1)}
                          </span>
                        </div>
                        <ProgressBar value={(+score / 5) * 100} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Radar + Concordance */}
                <div>
                  {Object.keys(myResults.competencies).length > 0 && (
                    <ErrorBoundary source="evaluation.OverviewTab.RadarChart">
                      <RadarChart
                        data={Object.entries(myResults.competencies).map(
                          ([id, score]) => ({
                            label: `Comp.${id}`,
                            value: +score,
                            max: 5,
                          }),
                        )}
                        size={180}
                      />
                    </ErrorBoundary>
                  )}

                  {myResults.concordance && (
                    <div className="mt-3 p-3 rounded-control bg-surface-sunken border border-border">
                      <p className="text-xs font-semibold text-ink-muted mb-1">
                        Concordância
                      </p>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-ink-muted">
                          Auto:{' '}
                          <b>{myResults.concordance.selfScore.toFixed(1)}</b>
                        </span>
                        <Badge
                          intent={
                            myResults.concordance.label === 'Alinhado'
                              ? 'success'
                              : 'warning'
                          }
                        >
                          {myResults.concordance.label}
                        </Badge>
                        <span className="text-ink-muted">
                          Outros:{' '}
                          <b>{myResults.concordance.othersScore.toFixed(1)}</b>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </CardBody>
          </Card>
        </Lift>
      )}
    </div>
  );
}
