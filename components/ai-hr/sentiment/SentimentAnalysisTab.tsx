// components/ai-hr/sentiment/SentimentAnalysisTab.tsx
// 16.8 AI Sentiment Analysis: sentimento e temas dos comentários livres dos inquéritos, sempre
// agregado e anónimo (grupos pequenos ocultos, sem pontuação por pessoa). O RH gera a análise;
// as chefias vêem só a sua equipa. Os filtros (Dia e Pesquisar) ficam à direita do cartão.

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  useSentimentAnalyze,
  useSentimentFeedback,
  useSentimentHistory,
  useSentimentLatest,
  useSentimentOverview,
  useSentimentSurveys,
} from '@/hooks/useAiHr';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SearchInput } from '@/components/ui/SearchInput';
import { Skeleton } from '@/components/ui/Skeleton';
import { AiBadge } from '../core/AiBadge';
import { BLOCK_LABELS } from '../constants';
import type {
  SentimentLabel,
  SentimentOverview,
  SentimentPayload,
} from '../types';

const SENTIMENT_LABELS: Readonly<Record<SentimentLabel, string>> = {
  POSITIVE: 'Positivo',
  NEUTRAL: 'Neutro',
  NEGATIVE: 'Negativo',
};

const WINDOWS: readonly { value: string; label: string }[] = [
  { value: '30', label: 'Últimos 30 dias' },
  { value: '90', label: 'Últimos 90 dias' },
  { value: '180', label: 'Últimos 180 dias' },
  { value: '365', label: 'Último ano' },
];

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const norm = (t: string) =>
  t
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

export function SentimentAnalysisTab() {
  const overview = useSentimentOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar a análise de sentimento"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="Análise anónima e agregada"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="A análise de sentimento volta quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Análise de sentimento ainda não activa"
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

function Active({ overview }: { overview: SentimentOverview }) {
  const toast = useToast();
  const latest = useSentimentLatest(overview.canView);
  const surveys = useSentimentSurveys(overview.canGovern);
  const analyze = useSentimentAnalyze();
  const feedback = useSentimentFeedback();

  const [surveyId, setSurveyId] = useState('');
  const [days, setDays] = useState('180');
  const [day, setDay] = useState('');
  const [search, setSearch] = useState('');
  const history = useSentimentHistory(day, overview.canView);
  const [notice, setNotice] = useState<{
    variant: 'warning' | 'danger';
    title: string;
    message: string;
  } | null>(null);
  const [fresh, setFresh] = useState<{
    id: string;
    payload: SentimentPayload;
  } | null>(null);

  const saved = latest.data?.suggestion ?? null;
  const current =
    fresh ?? (saved ? { id: saved.id, payload: saved.payload } : null);

  const run = (refresh: boolean) => {
    setNotice(null);
    analyze.mutate(
      {
        ...(surveyId ? { surveyId: Number(surveyId) } : {}),
        days: Number(days),
        refresh,
      },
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
              title: 'Ainda não há comentários suficientes',
              message: r.reason,
            });
          } else {
            setFresh({ id: r.suggestionId, payload: r.payload });
            toast({
              title: r.reused
                ? 'Análise recente reutilizada'
                : 'Análise de sentimento gerada',
              intent: 'success',
            });
          }
        },
      },
    );
  };

  const k = overview.kpis;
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
          icon={MessageSquareText}
          label="Comentários analisados"
          value={k.comments}
          sub={k.topTheme ? `Tema principal: ${k.topTheme}` : 'Última análise'}
        />
        <KpiCard
          icon={ShieldCheck}
          label="Índice de sentimento"
          value={k.index === null ? '—' : signed(k.index)}
          sub={
            k.index === null
              ? `Oculto abaixo de ${overview.minGroupSize} pessoas`
              : 'De -100 a +100'
          }
        />
        <KpiCard
          icon={AlertTriangle}
          label="Equipas em alerta"
          value={k.alerts}
          intent={k.alerts ? 'warning' : 'success'}
          sub="Deterioração face à análise anterior"
        />
      </div>

      {notice && (
        <AlertCard
          variant={notice.variant}
          title={notice.title}
          message={notice.message}
        />
      )}

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-semibold text-ink">
              Clima nos comentários
            </h3>
            <AiBadge />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <label className="flex items-center gap-2 text-sm text-ink-muted">
              Dia
              <Input
                type="date"
                variant="underline"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className="w-40"
                aria-label="Filtrar análises por dia"
              />
            </label>
            <SearchInput
              variant="underline"
              placeholder="Pesquisar"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-52"
              aria-label="Pesquisar temas, equipas e exemplos"
            />
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          {overview.canGovern && (
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-64">
                <NativeSelect
                  aria-label="Inquérito"
                  value={surveyId}
                  onChange={(e) => setSurveyId(e.target.value)}
                >
                  <option value="">Todos os inquéritos</option>
                  {(surveys.data?.items ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div className="w-48">
                <NativeSelect
                  aria-label="Período"
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                >
                  {WINDOWS.map((w) => (
                    <option key={w.value} value={w.value}>
                      {w.label}
                    </option>
                  ))}
                </NativeSelect>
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
            <Result
              id={current.id}
              payload={current.payload}
              search={search}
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
              icon={MessageSquareText}
              title="Ainda não há análises"
              description={
                overview.canGovern
                  ? 'Escolha o inquérito e o período e gere a primeira análise.'
                  : 'O RH ainda não gerou nenhuma análise.'
              }
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-base font-semibold text-ink">
            Histórico de análises
            {day ? ` em ${day.split('-').reverse().join('/')}` : ''}
          </h3>
        </CardHeader>
        <CardBody>
          {(history.data?.items ?? []).length === 0 ? (
            <p className="text-sm text-ink-muted">
              {day ? 'Sem análises neste dia.' : 'Sem análises ainda.'}
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {(history.data?.items ?? [])
                .filter(
                  (h) => !search || norm(h.scopeLabel).includes(norm(search)),
                )
                .map((h) => (
                  <li
                    key={h.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                  >
                    <span className="text-ink">{h.scopeLabel}</span>
                    <span className="flex items-center gap-3 text-ink-muted">
                      <span>
                        {new Date(h.createdAt).toLocaleString('pt-PT')}
                      </span>
                      <span>{h.comments} comentário(s)</span>
                      <span>
                        Índice {h.index === null ? '—' : signed(h.index)}
                      </span>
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

function Result({
  id,
  payload,
  search,
  onFeedback,
}: {
  id: string;
  payload: SentimentPayload;
  search: string;
  onFeedback: (helpful: boolean) => void;
}) {
  const a = payload.aggregate;
  const q = norm(search);
  const match = (...parts: string[]) =>
    !q || parts.some((p) => norm(p).includes(q));
  const themes = a.themes.filter((t) => match(t.label));
  const departments = a.departments.filter((d) => match(d.name));
  const examples = a.examples.filter((e) => match(e.label, e.text));

  return (
    <div className="space-y-5" data-analysis-id={id}>
      <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
        <span className="font-medium text-ink">{payload.scopeLabel}</span>
        <span>· últimos {payload.days} dias</span>
        <span>· {new Date(payload.generatedAt).toLocaleString('pt-PT')}</span>
        {!payload.aiAvailable && (
          <Badge intent="neutral">Só regras (IA indisponível)</Badge>
        )}
      </div>
      <p className="text-sm text-ink">{payload.summary}</p>

      {payload.sensitive && (
        <AlertCard
          variant="warning"
          title="Possível conteúdo sensível nos comentários"
          message={`${payload.sensitive.count} comentário(s) podem referir assédio, ameaças ou risco para a saúde. O texto não é mostrado nem analisado: encaminhe o assunto, com revisão humana, pelo ${payload.sensitive.channel}.`}
        />
      )}

      {a.suppressed ? (
        <EmptyState
          icon={ShieldCheck}
          title="Resultados ocultos para proteger o anonimato"
          description="Há poucas respostas para mostrar números sem identificar pessoas."
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {(
              [
                ['POSITIVE', a.distribution.positive],
                ['NEUTRAL', a.distribution.neutral],
                ['NEGATIVE', a.distribution.negative],
              ] as const
            ).map(([label, n]) => (
              <div
                key={label}
                className="rounded-card border border-border p-3 text-center"
              >
                <div className="text-2xl font-semibold text-ink">{n}</div>
                <div className="text-xs text-ink-muted">
                  {SENTIMENT_LABELS[label]}
                </div>
              </div>
            ))}
          </div>

          {payload.alerts.length > 0 && (
            <div className="space-y-3">
              {payload.alerts.map((al) => (
                <AlertCard
                  key={`${al.kind}-${al.key}`}
                  variant={al.severity === 'CRITICAL' ? 'danger' : 'warning'}
                  title={`${al.kind === 'DEPARTMENT' ? 'Equipa' : 'Tema'} «${al.label}» a piorar`}
                  message={`O índice passou de ${signed(al.previousIndex)} para ${signed(al.currentIndex)} (${signed(al.delta)}). Sugestões: ${al.actions.join(' ')}`}
                />
              ))}
            </div>
          )}

          {payload.comparison && (
            <div className="flex items-center gap-2 text-sm">
              {payload.comparison.delta >= 0 ? (
                <TrendingUp className="h-4 w-4 text-success" aria-hidden />
              ) : (
                <TrendingDown className="h-4 w-4 text-danger" aria-hidden />
              )}
              <span className="text-ink">
                Face à análise de{' '}
                {new Date(payload.comparison.previousAt).toLocaleDateString(
                  'pt-PT',
                )}
                : índice {signed(payload.comparison.previousIndex)} →{' '}
                {signed(payload.comparison.currentIndex)} (
                {signed(payload.comparison.delta)}).
              </span>
            </div>
          )}
          {payload.completedActions.length > 0 && (
            <div className="text-sm text-ink-muted">
              Acções concluídas desde a análise anterior:{' '}
              {payload.completedActions.map((c) => c.title).join('; ')}.
            </div>
          )}

          <Section title="Temas principais" empty={themes.length === 0}>
            <ul className="space-y-2">
              {themes.map((t) => (
                <li key={t.theme} className="text-sm">
                  <div className="flex justify-between text-ink">
                    <span>{t.label}</span>
                    <span className="text-ink-muted">
                      {t.count} · índice {signed(t.index)}
                    </span>
                  </div>
                  <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-surface-sunken">
                    <div
                      className="bg-success"
                      style={{ width: `${(t.positive / t.count) * 100}%` }}
                    />
                    <div
                      className="bg-border"
                      style={{ width: `${(t.neutral / t.count) * 100}%` }}
                    />
                    <div
                      className="bg-danger"
                      style={{ width: `${(t.negative / t.count) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Por equipa" empty={departments.length === 0}>
            <ul className="divide-y divide-border">
              {departments.map((d) => (
                <li
                  key={d.departmentId ?? 'none'}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                >
                  <span className="text-ink">{d.name}</span>
                  <span className="flex items-center gap-3 text-ink-muted">
                    <span>{d.respondents} pessoas</span>
                    <span>{d.topThemes.map((t) => t.label).join(', ')}</span>
                    <Badge intent={d.index < 0 ? 'danger' : 'success'}>
                      {signed(d.index)}
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
            {a.suppressedGroups > 0 && (
              <p className="mt-2 text-xs text-ink-muted">
                {a.suppressedGroups} grupo(s) ocultos por terem poucas
                respostas.
              </p>
            )}
          </Section>

          <Section title="Exemplos anonimizados" empty={examples.length === 0}>
            <ul className="space-y-2">
              {examples.map((e, i) => (
                <li
                  key={`${e.theme}-${i}`}
                  className="rounded-card border border-border p-3 text-sm"
                >
                  <div className="mb-1 flex items-center gap-2 text-xs text-ink-muted">
                    <Badge
                      intent={e.sentiment === 'NEGATIVE' ? 'danger' : 'success'}
                    >
                      {SENTIMENT_LABELS[e.sentiment]}
                    </Badge>
                    {e.label}
                  </div>
                  «{e.text}»
                </li>
              ))}
            </ul>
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
