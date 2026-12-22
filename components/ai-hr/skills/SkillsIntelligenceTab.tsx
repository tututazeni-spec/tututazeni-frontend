// components/ai-hr/skills/SkillsIntelligenceTab.tsx
// 16.5 AI Skills Intelligence: competências sugeridas a partir do perfil, formações, função,
// certificados e texto do próprio, mapeadas para o catálogo existente. Só entram no perfil depois
// de confirmadas (pelo colaborador ou pela chefia directa) e nunca alteram avaliações oficiais.
// Chefias vêem o mapa agregado e pesquisam pessoas que optaram por visibilidade; o RH decide que
// novas competências entram no catálogo.

'use client';

import { useState } from 'react';
import {
  Check,
  Layers,
  Network,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  useSkillsCatalogDecision,
  useSkillsCatalogGenerate,
  useSkillsCatalogLatest,
  useSkillsDecision,
  useSkillsExtract,
  useSkillsFeedback,
  useSkillsLatest,
  useSkillsMap,
  useSkillsOverview,
  useSkillsSearch,
  useSkillsSupported,
  useSkillsTeam,
} from '@/hooks/useAiHr';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';
import { AiBadge } from '../core/AiBadge';
import {
  BLOCK_LABELS,
  LEARNING_SCOPE_LABELS,
  SKILL_LEVEL_LABELS,
  SKILL_NOTE_LABELS,
  SKILL_SOURCE_LABELS,
  SKILL_TYPE_LABELS,
} from '../constants';
import type {
  SkillInferenceItem,
  SkillInferencePayload,
  SkillsCatalogItem,
  SkillsKpis,
  SkillsOverview,
  SkillType,
} from '../types';

const TEXT_MAX = 6000;
const SKILL_TYPES = Object.keys(SKILL_TYPE_LABELS) as SkillType[];

const levelLabel = (n: number) =>
  `${n} · ${SKILL_LEVEL_LABELS[n] ?? ''}`.trim();
const percent = (c: number) => `${Math.round(c * 100)}%`;

export function SkillsIntelligenceTab() {
  const overview = useSkillsOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar as competências"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="Sugestão não é avaliação"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="As competências sugeridas voltam quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Competências por IA ainda não activas"
              message="Peça ao administrador ou ao RH para activar esta funcionalidade."
            />
          ) : (
            <Active overview={o} />
          )}
          {o.enabled && !o.killSwitch && o.canSeeMap && <LeaderSection o={o} />}
        </div>
      )}
    </QueryBoundary>
  );
}

// ─── KPIs ────────────────────────────────────────────────────────────────

function Kpis({ k }: { k: SkillsKpis }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <KpiCard
        icon={Sparkles}
        label="As minhas análises"
        value={k.ownAnalyses}
        sub="Pedidas por si"
      />
      {k.suppressed !== undefined &&
        (k.suppressed ? (
          <KpiCard
            icon={ShieldCheck}
            label="Dados agregados"
            value="—"
            sub={`Ocultos abaixo de ${k.minGroupSize ?? 5} pessoas`}
          />
        ) : (
          <>
            <KpiCard
              icon={Users}
              label="Competências sugeridas"
              value={k.skillsExtracted ?? 0}
              sub={`${k.employeesAnalysed ?? 0} colaboradores`}
            />
            <KpiCard
              icon={Check}
              label="Taxa de confirmação"
              value={
                k.confirmationPercent == null
                  ? '—'
                  : `${k.confirmationPercent}%`
              }
              sub="Confirmadas entre as decididas"
            />
          </>
        ))}
      {k.catalogCoveragePercent !== undefined && (
        <KpiCard
          icon={Layers}
          label="Cobertura do catálogo"
          value={
            k.catalogCoveragePercent == null
              ? '—'
              : `${k.catalogCoveragePercent}%`
          }
          sub={`${k.emergingSkills ?? 0} competências emergentes`}
        />
      )}
    </div>
  );
}

// ─── Área do colaborador ─────────────────────────────────────────────────

function Active({ overview }: { overview: SkillsOverview }) {
  const toast = useToast();
  const extract = useSkillsExtract();
  const latest = useSkillsLatest(true);
  const [text, setText] = useState('');
  const [fresh, setFresh] = useState<{
    id: string;
    payload: SkillInferencePayload;
  } | null>(null);
  const [notice, setNotice] = useState<{
    variant: 'warning' | 'danger';
    title: string;
    message: string;
  } | null>(null);

  const run = (refresh: boolean) => {
    setNotice(null);
    const body = text.trim() ? { text: text.trim(), refresh } : { refresh };
    extract.mutate(body, {
      onSuccess: (r) => {
        if (!r.ok) {
          setNotice({
            variant: 'danger',
            title: BLOCK_LABELS[r.status] ?? 'Não foi possível analisar',
            message: r.message,
          });
        } else if (r.insufficientData) {
          setNotice({
            variant: 'warning',
            title: 'Ainda não há dados suficientes',
            message: r.reason,
          });
        } else {
          setFresh({ id: r.suggestionId, payload: r.payload });
          setText('');
          toast({
            title: r.reused
              ? 'Análise recente reutilizada'
              : 'Competências sugeridas',
            intent: 'success',
          });
        }
      },
    });
  };

  const saved = latest.data?.suggestion ?? null;
  // A versão guardada (com as decisões) prevalece sobre a acabada de gerar.
  const current =
    saved && (!fresh || saved.id === fresh.id)
      ? { id: saved.id, payload: saved.payload }
      : fresh;

  return (
    <div className="space-y-5">
      <Kpis k={overview.kpis} />

      <Card>
        <CardBody className="space-y-3">
          <header className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand" aria-hidden />
            <h2 className="font-display text-base font-semibold text-ink">
              As minhas competências
            </h2>
          </header>
          <p className="text-xs text-ink-muted">
            Analisamos o seu perfil, formações concluídas, certificados e a
            descrição da sua função. Se quiser, cole também um CV ou a descrição
            de projectos: o texto serve só para esta análise e não fica
            guardado.
          </p>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, TEXT_MAX))}
            rows={4}
            className="w-full"
            placeholder="Opcional: cole aqui um CV ou a descrição de projectos em que trabalhou."
            aria-label="Texto opcional para análise"
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={() => run(false)} disabled={extract.isPending}>
              <Sparkles className="h-4 w-4" aria-hidden />
              {extract.isPending
                ? 'A analisar…'
                : current && !text.trim()
                  ? 'Ver análise recente'
                  : 'Analisar os meus dados'}
            </Button>
            {current && (
              <Button
                intent="secondary"
                onClick={() => run(true)}
                disabled={extract.isPending}
              >
                <RefreshCw className="h-4 w-4" aria-hidden />
                Actualizar
              </Button>
            )}
            <span className="text-xs text-ink-muted">
              {text.length}/{TEXT_MAX}
            </span>
          </div>
        </CardBody>
      </Card>

      {notice && (
        <AlertCard
          variant={notice.variant}
          title={notice.title}
          message={notice.message}
        />
      )}

      {latest.isLoading && !current ? (
        <Skeleton
          rows={2}
          itemClassName="h-24 rounded-card bg-surface-sunken"
          wrapperClassName="space-y-3"
        />
      ) : current ? (
        <Inferences suggestionId={current.id} payload={current.payload} />
      ) : (
        !notice && (
          <EmptyState
            icon={Network}
            title="Ainda não tem competências sugeridas"
            description="Carregue em «Analisar os meus dados» para ver competências do catálogo que os seus dados indicam."
          />
        )
      )}

      <VisibilityNote visible={overview.searchVisibility} />
    </div>
  );
}

function VisibilityNote({ visible }: { visible: boolean }) {
  return (
    <p className="flex items-start gap-1.5 text-xs text-ink-muted">
      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      {visible
        ? 'As suas competências aparecem nas pesquisas internas para mobilidade e projectos. Pode alterar isto na aba Carreira.'
        : 'As suas competências não aparecem nas pesquisas internas por competência. Pode optar por aparecer na aba Carreira.'}
    </p>
  );
}

// ─── Competências sugeridas ──────────────────────────────────────────────

interface InferencesProps {
  suggestionId: string;
  payload: SkillInferencePayload;
  /** Confirmação pela chefia directa, em nome deste colaborador. */
  employeeId?: number;
}

function Inferences({ suggestionId, payload, employeeId }: InferencesProps) {
  const feedback = useSkillsFeedback();
  const toast = useToast();
  const [rated, setRated] = useState<boolean | null>(null);
  const pending = payload.items.filter((i) => i.decision === 'PENDING');
  const decided = payload.items.filter((i) => i.decision !== 'PENDING');

  return (
    <section className="space-y-4" aria-label="Competências sugeridas">
      <div className="flex flex-wrap items-center gap-2">
        <AiBadge />
        <span className="text-sm text-ink-muted">
          Fontes:{' '}
          {payload.sources.map((s) => SKILL_SOURCE_LABELS[s]).join(', ')}
        </span>
        {!payload.aiAvailable && (
          <Badge intent="warning" dot={false}>
            Sem redacção por IA — justificações de base
          </Badge>
        )}
      </div>
      {payload.summary && <p className="text-sm text-ink">{payload.summary}</p>}

      {pending.length === 0 ? (
        <EmptyState
          icon={Check}
          title="Sem competências por decidir"
          description="Todas as competências desta análise já foram confirmadas ou dispensadas."
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {pending.map((i) => (
            <InferenceCard
              key={i.skillId}
              item={i}
              suggestionId={suggestionId}
              employeeId={employeeId}
            />
          ))}
        </div>
      )}

      {decided.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Já decididas
          </h3>
          <ul className="space-y-1.5">
            {decided.map((i) => (
              <li
                key={i.skillId}
                className="flex flex-wrap items-center gap-2 text-sm"
              >
                <span className="text-ink">{i.name}</span>
                {i.decision === 'CONFIRMED' ? (
                  <Badge intent="success" dot={false}>
                    Confirmada · nível {i.confirmedLevel ?? i.level}
                    {i.decidedBy === 'MANAGER' ? ' (pela chefia)' : ''}
                  </Badge>
                ) : (
                  <Badge intent="neutral" dot={false}>
                    Dispensada
                  </Badge>
                )}
                {i.note && (
                  <span className="text-xs text-ink-muted">
                    {SKILL_NOTE_LABELS[i.note]}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {payload.uncatalogued.length > 0 && (
        <AlertCard
          variant="info"
          title="Competências que o catálogo ainda não tem"
          message={`Encontrámos referências a: ${payload.uncatalogued.join(', ')}. O RH só recebe estes nomes de forma agregada, sem o identificar.`}
        />
      )}

      {employeeId === undefined && (
        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          <span>Estas sugestões foram úteis?</span>
          {[true, false].map((helpful) => (
            <Button
              key={String(helpful)}
              size="sm"
              intent={rated === helpful ? 'primary' : 'secondary'}
              disabled={feedback.isPending || rated !== null}
              onClick={() =>
                feedback.mutate(
                  { id: suggestionId, helpful },
                  {
                    onSuccess: () => {
                      setRated(helpful);
                      toast({
                        title: 'Obrigado pelo feedback',
                        intent: 'success',
                      });
                    },
                  },
                )
              }
            >
              {helpful ? (
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <ThumbsDown className="h-3.5 w-3.5" aria-hidden />
              )}
              {helpful ? 'Sim' : 'Não'}
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}

function InferenceCard({
  item,
  suggestionId,
  employeeId,
}: {
  item: SkillInferenceItem;
  suggestionId: string;
  employeeId?: number;
}) {
  const decide = useSkillsDecision();
  const toast = useToast();
  const [level, setLevel] = useState(item.level);
  const levels = Array.from({ length: item.maxLevel }, (_, n) => n + 1);

  const send = (action: 'CONFIRM' | 'DISMISS') =>
    decide.mutate(
      {
        id: suggestionId,
        skillId: item.skillId,
        action,
        level: action === 'CONFIRM' ? level : undefined,
        employeeId,
      },
      {
        onSuccess: (r) =>
          toast({
            title:
              r.item.decision === 'CONFIRMED'
                ? 'Competência adicionada ao perfil'
                : r.item.note
                  ? SKILL_NOTE_LABELS[r.item.note]
                  : 'Competência dispensada',
            intent: 'success',
          }),
      },
    );

  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-base font-semibold text-ink">
              {item.name}
            </h3>
            {item.category && (
              <p className="text-xs text-ink-muted">{item.category}</p>
            )}
          </div>
          <Badge
            intent={item.confidence >= 0.65 ? 'success' : 'neutral'}
            dot={false}
          >
            Confiança {percent(item.confidence)}
          </Badge>
        </div>
        <p className="text-sm text-ink">{item.why}</p>
        <ul className="flex flex-wrap gap-1.5" aria-label="Evidências">
          {item.evidence.map((e) => (
            <li key={`${e.source}:${e.label}`}>
              <Badge intent="info" dot={false}>
                {e.label}
              </Badge>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center gap-2">
          <label
            className="text-xs text-ink-muted"
            htmlFor={`lvl-${suggestionId}-${item.skillId}`}
          >
            Nível
          </label>
          <NativeSelect
            id={`lvl-${suggestionId}-${item.skillId}`}
            density="sm"
            value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
          >
            {levels.map((n) => (
              <option key={n} value={n}>
                {levelLabel(n)}
              </option>
            ))}
          </NativeSelect>
          <Button
            size="sm"
            disabled={decide.isPending}
            onClick={() => send('CONFIRM')}
          >
            <Check className="h-3.5 w-3.5" aria-hidden />
            {level === item.level ? 'Confirmar' : 'Confirmar com este nível'}
          </Button>
          <Button
            size="sm"
            intent="secondary"
            disabled={decide.isPending}
            onClick={() => send('DISMISS')}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Dispensar
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

// ─── Chefia / RH ─────────────────────────────────────────────────────────

function LeaderSection({ o }: { o: SkillsOverview }) {
  return (
    <div className="space-y-5">
      <MapCard />
      <SearchCard />
      <TeamCard />
      {o.canGovern && <CatalogCard />}
    </div>
  );
}

function MapCard() {
  const map = useSkillsMap(true);
  return (
    <Card>
      <CardBody className="space-y-4">
        <header className="flex items-center gap-2">
          <Network className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            Mapa de competências
          </h2>
        </header>
        <p className="text-xs text-ink-muted">
          Dados agregados: onde existem competências, onde faltam e quais estão
          a emergir. Nunca mostram pessoas e ficam ocultos em grupos pequenos.
        </p>
        <QueryBoundary
          query={map}
          errorTitle="Não foi possível carregar o mapa"
        >
          {(d) =>
            d.suppressed ? (
              <p className="text-sm text-ink-muted">
                Grupo com menos de {d.minGroupSize} pessoas: os dados ficam
                ocultos para proteger a privacidade.
              </p>
            ) : (
              <div className="space-y-5">
                <p className="text-sm text-ink-muted">
                  {LEARNING_SCOPE_LABELS[d.scope] ?? d.scope} · {d.population}{' '}
                  pessoas
                  {d.hiddenSkills > 0 &&
                    ` · ${d.hiddenSkills} competências com poucas pessoas não são mostradas`}
                  .
                </p>
                <div className="grid gap-5 lg:grid-cols-3">
                  <MapList
                    title="Onde existem"
                    empty="Sem competências partilhadas por muitas pessoas."
                    rows={d.coverage.slice(0, 10).map((r) => ({
                      key: r.skillId,
                      label: r.name,
                      value: `${r.holders} pessoas · nível médio ${r.avgLevel}`,
                    }))}
                  />
                  <MapList
                    title="Onde faltam"
                    empty="Sem lacunas partilhadas por muitas pessoas."
                    rows={d.gaps.slice(0, 10).map((r) => ({
                      key: r.skillId,
                      label: r.name,
                      value: `${r.missing} de ${r.required} abaixo do exigido`,
                    }))}
                  />
                  <MapList
                    title="Emergentes"
                    showTrend
                    empty="Nenhuma competência a emergir neste momento."
                    rows={d.emerging.map((r) => ({
                      key: r.skillId,
                      label: r.name,
                      value: `+${r.recent} nos últimos 90 dias`,
                    }))}
                  />
                </div>
              </div>
            )
          }
        </QueryBoundary>
      </CardBody>
    </Card>
  );
}

function MapList({
  title,
  rows,
  empty,
  showTrend,
}: {
  title: string;
  rows: { key: number; label: string; value: string }[];
  empty: string;
  showTrend?: boolean;
}) {
  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {showTrend && <TrendingUp className="h-3.5 w-3.5" aria-hidden />}
        {title}
      </h3>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">{empty}</p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.key} className="text-sm">
              <span className="text-ink">{r.label}</span>
              <span className="block text-xs tabular-nums text-ink-muted">
                {r.value}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SearchCard() {
  const [draft, setDraft] = useState('');
  const [minLevel, setMinLevel] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState('');
  const search = useSkillsSearch(submitted, minLevel, submitted.length >= 2);
  return (
    <Card>
      <CardBody className="space-y-4">
        <header className="flex items-center gap-2">
          <Search className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            Pessoas por competência
          </h2>
        </header>
        <p className="text-xs text-ink-muted">
          Só aparecem colaboradores que optaram por visibilidade. Cada pesquisa
          fica registada em auditoria.
        </p>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(draft.trim());
          }}
        >
          <Input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Competência (ex.: Excel, gestão de projectos)"
            aria-label="Competência a pesquisar"
            className="min-w-[16rem]"
          />
          <NativeSelect
            density="sm"
            aria-label="Nível mínimo"
            value={minLevel ?? ''}
            onChange={(e) =>
              setMinLevel(e.target.value ? Number(e.target.value) : null)
            }
          >
            <option value="">Qualquer nível</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                Nível {n}+
              </option>
            ))}
          </NativeSelect>
          <Button type="submit" size="sm" disabled={draft.trim().length < 2}>
            <Search className="h-3.5 w-3.5" aria-hidden />
            Pesquisar
          </Button>
        </form>
        {submitted.length >= 2 && (
          <QueryBoundary query={search} errorTitle="Não foi possível pesquisar">
            {(d) =>
              d.skills.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Nenhuma competência do catálogo corresponde a «{submitted}».
                </p>
              ) : d.people.length === 0 ? (
                <p className="text-sm text-ink-muted">
                  Ninguém com visibilidade activa tem {d.skills.join(', ')}
                  {minLevel ? ` ao nível ${minLevel} ou superior` : ''}.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {d.people.map((p) => (
                    <li key={p.userId} className="space-y-1 py-2.5">
                      <p className="text-sm font-medium text-ink">
                        {p.fullName}
                        <span className="ml-2 text-xs font-normal text-ink-muted">
                          {[p.position, p.department]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </p>
                      <ul className="flex flex-wrap gap-1.5">
                        {p.skills.map((s) => (
                          <li key={s.name}>
                            <Badge
                              intent={s.validated ? 'success' : 'neutral'}
                              dot={false}
                            >
                              {s.name} · nível {s.level}
                              {s.validated ? ' · validada' : ''}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryBoundary>
        )}
      </CardBody>
    </Card>
  );
}

function TeamCard() {
  const team = useSkillsTeam(true);
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  if (team.isSuccess && team.data.items.length === 0) return null;
  return (
    <Card>
      <CardBody className="space-y-4">
        <header className="flex items-center gap-2">
          <Users className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            A minha equipa — competências por confirmar
          </h2>
        </header>
        <p className="text-xs text-ink-muted">
          Pode confirmar ou dispensar as competências sugeridas aos seus
          colaboradores directos; o que confirmar fica validado pela chefia.
          Cada consulta fica registada em auditoria.
        </p>
        <QueryBoundary
          query={team}
          errorTitle="Não foi possível carregar a equipa"
        >
          {(d) => (
            <div className="flex flex-wrap gap-2">
              {d.items.map((m) => (
                <Button
                  key={m.userId}
                  size="sm"
                  intent={employeeId === m.userId ? 'primary' : 'secondary'}
                  onClick={() =>
                    setEmployeeId(employeeId === m.userId ? null : m.userId)
                  }
                >
                  {m.fullName}
                  {m.pendingItems > 0 && ` (${m.pendingItems})`}
                </Button>
              ))}
            </div>
          )}
        </QueryBoundary>
        {employeeId !== null && <SupportedView employeeId={employeeId} />}
      </CardBody>
    </Card>
  );
}

function SupportedView({ employeeId }: { employeeId: number }) {
  const supported = useSkillsSupported(employeeId);
  return (
    <QueryBoundary
      query={supported}
      errorTitle="Não há competências disponíveis para este colaborador"
    >
      {(d) =>
        d.suggestion ? (
          <Inferences
            suggestionId={d.suggestion.id}
            payload={d.suggestion.payload}
            employeeId={employeeId}
          />
        ) : (
          <p className="text-sm text-ink-muted">
            Este colaborador ainda não pediu uma análise de competências.
          </p>
        )
      }
    </QueryBoundary>
  );
}

// ─── Catálogo (RH/Admin) ─────────────────────────────────────────────────

function CatalogCard() {
  const toast = useToast();
  const latest = useSkillsCatalogLatest(true);
  const generate = useSkillsCatalogGenerate();
  const [notice, setNotice] = useState<string | null>(null);

  const run = (refresh: boolean) => {
    setNotice(null);
    generate.mutate(
      { refresh },
      {
        onSuccess: (r) => {
          if (!r.ok) setNotice(r.message);
          else if (r.empty) {
            setNotice(
              'Não há competências novas a propor: vagas e textos só referem o que o catálogo já tem.',
            );
          } else {
            toast({ title: 'Propostas actualizadas', intent: 'success' });
          }
        },
      },
    );
  };

  const saved = latest.data?.suggestion ?? null;
  return (
    <Card>
      <CardBody className="space-y-4">
        <header className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            Novas competências para o catálogo
          </h2>
        </header>
        <p className="text-xs text-ink-muted">
          Nomes que aparecem em vagas e, de forma agregada, em textos de
          colaboradores, e que o catálogo ainda não tem. Nada entra no catálogo
          sem a sua decisão.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            onClick={() => run(false)}
            disabled={generate.isPending}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            {generate.isPending ? 'A preparar…' : 'Procurar propostas'}
          </Button>
          {saved && (
            <Button
              size="sm"
              intent="secondary"
              onClick={() => run(true)}
              disabled={generate.isPending}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden />
              Actualizar
            </Button>
          )}
        </div>
        {notice && (
          <AlertCard variant="info" title="Sem propostas" message={notice} />
        )}
        {saved && saved.payload.items.length > 0 && (
          <ul className="space-y-3">
            {saved.payload.items.map((i) => (
              <CatalogRow key={i.key} suggestionId={saved.id} item={i} />
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}

function CatalogRow({
  suggestionId,
  item,
}: {
  suggestionId: string;
  item: SkillsCatalogItem;
}) {
  const decide = useSkillsCatalogDecision();
  const toast = useToast();
  const [name, setName] = useState(item.name);
  const [type, setType] = useState<SkillType>(item.type);
  const done = item.decision !== 'PENDING';

  const send = (action: 'CREATE' | 'DISMISS') =>
    decide.mutate(
      {
        id: suggestionId,
        key: item.key,
        action,
        name: action === 'CREATE' ? name.trim() : undefined,
        type: action === 'CREATE' ? type : undefined,
      },
      {
        onSuccess: () =>
          toast({
            title:
              action === 'CREATE'
                ? 'Competência criada no catálogo'
                : 'Proposta dispensada',
            intent: 'success',
          }),
      },
    );

  return (
    <li className="space-y-2 rounded-card border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-ink">{item.name}</span>
        <Badge intent="neutral" dot={false}>
          {item.vacancies} vagas · {item.employees} colaboradores
        </Badge>
        {done && (
          <Badge
            intent={item.decision === 'CREATED' ? 'success' : 'neutral'}
            dot={false}
          >
            {item.decision === 'CREATED' ? 'Criada' : 'Dispensada'}
          </Badge>
        )}
      </div>
      {item.description && (
        <p className="text-xs text-ink-muted">{item.description}</p>
      )}
      {!done && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-label={`Nome para ${item.name}`}
            maxLength={60}
            className="min-w-[14rem]"
          />
          <NativeSelect
            density="sm"
            aria-label="Tipo"
            value={type}
            onChange={(e) => setType(e.target.value as SkillType)}
          >
            {SKILL_TYPES.map((t) => (
              <option key={t} value={t}>
                {SKILL_TYPE_LABELS[t]}
              </option>
            ))}
          </NativeSelect>
          <Button
            size="sm"
            disabled={decide.isPending || name.trim().length < 3}
            onClick={() => send('CREATE')}
          >
            <Check className="h-3.5 w-3.5" aria-hidden />
            Criar no catálogo
          </Button>
          <Button
            size="sm"
            intent="secondary"
            disabled={decide.isPending}
            onClick={() => send('DISMISS')}
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Dispensar
          </Button>
        </div>
      )}
    </li>
  );
}
