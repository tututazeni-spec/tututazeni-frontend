// components/ai-hr/talent/TalentIntelligenceTab.tsx
// 16.6 AI Talent Intelligence: candidatos internos para funções, posições críticas e projectos,
// talento oculto, grupos de mentoria/desenvolvimento/rotação, pesquisa por perfil e comparação
// lado a lado. Só entram pessoas que aceitaram ser consideradas. A IA sugere, o RH decide: nada é
// aplicado, ninguém é rotulado na ficha e cada consulta fica registada.

'use client';

import { useState } from 'react';
import {
  Check,
  Eye,
  GitCompare,
  Scale,
  Search,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  useTalentBiasGenerate,
  useTalentBiasReports,
  useTalentCandidates,
  useTalentCompare,
  useTalentDecision,
  useTalentHidden,
  useTalentOverview,
  useTalentPool,
  useTalentRecent,
  useTalentSearch,
  useTalentSuggestion,
  useTalentTargets,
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
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Skeleton } from '@/components/ui/Skeleton';
import { AiBadge } from '../core/AiBadge';
import { BLOCK_LABELS } from '../constants';
import type {
  TalentCandidateItem,
  TalentCandidatesPayload,
  TalentCompareResult,
  TalentDecision,
  TalentFitBand,
  TalentOverview,
  TalentPoolPayload,
  TalentPoolPurpose,
  TalentTargetBody,
  TalentTargetType,
  TalentTargets,
} from '../types';

type PaneId = 'candidates' | 'hidden' | 'pools' | 'search' | 'bias';

const BAND_LABEL: Readonly<Record<TalentFitBand, string>> = {
  STRONG: 'Aderência forte',
  PARTIAL: 'Aderência parcial',
  EARLY: 'Aderência inicial',
};
const BAND_INTENT: Readonly<
  Record<TalentFitBand, 'success' | 'info' | 'neutral'>
> = { STRONG: 'success', PARTIAL: 'info', EARLY: 'neutral' };

const DECISION_LABEL: Readonly<Record<TalentDecision, string>> = {
  PENDING: 'Por decidir',
  SHORTLISTED: 'Para avaliar',
  DISMISSED: 'Dispensado',
};

const TARGET_TYPE_LABEL: Readonly<Record<TalentTargetType, string>> = {
  ROLE: 'Função da carreira',
  CRITICAL: 'Posição crítica',
  SKILLS: 'Projecto (competências)',
};

const PURPOSE_LABEL: Readonly<Record<TalentPoolPurpose, string>> = {
  MENTORING: 'Mentoria',
  DEVELOPMENT: 'Programa de desenvolvimento',
  ROTATION: 'Rotação de funções',
};

const BIAS_STAGE_LABEL: Readonly<Record<string, string>> = {
  AGE_BAND: 'Faixa etária',
  GENDER: 'Género',
  DEPARTMENT: 'Departamento',
};

const LEVELS = [1, 2, 3, 4, 5] as const;

interface Notice {
  variant: 'warning' | 'danger';
  title: string;
  message: string;
}

export function TalentIntelligenceTab() {
  const overview = useTalentOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar a inteligência de talento"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="Sugestões para revisão humana"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="A inteligência de talento volta quando o administrador desligar o interruptor de emergência."
            />
          ) : !o.enabled ? (
            <AlertCard
              variant="info"
              title="Inteligência de talento ainda não activa"
              message="Peça ao administrador ou ao RH para activar esta funcionalidade."
            />
          ) : !o.canUse ? (
            <EmptyState
              icon={UserCheck}
              title="Sem acesso"
              description="Esta área é para o RH, a direcção e as chefias autorizadas."
            />
          ) : (
            <Active overview={o} />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

// ─── Área principal ──────────────────────────────────────────────────────

function Active({ overview }: { overview: TalentOverview }) {
  const [pane, setPane] = useState<PaneId>('candidates');
  const targets = useTalentTargets(true);
  const panes: { value: PaneId; label: string }[] = [
    { value: 'candidates', label: 'Candidatos internos' },
    { value: 'hidden', label: 'Talento oculto' },
    { value: 'pools', label: 'Grupos' },
    { value: 'search', label: 'Pesquisa' },
  ];
  if (overview.canAudit) panes.push({ value: 'bias', label: 'Enviesamento' });

  return (
    <div className="space-y-5">
      {overview.kpis && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiCard
            icon={Search}
            label="Consultas"
            value={overview.kpis.consultations}
            sub={`Últimos ${overview.kpis.windowDays} dias`}
          />
          <KpiCard
            icon={Check}
            label="Pessoas «para avaliar»"
            value={overview.kpis.shortlisted}
            sub={
              overview.kpis.acceptanceRate === null
                ? 'Sem decisões ainda'
                : `${overview.kpis.acceptanceRate}% das decididas`
            }
          />
          <KpiCard
            icon={UserCheck}
            label="Posições críticas"
            value={overview.kpis.criticalPositionsWithSuggestions}
            sub="Com candidatos sugeridos"
          />
          <KpiCard
            icon={Scale}
            label="Desvios detectados"
            value={overview.kpis.biasFlags ?? '—'}
            intent={overview.kpis.biasFlags ? 'warning' : 'primary'}
            sub="No último relatório de enviesamento"
          />
        </div>
      )}

      <AlertCard
        variant="info"
        title={`${overview.optedInPopulation} pessoa(s) aceitaram ser consideradas`}
        message={
          overview.scope === 'ORGANIZATION'
            ? 'Só aparecem pessoas que activaram esta opção nas suas preferências de carreira.'
            : 'Vê apenas a sua equipa directa, e só quem activou esta opção nas suas preferências de carreira.'
        }
      />

      <PeriodPills
        label="Secção"
        options={panes}
        value={pane}
        onChange={setPane}
      />

      {targets.isLoading ? (
        <Skeleton />
      ) : !targets.data ? (
        <AlertCard
          variant="warning"
          title="Não foi possível carregar as opções"
          message="Tente de novo dentro de instantes."
        />
      ) : (
        <>
          {pane === 'candidates' && <CandidatesPane targets={targets.data} />}
          {pane === 'hidden' && <HiddenPane />}
          {pane === 'pools' && <PoolsPane targets={targets.data} />}
          {pane === 'search' && <SearchPane />}
          {pane === 'bias' && <BiasPane canGenerate={overview.canGovern} />}
        </>
      )}
    </div>
  );
}

// ─── Peças partilhadas ───────────────────────────────────────────────────

function PersonHeader({
  name,
  position,
  department,
}: {
  name: string;
  position: string | null;
  department: string | null;
}) {
  return (
    <div>
      <p className="font-display text-sm font-semibold text-ink">{name}</p>
      <p className="text-xs text-ink-muted">
        {[position, department].filter(Boolean).join(' · ') || 'Sem cargo'}
      </p>
    </div>
  );
}

function FactorBar({
  label,
  value,
  detail,
}: {
  label: string;
  value: number | null;
  detail: string;
}) {
  return (
    <div title={detail}>
      <div className="flex items-center justify-between text-xs text-ink-muted">
        <span>{label}</span>
        <span>{value === null ? 'sem dados' : `${value}%`}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-pill bg-surface-sunken">
        {value !== null && (
          <div
            className="h-full rounded-pill bg-brand"
            style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
          />
        )}
      </div>
    </div>
  );
}

function SkillPicker({
  skills,
  value,
  onChange,
  max = 8,
}: {
  skills: TalentTargets['skills'];
  value: number[];
  onChange: (ids: number[]) => void;
  max?: number;
}) {
  const byId = new Map(skills.map((s) => [s.id, s.name]));
  return (
    <div className="space-y-2">
      <NativeSelect
        aria-label="Adicionar competência"
        value=""
        onChange={(e) => {
          const id = Number(e.target.value);
          if (id && !value.includes(id) && value.length < max)
            onChange([...value, id]);
        }}
      >
        <option value="">Adicionar competência…</option>
        {skills
          .filter((s) => !value.includes(s.id))
          .map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
      </NativeSelect>
      <div className="flex flex-wrap gap-2">
        {value.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onChange(value.filter((v) => v !== id))}
            className="inline-flex items-center gap-1 rounded-pill border border-brand-line bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand"
            aria-label={`Remover ${byId.get(id) ?? id}`}
          >
            {byId.get(id) ?? `#${id}`}
            <X className="h-3 w-3" aria-hidden />
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Candidatos internos ─────────────────────────────────────────────────

function CandidatesPane({ targets }: { targets: TalentTargets }) {
  const toast = useToast();
  const run = useTalentCandidates();
  const recent = useTalentRecent(true);
  const compare = useTalentCompare();
  const [type, setType] = useState<TalentTargetType>('ROLE');
  const [roleId, setRoleId] = useState('');
  const [criticalId, setCriticalId] = useState('');
  const [skillIds, setSkillIds] = useState<number[]>([]);
  const [minLevel, setMinLevel] = useState(3);
  const [title, setTitle] = useState('');
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [comparison, setComparison] = useState<TalentCompareResult | null>(
    null,
  );
  const detail = useTalentSuggestion(currentId);

  const body = (): TalentTargetBody | null => {
    if (type === 'ROLE')
      return roleId ? { type, roleId: Number(roleId) } : null;
    if (type === 'CRITICAL')
      return criticalId
        ? { type, criticalPositionId: Number(criticalId) }
        : null;
    return skillIds.length
      ? { type, skillIds, minLevel, title: title.trim() || undefined }
      : null;
  };
  const target = body();

  const generate = (refresh: boolean) => {
    if (!target) return;
    setNotice(null);
    setComparison(null);
    setSelected([]);
    run.mutate(
      { target, refresh },
      {
        onSuccess: (r) => {
          if (!r.ok) {
            setNotice({
              variant: 'danger',
              title: BLOCK_LABELS[r.status] ?? 'Não foi possível consultar',
              message: r.message,
            });
          } else if (r.insufficientData) {
            setNotice({
              variant: 'warning',
              title: 'Sem candidatos para sugerir',
              message: r.reason,
            });
            setCurrentId(null);
          } else {
            setCurrentId(r.suggestionId);
            toast({
              title: r.reused
                ? 'Consulta recente reutilizada'
                : 'Candidatos sugeridos',
              intent: 'success',
            });
          }
        },
      },
    );
  };

  const payload =
    detail.data?.kind === 'talent_candidates'
      ? (detail.data.payload as TalentCandidatesPayload)
      : null;

  const doCompare = () => {
    if (!target || selected.length < 2) return;
    compare.mutate(
      { target, userIds: selected },
      {
        onSuccess: (r) => {
          if (r.ok) setComparison(r);
          else
            setNotice({
              variant: 'danger',
              title: BLOCK_LABELS[r.status] ?? 'Não foi possível comparar',
              message: r.message,
            });
        },
      },
    );
  };

  const toggle = (id: number) =>
    setSelected((cur) =>
      cur.includes(id)
        ? cur.filter((x) => x !== id)
        : cur.length < 4
          ? [...cur, id]
          : cur,
    );

  return (
    <div className="space-y-5">
      <Card>
        <CardBody className="space-y-3">
          <header className="flex items-center gap-2">
            <Users className="h-5 w-5 text-brand" aria-hidden />
            <h2 className="font-display text-base font-semibold text-ink">
              Para que posição procura candidatos?
            </h2>
          </header>
          <div className="grid gap-3 md:grid-cols-2">
            <NativeSelect
              aria-label="Tipo de alvo"
              value={type}
              onChange={(e) => setType(e.target.value as TalentTargetType)}
            >
              {(Object.keys(TARGET_TYPE_LABEL) as TalentTargetType[]).map(
                (t) => (
                  <option key={t} value={t}>
                    {TARGET_TYPE_LABEL[t]}
                  </option>
                ),
              )}
            </NativeSelect>
            {type === 'ROLE' && (
              <NativeSelect
                aria-label="Função"
                value={roleId}
                onChange={(e) => setRoleId(e.target.value)}
              >
                <option value="">Escolha a função…</option>
                {targets.roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.department})
                  </option>
                ))}
              </NativeSelect>
            )}
            {type === 'CRITICAL' && (
              <NativeSelect
                aria-label="Posição crítica"
                value={criticalId}
                onChange={(e) => setCriticalId(e.target.value)}
              >
                <option value="">Escolha a posição…</option>
                {targets.criticalPositions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </NativeSelect>
            )}
            {type === 'SKILLS' && (
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value.slice(0, 120))}
                placeholder="Nome do projecto (opcional)"
                aria-label="Nome do projecto"
              />
            )}
          </div>
          {type === 'SKILLS' && (
            <div className="grid gap-3 md:grid-cols-2">
              <SkillPicker
                skills={targets.skills}
                value={skillIds}
                onChange={setSkillIds}
                max={12}
              />
              <NativeSelect
                aria-label="Nível exigido"
                value={minLevel}
                onChange={(e) => setMinLevel(Number(e.target.value))}
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    Nível mínimo {l}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => generate(false)}
              disabled={!target || run.isPending}
            >
              <Sparkles className="h-4 w-4" aria-hidden />
              {run.isPending ? 'A procurar…' : 'Sugerir candidatos'}
            </Button>
            {payload && (
              <Button
                intent="secondary"
                onClick={() => generate(true)}
                disabled={!target || run.isPending}
              >
                Actualizar
              </Button>
            )}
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

      {currentId && detail.isLoading && <Skeleton />}

      {payload && (
        <section className="space-y-3" aria-label="Candidatos sugeridos">
          <div className="flex flex-wrap items-center gap-2">
            <AiBadge />
            <h3 className="font-display text-base font-semibold text-ink">
              {payload.target.title}
            </h3>
            <span className="text-xs text-ink-muted">
              {payload.items.length} de {payload.evaluatedCount} pessoas
              avaliadas
            </span>
          </div>
          <p className="text-sm text-ink-muted">{payload.summary}</p>
          {!payload.aiAvailable && (
            <p className="text-xs text-ink-muted">
              A IA não esteve disponível: as justificações foram geradas por
              regras.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              intent="secondary"
              onClick={doCompare}
              disabled={selected.length < 2 || compare.isPending}
            >
              <GitCompare className="h-4 w-4" aria-hidden />
              Comparar ({selected.length}/4)
            </Button>
            <span className="text-xs text-ink-muted">
              Seleccione 2 a 4 candidatos para ver os critérios lado a lado.
            </span>
          </div>
          {comparison && <CompareTable data={comparison} />}
          <div className="grid gap-4 lg:grid-cols-2">
            {payload.items.map((c) => (
              <CandidateCard
                key={c.userId}
                suggestionId={currentId as string}
                item={c}
                picked={selected.includes(c.userId)}
                onPick={() => toggle(c.userId)}
              />
            ))}
          </div>
        </section>
      )}

      {recent.data && recent.data.items.length > 0 && (
        <Card>
          <CardBody className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-ink">
              As minhas consultas recentes
            </h3>
            <ul className="divide-y divide-border">
              {recent.data.items.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
                >
                  <span className="text-ink">{r.title}</span>
                  <span className="flex items-center gap-2 text-xs text-ink-muted">
                    {r.shortlisted} para avaliar · {r.pending} por decidir
                    {r.kind === 'talent_candidates' && (
                      <Button
                        size="sm"
                        intent="secondary"
                        onClick={() => {
                          setComparison(null);
                          setSelected([]);
                          setCurrentId(r.id);
                        }}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden />
                        Abrir
                      </Button>
                    )}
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

function DecisionButtons({
  suggestionId,
  userId,
  decision,
  reason,
}: {
  suggestionId: string;
  userId: number;
  decision: TalentDecision;
  reason?: string;
}) {
  const decide = useTalentDecision();
  const toast = useToast();
  if (decision !== 'PENDING') {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Badge intent={decision === 'SHORTLISTED' ? 'success' : 'neutral'}>
          {DECISION_LABEL[decision]}
        </Badge>
        {reason && <span className="text-xs text-ink-muted">{reason}</span>}
      </div>
    );
  }
  const act = (action: 'SHORTLIST' | 'DISMISS') =>
    decide.mutate(
      { id: suggestionId, userId, action },
      {
        onSuccess: () =>
          toast({
            title:
              action === 'SHORTLIST'
                ? 'Marcado para avaliar'
                : 'Pessoa dispensada desta lista',
            intent: 'success',
          }),
      },
    );
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        size="sm"
        onClick={() => act('SHORTLIST')}
        disabled={decide.isPending}
      >
        <Check className="h-3.5 w-3.5" aria-hidden />
        Para avaliar
      </Button>
      <Button
        size="sm"
        intent="secondary"
        onClick={() => act('DISMISS')}
        disabled={decide.isPending}
      >
        Dispensar
      </Button>
    </div>
  );
}

function CandidateCard({
  suggestionId,
  item,
  picked,
  onPick,
}: {
  suggestionId: string;
  item: TalentCandidateItem;
  picked: boolean;
  onPick: () => void;
}) {
  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <PersonHeader
            name={item.fullName}
            position={item.position}
            department={item.department}
          />
          <label className="flex items-center gap-1.5 text-xs text-ink-muted">
            <input
              type="checkbox"
              checked={picked}
              onChange={onPick}
              aria-label={`Comparar ${item.fullName}`}
            />
            Comparar
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge intent={BAND_INTENT[item.band]}>{BAND_LABEL[item.band]}</Badge>
          <span className="text-xs font-semibold text-ink">
            {item.fit}% de aderência
          </span>
          {item.alreadySuccessor && <Badge intent="info">Já é sucessor</Badge>}
          {item.mandatoryMissing > 0 && (
            <Badge intent="warning">
              {item.mandatoryMissing} obrigatória(s) em falta
            </Badge>
          )}
        </div>
        <p className="text-sm text-ink">{item.why}</p>
        <div className="space-y-2">
          {item.factors.map((f) => (
            <FactorBar
              key={f.key}
              label={f.label}
              value={f.value}
              detail={f.detail}
            />
          ))}
        </div>
        {item.gaps.length > 0 && (
          <p className="text-xs text-ink-muted">
            <strong className="text-ink">A desenvolver:</strong>{' '}
            {item.gaps
              .map((g) => `${g.name} (${g.level}/${g.requiredLevel})`)
              .join('; ')}
          </p>
        )}
        <DecisionButtons
          suggestionId={suggestionId}
          userId={item.userId}
          decision={item.decision}
          reason={item.reason}
        />
      </CardBody>
    </Card>
  );
}

function CompareTable({ data }: { data: TalentCompareResult }) {
  return (
    <Card>
      <CardBody className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Comparação lado a lado</caption>
          <thead>
            <tr className="border-b border-border text-xs text-ink-muted">
              <th className="py-2 pr-3 font-semibold">Critério</th>
              {data.people.map((p) => (
                <th key={p.userId} className="px-3 py-2 font-semibold">
                  {p.fullName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-border">
              <td className="py-2 pr-3 font-semibold text-ink">Aderência</td>
              {data.people.map((p) => (
                <td key={p.userId} className="px-3 py-2 text-ink">
                  {p.fit}% · {BAND_LABEL[p.band]}
                </td>
              ))}
            </tr>
            {data.criteria.map((c) => (
              <tr key={c.skillId} className="border-b border-border">
                <td className="py-2 pr-3 text-ink">
                  {c.name}{' '}
                  <span className="text-xs text-ink-muted">
                    (pede nível {c.requiredLevel}
                    {c.mandatory ? ', obrigatória' : ''})
                  </span>
                </td>
                {c.levels.map((l) => (
                  <td
                    key={l.userId}
                    className={`px-3 py-2 ${
                      l.level >= c.requiredLevel
                        ? 'font-semibold text-success-ink'
                        : 'text-ink-muted'
                    }`}
                  >
                    {l.level || '—'}
                  </td>
                ))}
              </tr>
            ))}
            {(
              ['PERFORMANCE', 'TRAINING', 'INTEREST', 'EXPERIENCE'] as const
            ).map((k) => (
              <tr key={k} className="border-b border-border">
                <td className="py-2 pr-3 text-ink">
                  {data.people[0]?.factors.find((f) => f.key === k)?.label}
                </td>
                {data.people.map((p) => {
                  const f = p.factors.find((x) => x.key === k);
                  return (
                    <td
                      key={p.userId}
                      className="px-3 py-2 text-ink-muted"
                      title={f?.detail}
                    >
                      {f?.value == null ? 'sem dados' : `${f.value}%`}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </CardBody>
    </Card>
  );
}

// ─── Talento oculto ──────────────────────────────────────────────────────

function HiddenPane() {
  const hidden = useTalentHidden(null, true);
  return (
    <QueryBoundary
      query={hidden}
      errorTitle="Não foi possível procurar talento oculto"
    >
      {(r) =>
        !r.ok ? (
          <AlertCard
            variant="danger"
            title={BLOCK_LABELS[r.status] ?? 'Não foi possível procurar'}
            message={r.message}
          />
        ) : r.items.length === 0 ? (
          <EmptyState
            icon={Eye}
            title="Sem talento oculto identificado"
            description={`Analisadas ${r.evaluated} pessoas com função conhecida. Só entram quem aceitou ser considerado e tem a função actual registada no plano de carreira.`}
          />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-ink-muted">
              Pessoas com competências fortes que a função actual não exige, mas
              que outras funções pedem. Ponto de partida para uma conversa, não
              uma classificação.
            </p>
            <div className="grid gap-4 lg:grid-cols-2">
              {r.items.map((p) => (
                <Card key={p.userId}>
                  <CardBody className="space-y-2">
                    <PersonHeader
                      name={p.fullName}
                      position={p.position}
                      department={p.department}
                    />
                    <p className="text-xs text-ink-muted">
                      <strong className="text-ink">
                        Competências não usadas na função:
                      </strong>{' '}
                      {p.unusedSkills
                        .map((s) => `${s.name} (nível ${s.level})`)
                        .join('; ')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {p.roles.map((ro) => (
                        <Badge key={ro.roleId} intent="info">
                          {ro.name} · {ro.coverage}%
                        </Badge>
                      ))}
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          </div>
        )
      }
    </QueryBoundary>
  );
}

// ─── Grupos de talento ───────────────────────────────────────────────────

function PoolsPane({ targets }: { targets: TalentTargets }) {
  const toast = useToast();
  const pool = useTalentPool();
  const [purpose, setPurpose] = useState<TalentPoolPurpose>('MENTORING');
  const [skillIds, setSkillIds] = useState<number[]>([]);
  const [minLevel, setMinLevel] = useState(3);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [current, setCurrent] = useState<{
    id: string;
    payload: TalentPoolPayload;
  } | null>(null);
  const detail = useTalentSuggestion(current?.id ?? null);
  const live =
    detail.data?.kind === 'talent_pool'
      ? (detail.data.payload as TalentPoolPayload)
      : (current?.payload ?? null);

  const build = () => {
    setNotice(null);
    pool.mutate(
      { purpose, skillIds, minLevel },
      {
        onSuccess: (r) => {
          if (!r.ok) {
            setNotice({
              variant: 'danger',
              title: BLOCK_LABELS[r.status] ?? 'Não foi possível sugerir',
              message: r.message,
            });
          } else if (r.insufficientData) {
            setCurrent(null);
            setNotice({
              variant: 'warning',
              title: 'Sem pessoas para este grupo',
              message: r.reason,
            });
          } else {
            setCurrent({ id: r.suggestionId, payload: r.payload });
            toast({ title: 'Grupo sugerido', intent: 'success' });
          }
        },
      },
    );
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardBody className="space-y-3">
          <h2 className="font-display text-base font-semibold text-ink">
            Quem sugerir para…
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            <NativeSelect
              aria-label="Finalidade do grupo"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as TalentPoolPurpose)}
            >
              {(Object.keys(PURPOSE_LABEL) as TalentPoolPurpose[]).map((p) => (
                <option key={p} value={p}>
                  {PURPOSE_LABEL[p]}
                </option>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Nível de referência"
              value={minLevel}
              onChange={(e) => setMinLevel(Number(e.target.value))}
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  Nível de referência {l}
                </option>
              ))}
            </NativeSelect>
          </div>
          <SkillPicker
            skills={targets.skills}
            value={skillIds}
            onChange={setSkillIds}
          />
          <Button
            onClick={build}
            disabled={skillIds.length === 0 || pool.isPending}
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            {pool.isPending ? 'A procurar…' : 'Sugerir grupo'}
          </Button>
        </CardBody>
      </Card>

      {notice && (
        <AlertCard
          variant={notice.variant}
          title={notice.title}
          message={notice.message}
        />
      )}

      {live && current && (
        <section className="space-y-3" aria-label="Grupo sugerido">
          <div className="flex flex-wrap items-center gap-2">
            <AiBadge />
            <h3 className="font-display text-base font-semibold text-ink">
              {PURPOSE_LABEL[live.purpose]}: {live.skills.join(', ')}
            </h3>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            {live.items.map((p) => (
              <Card key={p.userId}>
                <CardBody className="space-y-2">
                  <PersonHeader
                    name={p.fullName}
                    position={p.position}
                    department={p.department}
                  />
                  <p className="text-sm text-ink">{p.reason}</p>
                  <p className="text-xs text-ink-muted">
                    {p.metric.label}: {Math.round(p.metric.value)}
                  </p>
                  <DecisionButtons
                    suggestionId={current.id}
                    userId={p.userId}
                    decision={p.decision}
                  />
                </CardBody>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ─── Pesquisa por perfil ─────────────────────────────────────────────────

function SearchPane() {
  const [skill, setSkill] = useState('');
  const [query, setQuery] = useState('');
  const [minLevel, setMinLevel] = useState<number | null>(null);
  const [availableOnly, setAvailableOnly] = useState(false);
  const result = useTalentSearch(
    query,
    minLevel,
    availableOnly,
    query.length >= 2,
  );

  return (
    <div className="space-y-5">
      <Card>
        <CardBody className="space-y-3">
          <h2 className="font-display text-base font-semibold text-ink">
            Quem tem competências em…?
          </h2>
          <form
            className="grid gap-3 md:grid-cols-[1fr_auto_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(skill.trim());
            }}
          >
            <Input
              value={skill}
              onChange={(e) => setSkill(e.target.value.slice(0, 80))}
              placeholder="Ex.: Excel, gestão de projectos…"
              aria-label="Competência a pesquisar"
            />
            <NativeSelect
              aria-label="Nível mínimo"
              value={minLevel ?? ''}
              onChange={(e) =>
                setMinLevel(e.target.value ? Number(e.target.value) : null)
              }
            >
              <option value="">Qualquer nível</option>
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  Nível {l} ou mais
                </option>
              ))}
            </NativeSelect>
            <Button type="submit" disabled={skill.trim().length < 2}>
              <Search className="h-4 w-4" aria-hidden />
              Pesquisar
            </Button>
          </form>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
            />
            Só quem declarou abertura a mobilidade
          </label>
        </CardBody>
      </Card>

      {query.length >= 2 &&
        (result.isLoading ? (
          <Skeleton />
        ) : result.data ? (
          result.data.people.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Ninguém encontrado"
              description={
                result.data.skills.length === 0
                  ? 'Esta competência não existe no catálogo.'
                  : 'Nenhuma pessoa elegível tem esta competência com os filtros escolhidos.'
              }
            />
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {result.data.people.map((p) => (
                <Card key={p.userId}>
                  <CardBody className="space-y-2">
                    <PersonHeader
                      name={p.fullName}
                      position={p.position}
                      department={p.department}
                    />
                    <div className="flex flex-wrap gap-2">
                      {p.skills.map((s) => (
                        <Badge key={s.name} intent="info">
                          {s.name} · nível {s.level}
                          {s.validated ? ' ✓' : ''}
                        </Badge>
                      ))}
                      {p.availableForMobility && (
                        <Badge intent="success">Aberto a mobilidade</Badge>
                      )}
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )
        ) : null)}
    </div>
  );
}

// ─── Enviesamento ────────────────────────────────────────────────────────

function BiasPane({ canGenerate }: { canGenerate: boolean }) {
  const toast = useToast();
  const reports = useTalentBiasReports(true);
  const generate = useTalentBiasGenerate();
  return (
    <div className="space-y-4">
      <AlertCard
        variant="info"
        title="Medição agregada para monitorização"
        message="Idade, género e departamento nunca entram no cálculo da aderência. Um grupo assinalado pede revisão humana do processo, não é uma conclusão."
      />
      {canGenerate && (
        <Button
          onClick={() =>
            generate.mutate(undefined, {
              onSuccess: () =>
                toast({ title: 'Relatório gerado', intent: 'success' }),
            })
          }
          disabled={generate.isPending}
        >
          <Scale className="h-4 w-4" aria-hidden />
          {generate.isPending ? 'A gerar…' : 'Gerar relatório'}
        </Button>
      )}
      <QueryBoundary
        query={reports}
        errorTitle="Não foi possível carregar os relatórios"
      >
        {(r) =>
          r.items.length === 0 ? (
            <EmptyState
              icon={Scale}
              title="Ainda não há relatórios"
              description="O relatório compara, por grupo, quantas pessoas chegaram às listas de candidatos."
            />
          ) : (
            <div className="space-y-4">
              {r.items.map((rep) => (
                <Card key={rep.id}>
                  <CardBody className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-sm font-semibold text-ink">
                        {new Date(rep.createdAt).toLocaleDateString('pt-PT')}
                      </h3>
                      <Badge intent={rep.flagged ? 'warning' : 'success'}>
                        {rep.flagged
                          ? `${rep.flagged} grupo(s) assinalado(s)`
                          : 'Sem desvios'}
                      </Badge>
                      {rep.findings.suppressedGroups > 0 && (
                        <span className="text-xs text-ink-muted">
                          {rep.findings.suppressedGroups} grupo(s) pequeno(s)
                          ocultado(s)
                        </span>
                      )}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-border text-ink-muted">
                            <th className="py-1.5 pr-3">Dimensão</th>
                            <th className="px-3 py-1.5">Grupo</th>
                            <th className="px-3 py-1.5">Pessoas</th>
                            <th className="px-3 py-1.5">Taxa</th>
                            <th className="px-3 py-1.5">Razão</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rep.findings.findings.map((f) => (
                            <tr
                              key={`${f.stage}-${f.group}`}
                              className="border-b border-border"
                            >
                              <td className="py-1.5 pr-3">
                                {BIAS_STAGE_LABEL[f.stage] ?? f.stage}
                              </td>
                              <td className="px-3 py-1.5">{f.group}</td>
                              <td className="px-3 py-1.5">{f.total}</td>
                              <td className="px-3 py-1.5">
                                {Math.round(f.rate * 100)}%
                              </td>
                              <td
                                className={`px-3 py-1.5 ${
                                  f.flagged
                                    ? 'font-semibold text-warning-ink'
                                    : ''
                                }`}
                              >
                                {f.impactRatio}
                                {f.flagged ? ' ⚠' : ''}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )
        }
      </QueryBoundary>
    </div>
  );
}
