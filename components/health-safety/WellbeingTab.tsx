// components/health-safety/WellbeingTab.tsx
// Aba 10.8 — Bem-estar. Regras éticas: participação voluntária; nenhum dado individual de bem-estar
// ou saúde mental é visível ao gestor ou ao RH; inquéritos anónimos com resultados só agregados;
// pedidos de apoio confidenciais, lidos apenas pelo profissional de saúde.
'use client';

import { useState } from 'react';
import { Activity, HeartHandshake, Smile, Users } from 'lucide-react';
import { FormModal, optNum, optStr } from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  useCreateProgram,
  useCreateSupportRequest,
  useCreateSurvey,
  useHsProfile,
  useProgramAction,
  useProgramFeedback,
  useRespondSurvey,
  useSupportCounts,
  useSupportRequests,
  useSurveyAction,
  useSurveyResults,
  useSurveys,
  useUpdateSupportRequest,
  useWellbeingImpact,
  useWellbeingKpis,
  useWellbeingPrograms,
} from '@/hooks/useHealthSafety';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { WELLBEING_CATEGORY } from './constants';
import {
  errMsg,
  KpiGrid,
  ListCard,
  PagerFor,
  PrivacyNote,
  RowItem,
  SubTabs,
} from './HsParts';
import type { HsWellbeingCategory, WellbeingSurvey } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type View = 'PROGRAMS' | 'SURVEYS' | 'SUPPORT' | 'IMPACT';

const PROGRAM_FORM_STEPS = ['Programa', 'Descrição'] as const;

function ProgramForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateProgram();
  const [title, setTitle] = useState('');
  const [category, setCategory] =
    useState<HsWellbeingCategory>('PHYSICAL_ACTIVITY');
  const [starts, setStarts] = useState('');
  const [cap, setCap] = useState('');
  const [budget, setBudget] = useState('');
  const [campaign, setCampaign] = useState(false);
  const [desc, setDesc] = useState('');
  const [error, setError] = useState('');
  const stepper = useStepper(PROGRAM_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Novo programa de bem-estar"
      description="A participação dos colaboradores é sempre voluntária."
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!title.trim() || !starts)
          return setError('Indique título e data de início.');
        if (budget && !/^\d{1,12}(\.\d{1,2})?$/.test(budget))
          return setError('Orçamento inválido (ex.: 1500.00).');
        create.mutate(
          {
            title: title.trim(),
            category,
            startsAt: new Date(starts).toISOString(),
            description: optStr(desc),
            capacity: optNum(cap),
            budget: optStr(budget),
            isCampaign: campaign,
          },
          {
            onSuccess: () => {
              notify({ title: 'Programa criado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Título" htmlFor="wp-title">
            <Input
              id="wp-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </FormField>
          <FormField label="Categoria" htmlFor="wp-cat">
            <NativeSelect
              id="wp-cat"
              className="w-full"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as HsWellbeingCategory)
              }
            >
              {Object.entries(WELLBEING_CATEGORY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Início" htmlFor="wp-start">
            <Input
              id="wp-start"
              type="datetime-local"
              value={starts}
              onChange={(e) => setStarts(e.target.value)}
            />
          </FormField>
          <FormField label="Vagas" htmlFor="wp-cap">
            <Input
              id="wp-cap"
              type="number"
              min={1}
              value={cap}
              onChange={(e) => setCap(e.target.value)}
            />
          </FormField>
          <FormField label="Orçamento" htmlFor="wp-budget">
            <Input
              id="wp-budget"
              inputMode="decimal"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Descrição" htmlFor="wp-desc">
          <Textarea
            id="wp-desc"
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </FormField>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={campaign}
            onChange={(e) => setCampaign(e.target.checked)}
          />
          É uma campanha de saúde (vacinação, rastreio, semana temática)
        </label>
      </StepPanel>
    </FormModal>
  );
}

function SurveyForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateSurvey();
  const [title, setTitle] = useState('');
  const [questions, setQuestions] = useState('');
  const [scale, setScale] = useState('5');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Novo inquérito de bem-estar (anónimo)"
      description="Uma pergunta por linha. As respostas não ficam ligadas a quem as deu."
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        const lines = questions
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);
        if (!title.trim() || lines.length === 0)
          return setError('Indique título e pelo menos uma pergunta.');
        create.mutate(
          {
            title: title.trim(),
            questions: lines.map((text, i) => ({
              id: `q${i + 1}`,
              text,
              scaleMax: Number(scale),
            })),
          },
          {
            onSuccess: () => {
              notify({
                title: 'Inquérito criado em rascunho',
                intent: 'success',
              });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <FormField label="Título" htmlFor="sv-title">
        <Input
          id="sv-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </FormField>
      <FormField label="Escala (1 a …)" htmlFor="sv-scale">
        <NativeSelect
          id="sv-scale"
          className="w-full"
          value={scale}
          onChange={(e) => setScale(e.target.value)}
        >
          {[3, 4, 5, 7, 10].map((n) => (
            <option key={n} value={n}>
              1 a {n}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Perguntas" htmlFor="sv-q">
        <Textarea
          id="sv-q"
          rows={6}
          value={questions}
          onChange={(e) => setQuestions(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function RespondForm({
  survey,
  onClose,
}: {
  survey: WellbeingSurvey;
  onClose: () => void;
}) {
  const notify = useToast();
  const respond = useRespondSurvey();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  return (
    <FormModal
      title={survey.title}
      description="Anónimo: ninguém consegue ligar as suas respostas ao seu nome."
      onClose={onClose}
      pending={respond.isPending}
      error={error}
      submitLabel="Enviar"
      onSubmit={() => {
        if (Object.keys(answers).length === 0)
          return setError('Responda a pelo menos uma pergunta.');
        respond.mutate(
          { id: survey.id, answers },
          {
            onSuccess: () => {
              notify({
                title: 'Obrigado pela sua resposta',
                intent: 'success',
              });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível enviar.')),
          },
        );
      }}
    >
      {survey.questions.map((q) => (
        <FormField key={q.id} label={q.text} htmlFor={`ans-${q.id}`}>
          <NativeSelect
            id={`ans-${q.id}`}
            className="w-full"
            value={answers[q.id] ?? ''}
            onChange={(e) => {
              const v = Number(e.target.value);
              setAnswers((a) => {
                const n = { ...a };
                if (v) n[q.id] = v;
                else delete n[q.id];
                return n;
              });
            }}
          >
            <option value="">—</option>
            {Array.from({ length: q.scaleMax }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      ))}
    </FormModal>
  );
}

function ResultsModal({ id, onClose }: { id: string; onClose: () => void }) {
  const res = useSurveyResults(id);
  return (
    <FormModal
      title="Resultados agregados"
      onClose={onClose}
      onSubmit={onClose}
      readOnly
    >
      <QueryBoundary query={res}>
        {(r) =>
          !r.sufficient ? (
            <PrivacyNote>
              Só há {r.responses} resposta(s); os resultados aparecem a partir
              de {r.minGroupSize} para proteger o anonimato.
            </PrivacyNote>
          ) : (
            <div className="space-y-3">
              <p className="font-body text-sm text-ink">
                {r.responses} respostas · índice de bem-estar{' '}
                <strong>{r.index ?? '—'}</strong>/100
              </p>
              <ListCard>
                {r.questions.map((q) => (
                  <RowItem
                    key={q.id}
                    title={q.text}
                    right={<Badge>{q.score ?? '—'}</Badge>}
                  />
                ))}
              </ListCard>
              <ListCard>
                {r.byDepartment.map((d) => (
                  <RowItem
                    key={d.department}
                    title={d.department}
                    subtitle={`${d.responses} respostas`}
                    right={<Badge>{d.index ?? '—'}</Badge>}
                  />
                ))}
              </ListCard>
            </div>
          )
        }
      </QueryBoundary>
    </FormModal>
  );
}

export function WellbeingTab() {
  const notify = useToast();
  const profile = useHsProfile();
  const p = profile.data;
  const canManage = Boolean(p && (p.isAdmin || p.isTechnician));
  const canSee = Boolean(p && (p.isAdmin || p.isTechnician || p.isReader));
  const isDoctor = p?.isDoctor ?? false;
  const [view, setView] = useState<View>('PROGRAMS');
  const [page, setPage] = useState(1);
  const [dlg, setDlg] = useState<'program' | 'survey' | null>(null);
  const [answering, setAnswering] = useState<WellbeingSurvey | null>(null);
  const [resultsId, setResultsId] = useState<string | null>(null);
  const [support, setSupport] = useState('');
  const kpis = useWellbeingKpis(canSee);
  const programs = useWellbeingPrograms(page);
  const surveys = useSurveys();
  const impact = useWellbeingImpact(canSee && view === 'IMPACT');
  const counts = useSupportCounts(canManage || isDoctor);
  const requests = useSupportRequests(isDoctor && view === 'SUPPORT');
  const action = useProgramAction();
  const feedback = useProgramFeedback();
  const surveyAction = useSurveyAction();
  const createSupport = useCreateSupportRequest();
  const updateSupport = useUpdateSupportRequest();

  const views: { value: View; label: string }[] = [
    { value: 'PROGRAMS', label: 'Programas e campanhas' },
    { value: 'SURVEYS', label: 'Inquéritos' },
    { value: 'SUPPORT', label: 'Apoio psicológico' },
    ...(canSee ? [{ value: 'IMPACT' as View, label: 'Impacto' }] : []),
  ];
  const fail = (e: unknown) =>
    notify({
      title: errMsg(e, 'Não foi possível concluir.'),
      intent: 'danger',
    });

  return (
    <div className="space-y-5">
      <PrivacyNote>
        A participação é voluntária. Nenhum dado individual de bem-estar ou
        saúde mental é visível ao gestor ou ao RH; os resultados só aparecem
        agregados.
      </PrivacyNote>
      {canSee && (
        <QueryBoundary
          query={kpis}
          errorTitle="Não foi possível carregar os indicadores"
        >
          {(k) => (
            <KpiGrid>
              <KpiCard
                icon={Users}
                label="Taxa de participação"
                value={
                  k.participationPct === null ? '—' : `${k.participationPct}%`
                }
                intent="success"
              />
              <KpiCard
                icon={Smile}
                label="Índice de bem-estar"
                value={k.wellbeingIndex ?? '—'}
              />
              <KpiCard
                icon={Activity}
                label="Programas ativos"
                value={k.programsActive}
              />
              <KpiCard
                icon={HeartHandshake}
                label="Satisfação (1–5)"
                value={k.satisfaction ?? '—'}
              />
            </KpiGrid>
          )}
        </QueryBoundary>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SubTabs
          label="Vista"
          options={views}
          value={view}
          onChange={(v) => {
            setView(v);
            setPage(1);
          }}
        />
        {canManage && (view === 'PROGRAMS' || view === 'SURVEYS') && (
          <Button
            size="sm"
            type="button"
            onClick={() => setDlg(view === 'PROGRAMS' ? 'program' : 'survey')}
          >
            {view === 'PROGRAMS' ? 'Novo programa' : 'Novo inquérito'}
          </Button>
        )}
      </div>

      {view === 'PROGRAMS' && (
        <QueryBoundary
          query={programs}
          errorTitle="Não foi possível carregar os programas"
        >
          {(res) =>
            res.data.length === 0 ? (
              <EmptyState
                icon={Activity}
                title="Sem programas"
                description="Os programas de bem-estar aparecem aqui."
              />
            ) : (
              <>
                <ListCard>
                  {res.data.map((g) => (
                    <RowItem
                      key={g.id}
                      title={`${g.title}${g.isCampaign ? ' · campanha' : ''}`}
                      subtitle={`${WELLBEING_CATEGORY[g.category]} · ${formatDate(g.startsAt)}${g.capacity ? ` · ${g.enrolled}/${g.capacity} vagas` : ` · ${g.enrolled} inscritos`}`}
                      right={
                        <>
                          {!g.myStatus || g.myStatus === 'CANCELLED' ? (
                            <Button
                              size="sm"
                              type="button"
                              onClick={() =>
                                action.mutate(
                                  { id: g.id, action: 'enroll' },
                                  {
                                    onSuccess: () =>
                                      notify({
                                        title: 'Inscrição feita',
                                        intent: 'success',
                                      }),
                                    onError: fail,
                                  },
                                )
                              }
                            >
                              Inscrever-me
                            </Button>
                          ) : g.myStatus === 'ENROLLED' ? (
                            <>
                              <Button
                                size="sm"
                                intent="secondary"
                                type="button"
                                onClick={() =>
                                  action.mutate(
                                    { id: g.id, action: 'check-in' },
                                    {
                                      onSuccess: () =>
                                        notify({
                                          title: 'Presença confirmada',
                                          intent: 'success',
                                        }),
                                      onError: fail,
                                    },
                                  )
                                }
                              >
                                Confirmar presença
                              </Button>
                              <Button
                                size="sm"
                                intent="ghost"
                                type="button"
                                onClick={() =>
                                  action.mutate(
                                    { id: g.id, action: 'cancel' },
                                    { onError: fail },
                                  )
                                }
                              >
                                Sair
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              intent="ghost"
                              type="button"
                              onClick={() =>
                                feedback.mutate(
                                  { id: g.id, score: 5 },
                                  {
                                    onSuccess: () =>
                                      notify({
                                        title: 'Obrigado pelo feedback',
                                        intent: 'success',
                                      }),
                                    onError: fail,
                                  },
                                )
                              }
                            >
                              Dar feedback (5★)
                            </Button>
                          )}
                          {canManage && g.isCampaign && (
                            <Button
                              size="sm"
                              intent="ghost"
                              type="button"
                              onClick={() =>
                                action.mutate(
                                  { id: g.id, action: 'announce' },
                                  {
                                    onSuccess: () =>
                                      notify({
                                        title: 'Campanha comunicada',
                                        intent: 'success',
                                      }),
                                    onError: fail,
                                  },
                                )
                              }
                            >
                              Comunicar
                            </Button>
                          )}
                        </>
                      }
                    />
                  ))}
                </ListCard>
                <PagerFor data={res} onPage={setPage} />
              </>
            )
          }
        </QueryBoundary>
      )}

      {view === 'SURVEYS' && (
        <QueryBoundary query={surveys}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState icon={Smile} title="Sem inquéritos" />
            ) : (
              <ListCard>
                {rows.map((s) => (
                  <RowItem
                    key={s.id}
                    title={s.title}
                    subtitle={
                      canSee ? `${s.responses ?? 0} respostas` : undefined
                    }
                    right={
                      <>
                        <Badge
                          intent={s.status === 'OPEN' ? 'success' : 'neutral'}
                        >
                          {s.status === 'OPEN'
                            ? 'Aberto'
                            : s.status === 'DRAFT'
                              ? 'Rascunho'
                              : 'Fechado'}
                        </Badge>
                        {s.status === 'OPEN' && !s.answered && (
                          <Button
                            size="sm"
                            type="button"
                            onClick={() => setAnswering(s)}
                          >
                            Responder
                          </Button>
                        )}
                        {s.answered && (
                          <Badge intent="success">Respondido</Badge>
                        )}
                        {canManage && s.status === 'DRAFT' && (
                          <Button
                            size="sm"
                            intent="secondary"
                            type="button"
                            onClick={() =>
                              surveyAction.mutate(
                                { id: s.id, action: 'open' },
                                { onError: fail },
                              )
                            }
                          >
                            Abrir
                          </Button>
                        )}
                        {canManage && s.status === 'OPEN' && (
                          <Button
                            size="sm"
                            intent="ghost"
                            type="button"
                            onClick={() =>
                              surveyAction.mutate(
                                { id: s.id, action: 'close' },
                                { onError: fail },
                              )
                            }
                          >
                            Fechar
                          </Button>
                        )}
                        {canSee && (
                          <Button
                            size="sm"
                            intent="ghost"
                            type="button"
                            onClick={() => setResultsId(s.id)}
                          >
                            Resultados
                          </Button>
                        )}
                      </>
                    }
                  />
                ))}
              </ListCard>
            )
          }
        </QueryBoundary>
      )}

      {view === 'SUPPORT' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="font-body text-sm text-ink">
              Pode pedir apoio de forma confidencial. Só o profissional de saúde
              designado lê o pedido; RH e chefias não.
            </p>
            <Textarea
              aria-label="Pedido de apoio"
              rows={3}
              value={support}
              onChange={(e) => setSupport(e.target.value)}
              placeholder="Escreva aqui, se quiser…"
            />
            <Button
              size="sm"
              type="button"
              loading={createSupport.isPending}
              onClick={() => {
                if (!support.trim()) return;
                createSupport.mutate(
                  { message: support.trim() },
                  {
                    onSuccess: () => {
                      setSupport('');
                      notify({
                        title: 'Pedido enviado em confidencialidade',
                        intent: 'success',
                      });
                    },
                    onError: fail,
                  },
                );
              }}
            >
              Pedir apoio
            </Button>
          </div>
          {counts.data && (canManage || isDoctor) && (
            <p className="font-body text-xs text-ink-muted">
              Pedidos em aberto: {counts.data.open} · em acompanhamento:{' '}
              {counts.data.inProgress}
            </p>
          )}
          {isDoctor && (
            <QueryBoundary query={requests}>
              {(rows) =>
                rows.length === 0 ? (
                  <p className="font-body text-sm text-ink-muted">
                    Sem pedidos pendentes.
                  </p>
                ) : (
                  <ListCard>
                    {rows.map((r) => (
                      <RowItem
                        key={r.id}
                        title={r.message ?? ''}
                        subtitle={`Colaborador #${r.userId} · ${formatDate(r.createdAt)}`}
                        right={
                          <>
                            <Button
                              size="sm"
                              intent="secondary"
                              type="button"
                              onClick={() =>
                                updateSupport.mutate(
                                  {
                                    id: r.id,
                                    status: 'IN_PROGRESS',
                                    assignToMe: true,
                                  },
                                  { onError: fail },
                                )
                              }
                            >
                              Assumir
                            </Button>
                            <Button
                              size="sm"
                              intent="ghost"
                              type="button"
                              onClick={() =>
                                updateSupport.mutate(
                                  { id: r.id, status: 'CLOSED' },
                                  { onError: fail },
                                )
                              }
                            >
                              Fechar
                            </Button>
                          </>
                        }
                      />
                    ))}
                  </ListCard>
                )
              }
            </QueryBoundary>
          )}
        </div>
      )}

      {view === 'IMPACT' && (
        <QueryBoundary query={impact}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                icon={Users}
                title="Sem dados suficientes"
                description="Os departamentos pequenos não são mostrados, para proteger a privacidade."
              />
            ) : (
              <ListCard>
                {rows.map((r) => (
                  <RowItem
                    key={r.department}
                    title={r.department}
                    subtitle={`${r.headcount} pessoas`}
                    right={
                      <>
                        <Badge intent="success">
                          Participação {r.participationPct}%
                        </Badge>
                        <Badge intent="warning">
                          {r.absenceDaysPerPerson} dias de ausência/pessoa
                        </Badge>
                      </>
                    }
                  />
                ))}
              </ListCard>
            )
          }
        </QueryBoundary>
      )}
      {dlg === 'program' && <ProgramForm onClose={() => setDlg(null)} />}
      {dlg === 'survey' && <SurveyForm onClose={() => setDlg(null)} />}
      {answering && (
        <RespondForm survey={answering} onClose={() => setAnswering(null)} />
      )}
      {resultsId && (
        <ResultsModal id={resultsId} onClose={() => setResultsId(null)} />
      )}
    </div>
  );
}
