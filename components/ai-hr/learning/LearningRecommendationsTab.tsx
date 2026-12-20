// components/ai-hr/learning/LearningRecommendationsTab.tsx
// 16.3 AI Learning Recommendations: plano de aprendizagem sugerido (cursos, eventos e leituras),
// com prioridade (obrigatória > cargo > desenvolvimento), justificação, calendário realista,
// «ocultar» e feedback. Chefia e RH vêem o plano de um colaborador só em leitura e as necessidades
// agregadas da equipa (sem identidades). Recomendação não é obrigação e a IA nunca inscreve.
// As formações obrigatórias vêm das regras do módulo de formação, não da IA.

'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CalendarDays,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Lightbulb,
  RefreshCw,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Users,
} from 'lucide-react';
import {
  useGenerateLearning,
  useLearningFeedback,
  useLearningHide,
  useLearningLatest,
  useLearningOverview,
  useLearningSupported,
  useLearningTeam,
  useLearningTeamNeeds,
} from '@/hooks/useAiHr';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Skeleton } from '@/components/ui/Skeleton';
import { AiBadge } from '../core/AiBadge';
import {
  BLOCK_LABELS,
  LEARNING_KIND_LABELS,
  LEARNING_PRIORITY_LABELS,
  LEARNING_SCOPE_LABELS,
} from '../constants';
import type {
  LearningItem,
  LearningKpis,
  LearningPayload,
  LearningPriority,
} from '../types';

const LEADER_ROLES: readonly string[] = [
  'ADMIN',
  'RH',
  'DIRECTOR',
  'GESTOR',
  'LIDER',
];

const PRIORITY_INTENT: Readonly<
  Record<LearningPriority, 'danger' | 'warning' | 'info'>
> = {
  MANDATORY: 'danger',
  ROLE: 'warning',
  DEVELOPMENT: 'info',
};

const PRIORITY_ORDER: readonly LearningPriority[] = [
  'MANDATORY',
  'ROLE',
  'DEVELOPMENT',
];

const date = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-PT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

const hoursLabel = (h: number) => (h === 1 ? '1 hora' : `${h} horas`);

function itemHref(item: LearningItem): string {
  if (item.kind === 'COURSE') return `/courses/${item.refId}/learn`;
  if (item.kind === 'EVENT') return '/events';
  return `/library/${item.refId}`;
}

function itemLinkLabel(item: LearningItem): string {
  if (item.kind === 'COURSE') {
    return item.enrolled ? 'Continuar curso' : 'Ver curso e inscrever-me';
  }
  return item.kind === 'EVENT' ? 'Ver eventos' : 'Abrir leitura';
}

export function LearningRecommendationsTab() {
  const overview = useLearningOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar as recomendações de formação"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="Recomendação não é obrigação"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="As recomendações de formação voltam quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Recomendações de formação ainda não activas"
              message="Peça ao administrador ou ao RH para activar esta funcionalidade."
            />
          ) : (
            <Active kpis={o.kpis} />
          )}
          <LeaderSection />
        </div>
      )}
    </QueryBoundary>
  );
}

// ─── Área do colaborador ─────────────────────────────────────────────────

function Kpis({ k }: { k: LearningKpis }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <KpiCard
        icon={GraduationCap}
        label="As minhas recomendações"
        value={k.ownRecommendations}
        sub="Geradas por si"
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
              label="Recomendações geradas"
              value={k.employeesWithPlan ?? 0}
              sub={`${k.recommendedCourses ?? 0} cursos sugeridos`}
            />
            <KpiCard
              icon={BookOpen}
              label="Taxa de adesão"
              value={k.adoptionPercent == null ? '—' : `${k.adoptionPercent}%`}
              sub={`${k.gapsClosed ?? 0} lacunas já fechadas`}
            />
            <KpiCard
              icon={ThumbsUp}
              label="Satisfação"
              value={
                k.satisfactionPercent == null
                  ? '—'
                  : `${k.satisfactionPercent}%`
              }
              sub="Sugestões úteis"
            />
          </>
        ))}
    </div>
  );
}

function Active({ kpis }: { kpis: LearningKpis }) {
  const toast = useToast();
  const generate = useGenerateLearning();
  const latest = useLearningLatest(true);
  const [fresh, setFresh] = useState<{
    id: string;
    payload: LearningPayload;
  } | null>(null);
  const [notice, setNotice] = useState<{
    variant: 'warning' | 'danger';
    title: string;
    message: string;
  } | null>(null);

  const run = (refresh: boolean) => {
    setNotice(null);
    generate.mutate(
      { refresh },
      {
        onSuccess: (r) => {
          if (!r.ok) {
            setNotice({
              variant: 'danger',
              title: BLOCK_LABELS[r.status] ?? 'Não foi possível gerar',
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
            toast({
              title: r.reused
                ? 'Recomendação recente reutilizada'
                : 'Plano de aprendizagem gerado',
              intent: 'success',
            });
          }
        },
      },
    );
  };

  const saved = latest.data?.suggestion ?? null;
  // Depois de ocultar/repor, a versão guardada (mais recente) prevalece sobre a acabada de gerar.
  const current =
    saved && (!fresh || saved.id === fresh.id)
      ? { id: saved.id, payload: saved.payload }
      : fresh;

  return (
    <div className="space-y-5">
      <Kpis k={kpis} />

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => run(false)} disabled={generate.isPending}>
          <GraduationCap className="h-4 w-4" aria-hidden />
          {generate.isPending
            ? 'A preparar…'
            : current
              ? 'Ver recomendação recente'
              : 'Gerar recomendações'}
        </Button>
        {current && (
          <Button
            intent="secondary"
            onClick={() => run(true)}
            disabled={generate.isPending}
          >
            <RefreshCw className="h-4 w-4" aria-hidden />
            Actualizar
          </Button>
        )}
      </div>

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
        <Plan suggestionId={current.id} payload={current.payload} />
      ) : (
        !notice && (
          <EmptyState
            icon={GraduationCap}
            title="Ainda não tem recomendações"
            description="Carregue em «Gerar recomendações» para ver cursos, eventos e leituras que ajudam a fechar as suas lacunas."
          />
        )
      )}
    </div>
  );
}

// ─── Plano de aprendizagem ───────────────────────────────────────────────

function Plan({
  suggestionId,
  payload,
  readOnly,
}: {
  suggestionId: string;
  payload: LearningPayload;
  /** Modo de apoio (chefia/RH): sem ocultar nem avaliar. */
  readOnly?: boolean;
}) {
  const feedback = useLearningFeedback();
  const toast = useToast();
  const [rated, setRated] = useState<boolean | null>(null);
  const [showHidden, setShowHidden] = useState(false);
  const hidden = new Set(payload.hidden);
  const visible = payload.items.filter((i) => !hidden.has(i.key));
  const hiddenItems = payload.items.filter((i) => hidden.has(i.key));
  const stepOf = new Map(payload.timeline.steps.map((s) => [s.key, s]));

  return (
    <section className="space-y-4" aria-label="Plano de aprendizagem sugerido">
      <div className="flex flex-wrap items-center gap-2">
        <AiBadge />
        <span className="text-sm text-ink-muted">
          Função actual:{' '}
          <strong className="text-ink">
            {payload.currentRole?.name ?? 'não definida'}
          </strong>
          {payload.targetRole && (
            <>
              {' '}
              · Objectivo:{' '}
              <strong className="text-ink">{payload.targetRole.name}</strong>
            </>
          )}
        </span>
        {!payload.aiAvailable && (
          <Badge intent="warning" dot={false}>
            Sem redacção por IA — justificações de base
          </Badge>
        )}
      </div>

      {payload.summary && <p className="text-sm text-ink">{payload.summary}</p>}

      {payload.timeline.totalHours > 0 && (
        <p className="flex items-center gap-1.5 text-sm text-ink-muted">
          <Clock className="h-4 w-4" aria-hidden />
          Cerca de {hoursLabel(payload.timeline.totalHours)} no total
          {payload.timeline.totalWeeks > 0 &&
            `; a ${hoursLabel(payload.timeline.hoursPerWeek)} por semana, o plano cobre ~${payload.timeline.totalWeeks} semanas`}
          .
        </p>
      )}

      {payload.gaps.length > 0 && (
        <Card>
          <CardBody className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Lacunas de competências
            </h3>
            <ul className="flex flex-wrap gap-2">
              {payload.gaps.map((g) => (
                <li key={g.skillId}>
                  <Badge
                    intent={g.mandatory ? 'warning' : 'neutral'}
                    dot={false}
                  >
                    {g.name}: nível {g.current} → {g.required}
                  </Badge>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}

      {visible.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Sem formações sugeridas"
          description="Não há formações no catálogo que cubram as lacunas neste momento. O RH foi informado dos temas em falta através das necessidades agregadas."
        />
      ) : (
        PRIORITY_ORDER.map((p) => {
          const group = visible.filter((i) => i.priority === p);
          if (group.length === 0) return null;
          return (
            <div key={p} className="space-y-3">
              <h3 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                <Badge intent={PRIORITY_INTENT[p]} dot={false}>
                  {LEARNING_PRIORITY_LABELS[p]}
                </Badge>
                <span className="text-xs font-normal text-ink-muted">
                  {group.length}
                </span>
              </h3>
              <div className="grid gap-3 lg:grid-cols-2">
                {group.map((i) => (
                  <ItemCard
                    key={i.key}
                    item={i}
                    step={stepOf.get(i.key)}
                    suggestionId={suggestionId}
                    readOnly={readOnly}
                  />
                ))}
              </div>
            </div>
          );
        })
      )}

      {!readOnly && hiddenItems.length > 0 && (
        <div className="space-y-2">
          <Button
            size="sm"
            intent="secondary"
            onClick={() => setShowHidden((v) => !v)}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden />
            {showHidden ? 'Esconder' : 'Ver'} {hiddenItems.length} ocultas
          </Button>
          {showHidden && (
            <div className="grid gap-3 lg:grid-cols-2">
              {hiddenItems.map((i) => (
                <ItemCard
                  key={i.key}
                  item={i}
                  step={stepOf.get(i.key)}
                  suggestionId={suggestionId}
                  isHidden
                />
              ))}
            </div>
          )}
        </div>
      )}

      {!readOnly && (
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <span>Estas sugestões foram úteis?</span>
          {([true, false] as const).map((helpful) => (
            <Button
              key={String(helpful)}
              size="sm"
              intent={rated === helpful ? 'primary' : 'secondary'}
              disabled={feedback.isPending || rated !== null}
              aria-label={helpful ? 'Úteis' : 'Pouco úteis'}
              onClick={() =>
                feedback.mutate(
                  { id: suggestionId, helpful },
                  {
                    onSuccess: () => {
                      setRated(helpful);
                      toast({
                        title: 'Obrigado pelo comentário',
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
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}

function ItemCard({
  item,
  step,
  suggestionId,
  readOnly,
  isHidden,
}: {
  item: LearningItem;
  step?: { startWeek: number; endWeek: number; atRisk: boolean };
  suggestionId: string;
  readOnly?: boolean;
  isHidden?: boolean;
}) {
  const hide = useLearningHide();
  const toast = useToast();
  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="font-display text-sm font-semibold text-ink">
              {item.title}
            </h4>
            <p className="text-xs text-ink-muted">
              {LEARNING_KIND_LABELS[item.kind]}
              {item.category ? ` · ${item.category}` : ''}
              {item.hours ? ` · ~${hoursLabel(item.hours)}` : ''}
            </p>
          </div>
          {!readOnly && (
            <Button
              size="sm"
              intent="ghost"
              disabled={hide.isPending}
              aria-label={
                isHidden
                  ? `Voltar a mostrar «${item.title}»`
                  : `Ocultar «${item.title}»`
              }
              onClick={() =>
                hide.mutate(
                  { id: suggestionId, key: item.key, restore: isHidden },
                  {
                    onSuccess: () =>
                      toast({
                        title: isHidden
                          ? 'Sugestão reposta'
                          : 'Sugestão ocultada',
                        intent: 'success',
                      }),
                  },
                )
              }
            >
              {isHidden ? (
                <Eye className="h-4 w-4" aria-hidden />
              ) : (
                <EyeOff className="h-4 w-4" aria-hidden />
              )}
            </Button>
          )}
        </div>

        {item.why && <p className="text-sm text-ink">{item.why}</p>}

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {item.startAt && (
            <Badge intent="info" dot={false}>
              <CalendarDays className="h-3 w-3" aria-hidden />
              {date(item.startAt)}
            </Badge>
          )}
          {item.deadline && (
            <Badge intent={step?.atRisk ? 'danger' : 'warning'} dot={false}>
              Prazo {date(item.deadline)}
            </Badge>
          )}
          {step && step.endWeek > 0 && (
            <span className="text-ink-muted">
              {step.startWeek === step.endWeek
                ? `Semana ${step.startWeek}`
                : `Semanas ${step.startWeek}–${step.endWeek}`}
            </span>
          )}
          {step?.atRisk && (
            <span className="text-danger-ink">
              Pelo ritmo sugerido, pode passar o prazo
            </span>
          )}
        </div>

        {!readOnly && (
          <Link
            href={itemHref(item)}
            className="text-xs font-semibold text-brand hover:underline"
          >
            {itemLinkLabel(item)}
          </Link>
        )}
      </CardBody>
    </Card>
  );
}

// ─── Chefia / RH: necessidades agregadas e modo de apoio ─────────────────

function LeaderSection() {
  const role = useCurrentRole();
  const isLeader = role !== undefined && LEADER_ROLES.includes(role);
  if (!isLeader) return null;
  return (
    <div className="space-y-5">
      <TeamNeedsCard />
      <SupportCard />
    </div>
  );
}

function TeamNeedsCard() {
  const needs = useLearningTeamNeeds(true);
  return (
    <Card>
      <CardBody className="space-y-4">
        <header className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            Necessidades de formação da equipa
          </h2>
        </header>
        <p className="text-xs text-ink-muted">
          Dados agregados para o plano anual de formação. Nunca mostram pessoas
          e ficam ocultos em grupos pequenos.
        </p>
        <QueryBoundary
          query={needs}
          errorTitle="Não foi possível carregar as necessidades"
        >
          {(d) =>
            d.suppressed ? (
              <p className="text-sm text-ink-muted">
                Grupo com menos de {d.minGroupSize} pessoas: os dados ficam
                ocultos para proteger a privacidade.
              </p>
            ) : d.needs.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Sem lacunas partilhadas por {d.minGroupSize} ou mais pessoas.
              </p>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-ink-muted">
                  {LEARNING_SCOPE_LABELS[d.scope]} · {d.population} pessoas,{' '}
                  {d.withGaps} com lacunas.
                </p>
                <ul className="space-y-2">
                  {d.needs.map((n) => (
                    <li
                      key={n.skillId}
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <span className="text-ink">
                        {n.name}
                        {n.catalogMissing && (
                          <Badge className="ml-2" intent="warning" dot={false}>
                            Sem curso no catálogo
                          </Badge>
                        )}
                      </span>
                      <span className="tabular-nums text-ink-muted">
                        {n.people} pessoas ({n.percent}%) · lacuna média{' '}
                        {n.avgGap}
                      </span>
                    </li>
                  ))}
                </ul>
                {d.missingThemes.length > 0 && (
                  <AlertCard
                    variant="info"
                    title="Temas em falta no catálogo"
                    message={`O RH pode criar formação sobre: ${d.missingThemes.join(', ')}.`}
                  />
                )}
              </div>
            )
          }
        </QueryBoundary>
      </CardBody>
    </Card>
  );
}

function SupportCard() {
  const team = useLearningTeam(true);
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  if (team.isSuccess && team.data.items.length === 0) return null;
  return (
    <Card>
      <CardBody className="space-y-4">
        <header className="flex items-center gap-2">
          <Users className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            A minha equipa — plano de aprendizagem
          </h2>
        </header>
        <p className="text-xs text-ink-muted">
          Modo de apoio, só de leitura: vê o que o colaborador não ocultou. Cada
          consulta fica registada em auditoria.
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
  const supported = useLearningSupported(employeeId);
  return (
    <QueryBoundary
      query={supported}
      errorTitle="Não há recomendação disponível para este colaborador"
    >
      {(d) =>
        d.suggestion ? (
          <Plan
            suggestionId={d.suggestion.id}
            payload={d.suggestion.payload}
            readOnly
          />
        ) : (
          <p className="text-sm text-ink-muted">
            Este colaborador ainda não gerou recomendações.
          </p>
        )
      }
    </QueryBoundary>
  );
}
