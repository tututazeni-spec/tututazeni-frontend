// components/ai-hr/career/CareerRecommendationsTab.tsx
// 16.11 AI Career Recommendations: percursos sugeridos, lacunas, plano de acção, simulador
// «e se…», oportunidades internas e guião de conversa. Só funciona com adesão (opt-in) do
// colaborador; a partilha com a chefia directa é outra escolha, separada e reversível.
// Lacunas, prontidão e prazos vêm calculados do módulo Carreira; a IA só redige o plano. Nada
// é promessa de promoção e nada entra no PDI sem decisão humana.

'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  CheckCircle2,
  Clock,
  Compass,
  FlaskConical,
  MessagesSquare,
  RefreshCw,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Users,
} from 'lucide-react';
import {
  useCareerAddToPdi,
  useCareerFeedback,
  useCareerGuide,
  useCareerLatest,
  useCareerOpportunities,
  useCareerOverview,
  useCareerRoleOptions,
  useCareerShared,
  useCareerSimulate,
  useCareerTeam,
  useGenerateCareer,
  useUpdateCareerPreferences,
} from '@/hooks/useAiHr';
import { useCurrentRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { AiBadge } from '../core/AiBadge';
import {
  ACTION_TYPE_LABELS,
  BLOCK_LABELS,
  PATH_KIND_LABELS,
} from '../constants';
import type {
  CareerGuide,
  CareerGuideAudience,
  CareerKpis,
  CareerPath,
  CareerPayload,
  CareerSimulation,
} from '../types';

const LEADER_ROLES: readonly string[] = [
  'ADMIN',
  'RH',
  'DIRECTOR',
  'GESTOR',
  'LIDER',
];

const months = (n: number) => (n === 1 ? '1 mês' : `${n} meses`);

function readinessIntent(r: number | null): 'success' | 'warning' | 'danger' {
  if (r === null) return 'warning';
  return r >= 75 ? 'success' : r >= 40 ? 'warning' : 'danger';
}

export function CareerRecommendationsTab() {
  const overview = useCareerOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar as recomendações de carreira"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="Orientação, não promessa"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="As recomendações de carreira voltam quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Recomendações de carreira ainda não activas"
              message="Peça ao administrador ou ao RH para activar esta funcionalidade."
            />
          ) : !o.preferences.optedIn ? (
            <OptIn />
          ) : (
            <Active
              kpis={o.kpis}
              shareWithManager={o.preferences.shareWithManager}
            />
          )}
          <TeamSection />
        </div>
      )}
    </QueryBoundary>
  );
}

// ─── Adesão (opt-in) ─────────────────────────────────────────────────────

function OptIn() {
  const toast = useToast();
  const update = useUpdateCareerPreferences();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Card>
        <CardBody className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand">
            <Compass className="h-6 w-6" aria-hidden />
          </span>
          <div className="flex-1 space-y-1">
            <h2 className="font-display text-lg font-semibold text-ink">
              Quer receber sugestões para o seu percurso?
            </h2>
            <p className="text-sm text-ink-muted">
              A adesão é voluntária e pode sair quando quiser. Usamos a sua
              função actual, as suas competências e o tempo na função para
              sugerir percursos, lacunas e um plano de acção. A sua chefia só vê
              o resultado se decidir partilhá-lo.
            </p>
          </div>
          <Button onClick={() => setConfirm(true)}>Aderir</Button>
        </CardBody>
      </Card>
      {confirm && (
        <ConfirmDialog
          title="Aderir às recomendações de carreira?"
          message="São enviados ao fornecedor de IA apenas dados de competências e funções, sem nome nem contactos. As sugestões não influenciam a sua avaliação nem a sua remuneração. A adesão fica registada em auditoria e pode ser retirada a qualquer momento."
          confirmLabel="Aderir"
          onCancel={() => setConfirm(false)}
          onConfirm={() =>
            update.mutate(
              { optedIn: true },
              {
                onSuccess: () => {
                  setConfirm(false);
                  toast({ title: 'Adesão registada', intent: 'success' });
                },
              },
            )
          }
        />
      )}
    </>
  );
}

// ─── Área do colaborador ─────────────────────────────────────────────────

function Kpis({ k }: { k: CareerKpis }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <KpiCard
        icon={Compass}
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
              label="Aderentes"
              value={k.optedIn ?? '—'}
              sub={`${k.employeesWithPath ?? 0} com percurso`}
            />
            <KpiCard
              icon={CheckCircle2}
              label="Acções no PDI"
              value={k.suggestionsAppliedToPdi ?? 0}
              sub="Passadas por decisão humana"
            />
            <KpiCard
              icon={ThumbsUp}
              label="Úteis"
              value={
                k.satisfactionPercent == null
                  ? '—'
                  : `${k.satisfactionPercent}%`
              }
              sub={`${k.internalMovementsLast90d ?? 0} movimentos em 90 dias`}
            />
          </>
        ))}
    </div>
  );
}

function Active({
  kpis,
  shareWithManager,
}: {
  kpis: CareerKpis;
  shareWithManager: boolean;
}) {
  const toast = useToast();
  const generate = useGenerateCareer();
  const latest = useCareerLatest(true);
  const [fresh, setFresh] = useState<{
    id: string;
    payload: CareerPayload;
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
                : 'Recomendações geradas',
              intent: 'success',
            });
          }
        },
      },
    );
  };

  const saved = latest.data?.suggestion ?? null;
  const current =
    fresh ?? (saved ? { id: saved.id, payload: saved.payload } : null);

  return (
    <div className="space-y-5">
      <Kpis k={kpis} />
      <Preferences shareWithManager={shareWithManager} />

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => run(false)} disabled={generate.isPending}>
          <Compass className="h-4 w-4" aria-hidden />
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
        <Recommendation
          suggestionId={current.id}
          payload={current.payload}
          appliedPlanId={saved?.id === current.id ? saved.appliedPlanId : null}
        />
      ) : (
        !notice && (
          <EmptyState
            icon={Compass}
            title="Ainda não tem recomendações"
            description="Carregue em «Gerar recomendações» para ver percursos possíveis, o que falta e um plano de acção."
          />
        )
      )}

      <Simulator />
      <Opportunities />
      <GuideCard audience="EMPLOYEE" />
    </div>
  );
}

function Preferences({ shareWithManager }: { shareWithManager: boolean }) {
  const toast = useToast();
  const update = useUpdateCareerPreferences();
  const [leave, setLeave] = useState(false);
  return (
    <Card>
      <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 text-sm">
          <Checkbox
            id="career-share"
            className="mt-0.5"
            checked={shareWithManager}
            disabled={update.isPending}
            onChange={(e) => {
              const next = e.target.checked;
              update.mutate(
                { shareWithManager: next },
                {
                  onSuccess: () =>
                    toast({
                      title: next
                        ? 'Partilha com a chefia directa activada'
                        : 'Partilha com a chefia directa retirada',
                      intent: 'success',
                    }),
                },
              );
            }}
          />
          <span>
            <label htmlFor="career-share" className="font-semibold text-ink">
              Partilhar com a minha chefia directa
            </label>
            <span className="block text-ink-muted">
              Opcional. A chefia directa passa a ver as suas recomendações e
              pode preparar a conversa de carreira consigo. Pode retirar quando
              quiser.
            </span>
          </span>
        </div>
        <Button intent="ghostDanger" size="sm" onClick={() => setLeave(true)}>
          Sair do programa
        </Button>
      </CardBody>
      {leave && (
        <ConfirmDialog
          title="Sair das recomendações de carreira?"
          message="Deixa de receber sugestões e a partilha com a chefia é retirada. As recomendações já geradas continuam guardadas só para si."
          confirmLabel="Sair"
          destructive
          onCancel={() => setLeave(false)}
          onConfirm={() =>
            update.mutate(
              { optedIn: false },
              {
                onSuccess: () => {
                  setLeave(false);
                  toast({ title: 'Saiu do programa', intent: 'success' });
                },
              },
            )
          }
        />
      )}
    </Card>
  );
}

// ─── Percursos, lacunas e passagem ao PDI ────────────────────────────────

function Recommendation({
  suggestionId,
  payload,
  appliedPlanId,
  byManager,
}: {
  suggestionId: string;
  payload: CareerPayload;
  appliedPlanId?: number | null;
  /** Vista da chefia: sem avaliação (só o dono avalia) e PDI do colaborador. */
  byManager?: boolean;
}) {
  const feedback = useCareerFeedback();
  const toast = useToast();
  const [rated, setRated] = useState<boolean | null>(null);
  return (
    <section className="space-y-4" aria-label="Percursos sugeridos">
      <div className="flex flex-wrap items-center gap-2">
        <AiBadge />
        <span className="text-sm text-ink-muted">
          Função actual:{' '}
          <strong className="text-ink">
            {payload.currentRole?.name ?? 'não definida'}
          </strong>{' '}
          · {months(payload.monthsInRole)} na função
        </span>
        {!payload.aiAvailable && (
          <Badge intent="warning" dot={false}>
            Sem redacção por IA — plano de base
          </Badge>
        )}
        {appliedPlanId && (
          <Badge intent="success" dot={false}>
            Acções já no PDI
          </Badge>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {payload.paths.map((p) => (
          <PathCard
            key={p.roleId}
            suggestionId={suggestionId}
            path={p}
            byManager={byManager}
          />
        ))}
      </div>

      {!byManager && (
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

function PathCard({
  suggestionId,
  path,
  byManager,
}: {
  suggestionId: string;
  path: CareerPath;
  byManager?: boolean;
}) {
  const toast = useToast();
  const add = useCareerAddToPdi();
  const [picked, setPicked] = useState<Set<number>>(
    () => new Set(path.actions.map((_, i) => i)),
  );
  const [confirm, setConfirm] = useState(false);
  const toggle = (i: number) =>
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <Card>
      <CardBody className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-ink">
              {path.roleName}
            </h3>
            <p className="text-xs text-ink-muted">
              {PATH_KIND_LABELS[path.kind]}
            </p>
          </div>
          <Badge intent="info" dot={false}>
            <Clock className="h-3 w-3" aria-hidden />~
            {months(path.estimatedMonths)}
          </Badge>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs text-ink-muted">
            <span>Prontidão</span>
            <span className="font-semibold text-ink">
              {path.readiness === null
                ? 'sem requisitos'
                : `${path.readiness}%`}
            </span>
          </div>
          <ProgressBar
            value={path.readiness ?? 0}
            intent={readinessIntent(path.readiness)}
          />
        </div>

        {path.summary && <p className="text-sm text-ink">{path.summary}</p>}

        {(path.minMonthsInRole || path.approvals.length > 0) && (
          <p className="text-xs text-ink-muted">
            {path.minMonthsInRole
              ? `Tempo mínimo na função: ${months(path.minMonthsInRole)}. `
              : ''}
            {path.approvals.length > 0 &&
              `Requer aprovação de: ${path.approvals.join(', ')}.`}
          </p>
        )}

        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            O que falta
          </h4>
          {path.gaps.length === 0 ? (
            <p className="text-sm text-ink-muted">
              Sem lacunas de competências para esta função.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {path.gaps.map((g) => (
                <li
                  key={g.skillId}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="text-ink">
                    {g.name}
                    {g.mandatory && (
                      <span className="ml-1.5 text-xs text-danger-ink">
                        obrigatória
                      </span>
                    )}
                  </span>
                  <span className="tabular-nums text-ink-muted">
                    nível {g.current} → {g.required}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Plano de acção
          </h4>
          {path.actions.length === 0 ? (
            <p className="text-sm text-ink-muted">Sem acções sugeridas.</p>
          ) : (
            <ul className="space-y-2">
              {path.actions.map((a, i) => (
                <li key={`${a.title}-${i}`} className="flex items-start gap-2">
                  <Checkbox
                    className="mt-1"
                    checked={picked.has(i)}
                    onChange={() => toggle(i)}
                    aria-label={`Incluir «${a.title}»`}
                  />
                  <div className="min-w-0 text-sm">
                    <p className="font-medium text-ink">
                      {a.title}{' '}
                      <span className="text-xs font-normal text-ink-muted">
                        · {ACTION_TYPE_LABELS[a.type] ?? 'Acção'}
                        {a.months ? ` · ~${months(a.months)}` : ''}
                      </span>
                    </p>
                    <p className="text-ink-muted">{a.why}</p>
                    {a.courseId && !byManager && (
                      <Link
                        href={`/courses/${a.courseId}/learn`}
                        className="text-xs font-semibold text-brand hover:underline"
                      >
                        Abrir curso{a.courseTitle ? `: ${a.courseTitle}` : ''}
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {path.actions.length > 0 && (
          <div className="space-y-1">
            <Button
              size="sm"
              disabled={picked.size === 0 || add.isPending}
              onClick={() => setConfirm(true)}
            >
              Passar {picked.size} {picked.size === 1 ? 'acção' : 'acções'} ao
              PDI
            </Button>
            {byManager && (
              <p className="text-xs text-ink-muted">
                As acções entram no PDI em aberto do colaborador.
              </p>
            )}
          </div>
        )}
      </CardBody>
      {confirm && (
        <ConfirmDialog
          title="Passar acções ao PDI?"
          message={`As ${picked.size} acções seleccionadas para «${path.roleName}» serão adicionadas ao PDI em aberto${byManager ? ' do colaborador' : ''}. Acções com o mesmo título são ignoradas. Pode editá-las ou removê-las depois.`}
          confirmLabel="Passar ao PDI"
          onCancel={() => setConfirm(false)}
          onConfirm={() =>
            add.mutate(
              {
                id: suggestionId,
                roleIds: [path.roleId],
                actionIndexes: [...picked],
              },
              {
                onSuccess: (r) => {
                  setConfirm(false);
                  toast({
                    title: `${r.added} acções adicionadas ao PDI`,
                    description: r.skipped
                      ? `${r.skipped} já existiam e foram ignoradas.`
                      : undefined,
                    intent: 'success',
                  });
                },
              },
            )
          }
        />
      )}
    </Card>
  );
}

// ─── Simulador «e se…» ───────────────────────────────────────────────────

function Simulator() {
  const roles = useCareerRoleOptions(true);
  const simulate = useCareerSimulate();
  const [roleId, setRoleId] = useState('');
  const items = useMemo(
    () =>
      (roles.data ?? []).map((r) => ({
        value: String(r.id),
        label: r.department ? `${r.name} · ${r.department}` : r.name,
      })),
    [roles.data],
  );
  const result: CareerSimulation | undefined = simulate.data;
  return (
    <Card>
      <CardBody className="space-y-4">
        <header className="flex items-center gap-2">
          <FlaskConical className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            E se eu quisesse ser…?
          </h2>
        </header>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Select
            className="sm:w-96"
            label="Função que quer explorar"
            placeholder="Escolha uma função"
            items={items}
            value={roleId}
            onValueChange={setRoleId}
            disabled={roles.isLoading}
          />
          <Button
            disabled={!roleId || simulate.isPending}
            onClick={() => simulate.mutate(Number(roleId))}
          >
            {simulate.isPending ? 'A calcular…' : 'Simular'}
          </Button>
        </div>
        {result && (
          <div className="space-y-3 rounded-card border border-border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-ink">{result.role.name}</strong>
              <Badge intent="info" dot={false}>
                ~{months(result.estimatedMonths)}
              </Badge>
              <Badge
                intent={result.directProgression ? 'success' : 'neutral'}
                dot={false}
              >
                {result.directProgression
                  ? 'Progressão directa'
                  : 'Sem progressão directa'}
              </Badge>
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs text-ink-muted">
                <span>Prontidão</span>
                <span className="font-semibold text-ink">
                  {result.readiness === null
                    ? 'sem requisitos'
                    : `${result.readiness}%`}
                </span>
              </div>
              <ProgressBar
                value={result.readiness ?? 0}
                intent={readinessIntent(result.readiness)}
              />
            </div>
            {result.gaps.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Sem lacunas de competências.
              </p>
            ) : (
              <ul className="space-y-1 text-sm">
                {result.gaps.map((g) => (
                  <li key={g.skillId} className="flex justify-between gap-2">
                    <span className="text-ink">{g.name}</span>
                    <span className="tabular-nums text-ink-muted">
                      nível {g.current} → {g.required}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {result.approvals.length > 0 && (
              <p className="text-xs text-ink-muted">
                Requer aprovação de: {result.approvals.join(', ')}.
              </p>
            )}
            <p className="text-xs text-ink-muted">
              Estimativa de apoio ao seu planeamento; o prazo real depende de
              vagas, avaliações e decisões formais.
            </p>
          </div>
        )}
      </CardBody>
    </Card>
  );
}

// ─── Oportunidades internas ──────────────────────────────────────────────

function Opportunities() {
  const query = useCareerOpportunities(true);
  return (
    <Card>
      <CardBody className="space-y-3">
        <header className="flex items-center gap-2">
          <Briefcase className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            Oportunidades internas compatíveis
          </h2>
        </header>
        <QueryBoundary
          query={query}
          errorTitle="Não foi possível carregar as oportunidades"
        >
          {(d) =>
            d.items.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Não há vagas internas abertas compatíveis neste momento.
              </p>
            ) : (
              <>
                <ul className="divide-y divide-border">
                  {d.items.map((v) => (
                    <li
                      key={v.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-medium text-ink">{v.title}</p>
                        <p className="text-xs text-ink-muted">
                          {[
                            v.location,
                            v.closingDate &&
                              `até ${new Date(v.closingDate).toLocaleDateString('pt-PT')}`,
                            v.match.matchedSkills.length > 0 &&
                              `em comum: ${v.match.matchedSkills.join(', ')}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <Badge intent="success" dot={false}>
                        {v.match.score}% compatível
                      </Badge>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-ink-muted">{d.note}</p>
              </>
            )
          }
        </QueryBoundary>
      </CardBody>
    </Card>
  );
}

// ─── Guião de conversa ───────────────────────────────────────────────────

function GuideBlock({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
        {title}
      </h4>
      <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </div>
  );
}

function GuideView({ guide }: { guide: CareerGuide }) {
  return (
    <div className="space-y-3 rounded-card border border-border p-4">
      <AiBadge />
      <p className="text-sm text-ink">{guide.opening}</p>
      <GuideBlock title="Perguntas" items={guide.questions} />
      <GuideBlock title="Pontos a abordar" items={guide.talkingPoints} />
      <GuideBlock title="Próximos passos" items={guide.nextSteps} />
    </div>
  );
}

function GuideCard({
  audience,
  employeeId,
}: {
  audience: CareerGuideAudience;
  employeeId?: number;
}) {
  const guide = useCareerGuide();
  const [failure, setFailure] = useState<string | null>(null);
  const out = guide.data?.ok ? guide.data.guide : null;
  return (
    <Card>
      <CardBody className="space-y-3">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessagesSquare className="h-5 w-5 text-brand" aria-hidden />
            <h2 className="font-display text-base font-semibold text-ink">
              {audience === 'MANAGER'
                ? 'Guião para a conversa de carreira'
                : 'Preparar a conversa com a minha chefia'}
            </h2>
          </div>
          <Button
            size="sm"
            intent="secondary"
            disabled={guide.isPending}
            onClick={() => {
              setFailure(null);
              guide.mutate(
                { audience, employeeId },
                {
                  onSuccess: (r) => {
                    if (!r.ok) {
                      setFailure(BLOCK_LABELS[r.status] ?? r.message);
                    }
                  },
                },
              );
            }}
          >
            {guide.isPending ? 'A preparar…' : 'Gerar guião'}
          </Button>
        </header>
        {failure && (
          <AlertCard
            variant="warning"
            compact
            title="Não foi possível gerar o guião"
            message="Tente novamente daqui a pouco."
            detail={failure}
          />
        )}
        {out ? (
          <GuideView guide={out} />
        ) : (
          !failure && (
            <p className="text-sm text-ink-muted">
              Perguntas e pontos de conversa baseados nas recomendações geradas.
              Precisa de ter gerado as recomendações primeiro.
            </p>
          )
        )}
      </CardBody>
    </Card>
  );
}

// ─── Chefia directa: só o que a equipa partilhou ─────────────────────────

function TeamSection() {
  const role = useCurrentRole();
  const isLeader = role !== undefined && LEADER_ROLES.includes(role);
  const team = useCareerTeam(isLeader);
  const [employeeId, setEmployeeId] = useState<number | null>(null);
  if (!isLeader) return null;
  const items = team.data?.items ?? [];
  if (team.isSuccess && items.length === 0) return null;
  return (
    <Card>
      <CardBody className="space-y-4">
        <header className="flex items-center gap-2">
          <Users className="h-5 w-5 text-brand" aria-hidden />
          <h2 className="font-display text-base font-semibold text-ink">
            A minha equipa — recomendações partilhadas
          </h2>
        </header>
        <p className="text-xs text-ink-muted">
          Só aparecem colaboradores directos que escolheram partilhar. Cada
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
        {employeeId !== null && <SharedView employeeId={employeeId} />}
      </CardBody>
    </Card>
  );
}

function SharedView({ employeeId }: { employeeId: number }) {
  const shared = useCareerShared(employeeId);
  return (
    <QueryBoundary
      query={shared}
      errorTitle="Este colaborador não partilhou, ou deixou de partilhar"
    >
      {(d) =>
        d.suggestion ? (
          <div className="space-y-4">
            <Recommendation
              suggestionId={d.suggestion.id}
              payload={d.suggestion.payload}
              byManager
            />
            <GuideCard audience="MANAGER" employeeId={employeeId} />
          </div>
        ) : (
          <p className="text-sm text-ink-muted">
            Este colaborador ainda não gerou recomendações.
          </p>
        )
      }
    </QueryBoundary>
  );
}
