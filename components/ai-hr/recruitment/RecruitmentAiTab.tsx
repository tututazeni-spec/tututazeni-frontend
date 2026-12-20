// components/ai-hr/recruitment/RecruitmentAiTab.tsx
// 16.2 AI Recruitment: governação da triagem de CV (KPIs, concordância do recrutador e relatório
// de enviesamento agregado), redacção assistida (vaga, perguntas, grelha, mensagens, resumo de
// entrevista) e organização (duplicados, etiquetas, agrupamento e sugestão de etapa). A IA nunca
// aprova, rejeita nem move candidatos: cada texto é uma sugestão que o recrutador aceita ou rejeita.

'use client';

import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Files,
  MessageSquare,
  Scale,
  ShieldAlert,
  UserSearch,
  Users,
  X,
} from 'lucide-react';
import {
  useDecideSuggestion,
  useGenerateBiasReport,
  useRecruitmentDuplicates,
  useRecruitmentGenerate,
  useRecruitmentInterviewSummary,
  useRecruitmentMessageDraft,
  useRecruitmentOrganization,
  useRecruitmentOverview,
  useSetRecruitmentEnabled,
} from '@/hooks/useAiHr';
import { useInterviews, useVacancies } from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Select } from '@/components/ui/Select';
import { AiBadge } from '../core/AiBadge';
import {
  BIAS_DIMENSION_LABELS,
  BLOCK_LABELS,
  GENERATE_KIND_OPTIONS,
  MESSAGE_PURPOSE_OPTIONS,
  STAGE_HINT_LABELS,
} from '../constants';
import type {
  BiasReportView,
  OrganizationItem,
  RecruitmentGenerateKind,
  RecruitmentKpis,
  RecruitmentMessagePurpose,
  RecruitmentSuggestionView,
} from '../types';

type Section = 'governance' | 'write' | 'applications' | 'duplicates';

const SECTIONS_ALL = [
  { value: 'governance', label: 'Governação' },
  { value: 'write', label: 'Redigir' },
  { value: 'applications', label: 'Candidaturas' },
  { value: 'duplicates', label: 'Duplicados' },
] as const;

const HINT_INTENT: Record<string, 'success' | 'warning' | 'neutral' | 'info'> =
  {
    ADVANCE_REVIEW: 'success',
    REVIEW: 'info',
    LOW_FIT_REVIEW: 'warning',
    NO_SCORE: 'neutral',
  };

export function RecruitmentAiTab() {
  const overview = useRecruitmentOverview();
  const [section, setSection] = useState<Section>('governance');
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar a IA de recrutamento"
    >
      {(o) => (
        <div className="space-y-5">
          <AlertCard
            variant="info"
            title="A IA apoia, o recrutador decide"
            message={o.disclaimer}
          />
          {o.killSwitch ? (
            <AlertCard
              variant="danger"
              title="IA desactivada pelo administrador"
              message="A triagem e a redacção por IA voltam quando o administrador desligar o interruptor de emergência."
            />
          ) : (
            !o.enabled && <Activation canUse={o.canUse} />
          )}

          <PeriodPills<Section>
            label="Secção"
            value={section}
            onChange={setSection}
            options={
              o.readOnly
                ? SECTIONS_ALL.filter((s) => s.value === 'governance')
                : SECTIONS_ALL
            }
          />

          {section === 'governance' && (
            <Governance
              kpis={o.kpis}
              last={o.lastBiasReport}
              minGroup={o.minGroupSize}
              canUse={o.canUse && o.enabled}
              notice={o.candidateNotice}
            />
          )}
          {section === 'write' && o.canUse && <Writer active={o.enabled} />}
          {section === 'applications' && o.canUse && (
            <Applications active={o.enabled} />
          )}
          {section === 'duplicates' && o.canUse && <Duplicates />}
        </div>
      )}
    </QueryBoundary>
  );
}

// ─── Activação ───────────────────────────────────────────────────────────

function Activation({ canUse }: { canUse: boolean }) {
  const toast = useToast();
  const enable = useSetRecruitmentEnabled();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <AlertCard
        variant="info"
        title="IA de recrutamento ainda não activa"
        message={
          canUse
            ? 'Enquanto estiver desligada, a triagem de CV por IA não corre. Active-a quando tiver lido o aviso de impacto.'
            : 'Peça ao administrador ou ao RH para a activar.'
        }
        actionLabel={canUse ? 'Activar' : undefined}
        onAction={canUse ? () => setConfirm(true) : undefined}
      />
      {confirm && (
        <ConfirmDialog
          title="Activar a IA de recrutamento?"
          message="O texto dos currículos (sem contactos, nome nem atributos protegidos) e os requisitos das vagas são enviados ao fornecedor de IA configurado, com marcadores no lugar de dados pessoais. A IA só sugere; nunca aprova, rejeita nem move candidatos. Os candidatos passam a ver um aviso no portal e podem pedir revisão humana. Tudo fica registado em auditoria."
          confirmLabel="Activar"
          onCancel={() => setConfirm(false)}
          onConfirm={() =>
            enable.mutate(true, {
              onSuccess: () => {
                setConfirm(false);
                toast({
                  title: 'IA de recrutamento activa',
                  intent: 'success',
                });
              },
            })
          }
        />
      )}
    </>
  );
}

// ─── Governação ──────────────────────────────────────────────────────────

function Governance({
  kpis,
  last,
  minGroup,
  canUse,
  notice,
}: {
  kpis: RecruitmentKpis;
  last: BiasReportView | null;
  minGroup: number;
  canUse: boolean;
  notice: string;
}) {
  const toast = useToast();
  const gen = useGenerateBiasReport();
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard
          icon={Files}
          label="Currículos analisados"
          value={kpis.processed}
          sub={`Últimos ${kpis.windowDays} dias · ${kpis.failed} falhados`}
        />
        <KpiCard
          icon={ClipboardCheck}
          label="Concordância do recrutador"
          value={kpis.agreementPct === null ? '—' : `${kpis.agreementPct}%`}
          sub={`${kpis.overridden} pontuações corrigidas`}
        />
        <KpiCard
          icon={Scale}
          label="Desvio médio nas correcções"
          value={kpis.avgScoreGap === null ? '—' : `${kpis.avgScoreGap} pts`}
          sub="Entre a IA e o recrutador"
        />
        <KpiCard
          icon={Clock}
          label="Tempo de triagem poupado"
          value={`${kpis.estimatedMinutesSaved} min`}
          sub="Estimativa por currículo"
        />
      </div>

      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                <ShieldAlert className="h-5 w-5 text-brand" aria-hidden />
                Relatório de enviesamento
              </h2>
              <p className="text-sm text-ink-muted">
                Medição agregada por faixa etária e nacionalidade, só para
                monitorização: estes dados nunca entram na pontuação. Grupos com
                menos de {minGroup} pessoas não são mostrados.
              </p>
            </div>
            {canUse && (
              <Button
                disabled={gen.isPending}
                onClick={() =>
                  gen.mutate(undefined, {
                    onSuccess: () =>
                      toast({ title: 'Relatório gerado', intent: 'success' }),
                  })
                }
              >
                {gen.isPending ? 'A calcular…' : 'Gerar relatório'}
              </Button>
            )}
          </div>
          {last ? (
            <BiasView report={last} />
          ) : (
            <p className="text-sm text-ink-muted">
              Ainda não há relatórios. Gere o primeiro quando houver currículos
              analisados.
            </p>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-2">
          <h2 className="font-display text-base font-semibold text-ink">
            Aviso mostrado aos candidatos
          </h2>
          <p className="text-sm text-ink-muted">
            Aparece na área do candidato quando a IA está activa, com a
            possibilidade de pedir revisão humana (o pedido chega ao RH).
          </p>
          <blockquote className="rounded-card border border-border bg-surface-sunken p-3 text-sm text-ink">
            {notice}
          </blockquote>
        </CardBody>
      </Card>
    </div>
  );
}

function BiasView({ report }: { report: BiasReportView }) {
  const f = report.findings;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-ink-muted">
          Gerado em {new Date(report.createdAt).toLocaleDateString('pt-PT')} ·{' '}
          {f.total} candidaturas
        </span>
        {report.flagged > 0 ? (
          <Badge intent="warning" dot={false}>
            {report.flagged} grupo(s) a rever
          </Badge>
        ) : (
          <Badge intent="success" dot={false}>
            Sem desvios assinalados
          </Badge>
        )}
      </div>
      {f.groups.length === 0 ? (
        <p className="text-sm text-ink-muted">
          Sem grupos suficientemente grandes para medir
          {f.suppressedGroups ? ` (${f.suppressedGroups} suprimidos)` : ''}.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-ink-muted">
              <tr>
                <th className="py-1.5 pr-3">Dimensão</th>
                <th className="py-1.5 pr-3">Grupo</th>
                <th className="py-1.5 pr-3">Candidaturas</th>
                <th className="py-1.5 pr-3">Pontuação média</th>
                <th className="py-1.5 pr-3">Avançaram</th>
                <th className="py-1.5">Rácio</th>
              </tr>
            </thead>
            <tbody>
              {f.groups.map((g) => (
                <tr
                  key={`${g.dimension}-${g.group}`}
                  className="border-t border-border"
                >
                  <td className="py-1.5 pr-3 text-ink-muted">
                    {BIAS_DIMENSION_LABELS[g.dimension] ?? g.dimension}
                  </td>
                  <td className="py-1.5 pr-3 text-ink">{g.group}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{g.n}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{g.avgScore}</td>
                  <td className="py-1.5 pr-3 tabular-nums">
                    {Math.round(g.advanceRate * 100)}%
                  </td>
                  <td className="py-1.5">
                    {g.flagged ? (
                      <Badge intent="warning" dot={false}>
                        {g.ratio} · rever
                      </Badge>
                    ) : (
                      <span className="tabular-nums text-ink-muted">
                        {g.ratio ?? '—'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {f.stages.length > 0 && (
        <div>
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Por etapa
          </h3>
          <ul className="space-y-1 text-sm">
            {f.stages.map((s) => (
              <li key={s.stage} className="flex justify-between gap-2">
                <span className="text-ink">{s.stage}</span>
                <span className="tabular-nums text-ink-muted">
                  {s.n} · média {s.avgScore} ·{' '}
                  {Math.round(s.overrideRate * 100)}% corrigidas
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-ink-muted">
        Um grupo assinalado (taxa de avanço abaixo de 80 % da do melhor grupo)
        pede revisão humana do processo; não é uma conclusão sobre ninguém.
      </p>
    </div>
  );
}

// ─── Sugestão gerada ─────────────────────────────────────────────────────

function SuggestionPanel({
  s,
  onDone,
}: {
  s: RecruitmentSuggestionView;
  onDone: () => void;
}) {
  const toast = useToast();
  const decide = useDecideSuggestion();
  const p = s.payload as {
    summary?: string | null;
    items?: { title: string; text: string; hint?: string }[];
    subject?: string;
    body?: string;
    strengths?: string[];
    concerns?: string[];
    followUps?: string[];
  };
  const plain = [
    p.subject,
    p.body,
    p.summary,
    ...(p.items ?? []).map(
      (i) => `${i.title}\n${i.text}${i.hint ? `\n(${i.hint})` : ''}`,
    ),
    ...(p.strengths ? ['Pontos fortes:', ...p.strengths] : []),
    ...(p.concerns ? ['Reservas:', ...p.concerns] : []),
    ...(p.followUps ? ['A esclarecer:', ...p.followUps] : []),
  ]
    .filter(Boolean)
    .join('\n\n');

  return (
    <Card>
      <CardBody className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <AiBadge />
          <h3 className="font-display text-base font-semibold text-ink">
            {s.title}
          </h3>
        </div>
        {p.subject && (
          <p className="text-sm text-ink">
            <strong>Assunto:</strong> {p.subject}
          </p>
        )}
        {p.body && (
          <p className="whitespace-pre-wrap text-sm text-ink">{p.body}</p>
        )}
        {p.summary && <p className="text-sm text-ink">{p.summary}</p>}
        {p.items && (
          <ul className="space-y-2">
            {p.items.map((i, n) => (
              <li key={n} className="text-sm">
                <p className="font-medium text-ink">{i.title}</p>
                <p className="whitespace-pre-wrap text-ink">{i.text}</p>
                {i.hint && <p className="text-xs text-ink-muted">{i.hint}</p>}
              </li>
            ))}
          </ul>
        )}
        {(['strengths', 'concerns', 'followUps'] as const).map((k) => {
          const list = p[k];
          if (!list || list.length === 0) return null;
          const title =
            k === 'strengths'
              ? 'Pontos fortes'
              : k === 'concerns'
                ? 'Reservas'
                : 'A esclarecer';
          return (
            <div key={k}>
              <h4 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                {title}
              </h4>
              <ul className="list-disc pl-5 text-sm text-ink">
                {list.map((t, n) => (
                  <li key={n}>{t}</li>
                ))}
              </ul>
            </div>
          );
        })}
        <p className="text-xs text-ink-muted">
          <span className="font-semibold">Porquê: </span>
          {s.rationale}
          {s.limitations ? ` · ${s.limitations}` : ''}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={decide.isPending}
            onClick={() =>
              decide.mutate(
                { id: s.id, decision: 'accept' },
                {
                  onSuccess: () => {
                    toast({ title: 'Sugestão aceite', intent: 'success' });
                    onDone();
                  },
                },
              )
            }
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            Aceitar
          </Button>
          <Button
            size="sm"
            intent="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(plain);
              toast({ title: 'Copiado', intent: 'success' });
            }}
          >
            <Copy className="h-4 w-4" aria-hidden />
            Copiar texto
          </Button>
          <Button
            size="sm"
            intent="ghost"
            disabled={decide.isPending}
            onClick={() =>
              decide.mutate(
                { id: s.id, decision: 'reject' },
                { onSuccess: onDone },
              )
            }
          >
            <X className="h-4 w-4" aria-hidden />
            Rejeitar
          </Button>
        </div>
        <p className="text-[11px] text-ink-muted">
          Aceitar regista a decisão; nada é publicado nem enviado
          automaticamente.
        </p>
      </CardBody>
    </Card>
  );
}

function useVacancyOptions() {
  const q = useVacancies({ page: 1, limit: 100 });
  const items = useMemo(
    () =>
      (q.data?.data ?? []).map((v) => ({
        value: v.id,
        label: `${v.title} (${v.code})`,
      })),
    [q.data],
  );
  return { items, loading: q.isLoading };
}

// ─── Redigir ─────────────────────────────────────────────────────────────

function Writer({ active }: { active: boolean }) {
  const { items, loading } = useVacancyOptions();
  const gen = useRecruitmentGenerate();
  const [vacancyId, setVacancyId] = useState('');
  const [kind, setKind] = useState<RecruitmentGenerateKind>(
    'INTERVIEW_QUESTIONS',
  );
  const [result, setResult] = useState<RecruitmentSuggestionView | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="space-y-4">
          <h2 className="font-display text-base font-semibold text-ink">
            Redigir a partir de uma vaga
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Vaga"
              placeholder="Escolha a vaga"
              items={items}
              value={vacancyId}
              onValueChange={setVacancyId}
              disabled={loading}
            />
            <Select
              label="O que redigir"
              items={[...GENERATE_KIND_OPTIONS]}
              value={kind}
              onValueChange={(v) => setKind(v as RecruitmentGenerateKind)}
            />
          </div>
          <Button
            disabled={!active || !vacancyId || gen.isPending}
            onClick={() => {
              setResult(null);
              setFailure(null);
              gen.mutate(
                { kind, vacancyId },
                {
                  onSuccess: (r) =>
                    r.ok
                      ? setResult(r.suggestion)
                      : setFailure(BLOCK_LABELS[r.status] ?? r.message),
                },
              );
            }}
          >
            {gen.isPending ? 'A redigir…' : 'Redigir'}
          </Button>
          {!active && (
            <p className="text-xs text-ink-muted">
              Active a IA de recrutamento para redigir.
            </p>
          )}
        </CardBody>
      </Card>
      {failure && (
        <AlertCard
          variant="warning"
          title="Não foi possível redigir"
          message="Tente novamente daqui a pouco."
          detail={failure}
        />
      )}
      {result && <SuggestionPanel s={result} onDone={() => setResult(null)} />}
    </div>
  );
}

// ─── Candidaturas ────────────────────────────────────────────────────────

function Applications({ active }: { active: boolean }) {
  const { items, loading } = useVacancyOptions();
  const [vacancyId, setVacancyId] = useState('');
  const org = useRecruitmentOrganization(vacancyId || null);
  const [selected, setSelected] = useState<OrganizationItem | null>(null);
  const [result, setResult] = useState<RecruitmentSuggestionView | null>(null);
  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="space-y-3">
          <h2 className="font-display text-base font-semibold text-ink">
            Organizar candidaturas de uma vaga
          </h2>
          <Select
            label="Vaga"
            placeholder="Escolha a vaga"
            items={items}
            value={vacancyId}
            onValueChange={(v) => {
              setVacancyId(v);
              setSelected(null);
              setResult(null);
            }}
            disabled={loading}
          />
        </CardBody>
      </Card>

      {vacancyId && (
        <QueryBoundary
          query={org}
          errorTitle="Não foi possível carregar as candidaturas"
        >
          {(d) =>
            d.items.length === 0 ? (
              <EmptyState
                icon={Users}
                title="Sem candidaturas activas"
                description="Esta vaga ainda não tem candidaturas em curso."
              />
            ) : (
              <>
                <ul className="space-y-2">
                  {d.items.map((i) => (
                    <li key={i.applicationId}>
                      <Card>
                        <CardBody className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <p className="font-medium text-ink">
                              {i.candidate.fullName}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              <Badge intent={HINT_INTENT[i.hint]} dot={false}>
                                {STAGE_HINT_LABELS[i.hint]}
                                {i.score !== null ? ` · ${i.score}` : ''}
                              </Badge>
                              {i.stage && (
                                <Badge intent="neutral" dot={false}>
                                  {i.stage}
                                </Badge>
                              )}
                              {i.suggestedStage && (
                                <Badge intent="info" dot={false}>
                                  Considerar: {i.suggestedStage}
                                </Badge>
                              )}
                              {i.tags.map((t) => (
                                <Badge key={t} intent="neutral" dot={false}>
                                  {t}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            intent="secondary"
                            disabled={!active}
                            onClick={() => {
                              setSelected(i);
                              setResult(null);
                            }}
                          >
                            <MessageSquare className="h-4 w-4" aria-hidden />
                            Mensagem / entrevista
                          </Button>
                        </CardBody>
                      </Card>
                    </li>
                  ))}
                </ul>
                {d.groups.length > 0 && (
                  <Card>
                    <CardBody className="space-y-1">
                      <h3 className="text-sm font-semibold text-ink">
                        Candidaturas com perfis parecidos
                      </h3>
                      {d.groups.map((g, n) => (
                        <p key={n} className="text-sm text-ink-muted">
                          {g
                            .map(
                              (id) =>
                                d.items.find((x) => x.applicationId === id)
                                  ?.candidate.fullName ?? '—',
                            )
                            .join(' · ')}
                        </p>
                      ))}
                    </CardBody>
                  </Card>
                )}
                <p className="text-xs text-ink-muted">{d.note}</p>
              </>
            )
          }
        </QueryBoundary>
      )}

      {selected && (
        <ApplicationTools
          item={selected}
          result={result}
          setResult={setResult}
          onClose={() => {
            setSelected(null);
            setResult(null);
          }}
        />
      )}
    </div>
  );
}

function ApplicationTools({
  item,
  result,
  setResult,
  onClose,
}: {
  item: OrganizationItem;
  result: RecruitmentSuggestionView | null;
  setResult: (r: RecruitmentSuggestionView | null) => void;
  onClose: () => void;
}) {
  const draft = useRecruitmentMessageDraft();
  const summary = useRecruitmentInterviewSummary();
  const interviews = useInterviews({
    page: 1,
    limit: 20,
    applicationId: item.applicationId,
  });
  const [purpose, setPurpose] =
    useState<RecruitmentMessagePurpose>('ACKNOWLEDGE');
  const [interviewId, setInterviewId] = useState('');
  const [failure, setFailure] = useState<string | null>(null);
  const handle = (r: { ok: boolean } & Record<string, unknown>) => {
    if (r.ok) setResult(r.suggestion as RecruitmentSuggestionView);
    else setFailure(String(BLOCK_LABELS[String(r.status)] ?? r.message));
  };
  return (
    <div className="space-y-4">
      <Card>
        <CardBody className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-ink">
              {item.candidate.fullName}
            </h3>
            <Button size="sm" intent="ghost" onClick={onClose}>
              Fechar
            </Button>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <Select
                label="Rascunho de mensagem"
                items={[...MESSAGE_PURPOSE_OPTIONS]}
                value={purpose}
                onValueChange={(v) =>
                  setPurpose(v as RecruitmentMessagePurpose)
                }
              />
              <Button
                size="sm"
                disabled={draft.isPending}
                onClick={() => {
                  setFailure(null);
                  setResult(null);
                  draft.mutate(
                    { applicationId: item.applicationId, purpose },
                    { onSuccess: (r) => handle(r) },
                  );
                }}
              >
                {draft.isPending ? 'A redigir…' : 'Redigir mensagem'}
              </Button>
            </div>
            <div className="space-y-2">
              <Select
                label="Resumir notas de uma entrevista"
                placeholder={
                  (interviews.data?.data.length ?? 0) === 0
                    ? 'Sem entrevistas'
                    : 'Escolha a entrevista'
                }
                items={(interviews.data?.data ?? []).map((i) => ({
                  value: i.id,
                  label: new Date(i.scheduledAt).toLocaleDateString('pt-PT'),
                }))}
                value={interviewId}
                onValueChange={setInterviewId}
              />
              <Button
                size="sm"
                disabled={!interviewId || summary.isPending}
                onClick={() => {
                  setFailure(null);
                  setResult(null);
                  summary.mutate(
                    { interviewId },
                    { onSuccess: (r) => handle(r) },
                  );
                }}
              >
                {summary.isPending ? 'A resumir…' : 'Resumir notas'}
              </Button>
            </div>
          </div>
          <p className="text-xs text-ink-muted">
            O rascunho é só texto para rever: não é enviado. O resumo usa apenas
            notas escritas e nunca recomenda contratar ou recusar.
          </p>
        </CardBody>
      </Card>
      {failure && (
        <AlertCard
          variant="warning"
          title="Não foi possível gerar"
          message="Tente novamente daqui a pouco."
          detail={failure}
        />
      )}
      {result && <SuggestionPanel s={result} onDone={() => setResult(null)} />}
    </div>
  );
}

// ─── Duplicados ──────────────────────────────────────────────────────────

function Duplicates() {
  const q = useRecruitmentDuplicates(true);
  return (
    <section className="space-y-3" aria-label="Candidatos duplicados">
      <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
        <UserSearch className="h-5 w-5 text-brand" aria-hidden />
        Possíveis candidatos duplicados
      </h2>
      <QueryBoundary
        query={q}
        errorTitle="Não foi possível procurar duplicados"
      >
        {(d) =>
          d.items.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="Sem duplicados à vista"
              description="Não há candidatos com o mesmo telefone ou o mesmo nome."
            />
          ) : (
            <>
              <ul className="space-y-2">
                {d.items.map((p, n) => (
                  <li key={n}>
                    <Card>
                      <CardBody className="space-y-1 text-sm">
                        <div className="flex flex-wrap gap-1.5">
                          {p.reasons.map((r) => (
                            <Badge key={r} intent="warning" dot={false}>
                              {r === 'PHONE' ? 'Mesmo telefone' : 'Mesmo nome'}
                            </Badge>
                          ))}
                        </div>
                        {[p.a, p.b].map((c) => (
                          <p key={c.id} className="text-ink">
                            {c.fullName}{' '}
                            <span className="text-ink-muted">
                              · {c.email}
                              {c.phone ? ` · ${c.phone}` : ''}
                            </span>
                          </p>
                        ))}
                      </CardBody>
                    </Card>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-ink-muted">{d.note}</p>
            </>
          )
        }
      </QueryBoundary>
    </section>
  );
}
