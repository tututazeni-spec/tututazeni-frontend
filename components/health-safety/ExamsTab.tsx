// components/health-safety/ExamsTab.tsx
// Aba 10.2 — Exames médicos: agenda, exames devidos (por cargo/risco/periodicidade), resultado
// administrativo e catálogo. O motivo clínico nunca aparece; o resultado clínico é só do médico.
'use client';

import { useState } from 'react';
import {
  CalendarClock,
  CalendarDays,
  Download,
  Percent,
  TimerOff,
} from 'lucide-react';
import {
  FormModal,
  StatusPill,
  optNum,
  optStr,
} from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  downloadExamMap,
  downloadExamResultFile,
  useCompleteExam,
  useCreateExam,
  useCreateExamType,
  useDueExams,
  useExamAction,
  useExamKpis,
  useExams,
  useExamTypes,
  useHsProfile,
  useRescheduleExam,
} from '@/hooks/useHealthSafety';
import { formatDate, formatDateTime } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { EXAM_KIND, EXAM_STATUS, FITNESS } from './constants';
import { ExamCalendar } from './ExamCalendar';
import { FileAttach, type AttachedFile } from './FileAttach';
import {
  errMsg,
  KpiGrid,
  ListCard,
  PagerFor,
  PrivacyNote,
  RowItem,
  SubTabs,
  UserField,
  type DirectoryUser,
} from './HsParts';
import { EMPTY_RULE, RuleFields, type RuleValue } from './RuleFields';
import type { ExamRow, HsExamKind, HsFitness } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type View = 'SCHEDULED' | 'CALENDAR' | 'OVERDUE' | 'DONE' | 'DUE' | 'CATALOG';

const SCHEDULE_FORM_STEPS = ['Colaborador e exame', 'Local'] as const;

function ScheduleForm({
  preset,
  onClose,
}: {
  preset?: { user: DirectoryUser | null; examTypeId?: string };
  onClose: () => void;
}) {
  const notify = useToast();
  const types = useExamTypes();
  const create = useCreateExam();
  const [user, setUser] = useState<DirectoryUser | null>(preset?.user ?? null);
  const [typeId, setTypeId] = useState(preset?.examTypeId ?? '');
  const [when, setWhen] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (!user) return setError('Escolha o colaborador.');
    if (!typeId) return setError('Escolha o tipo de exame.');
    if (!when) return setError('Indique a data e hora.');
    create.mutate(
      {
        userId: user.id,
        examTypeId: typeId,
        scheduledAt: new Date(when).toISOString(),
        location: optStr(location),
      },
      {
        onSuccess: () => {
          notify({ title: 'Exame agendado', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e, 'Não foi possível agendar.')),
      },
    );
  };
  const validateStep = (s: number): string => {
    if (s === 0 && !user) return 'Escolha o colaborador.';
    if (s === 0 && !typeId) return 'Escolha o tipo de exame.';
    if (s === 0 && !when) return 'Indique a data e hora.';
    return '';
  };
  const stepper = useStepper(SCHEDULE_FORM_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Agendar exame"
      description="O colaborador e a chefia são avisados sem revelar o motivo clínico."
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      submitLabel="Agendar"
    >
      <StepPanel stepper={stepper} index={0}>
        <UserField
          label="Colaborador"
          htmlFor="ex-user"
          value={user}
          onChange={setUser}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Tipo de exame" htmlFor="ex-type">
            <NativeSelect
              id="ex-type"
              className="w-full"
              value={typeId}
              onChange={(e) => setTypeId(e.target.value)}
            >
              <option value="">Selecione…</option>
              {(types.data ?? [])
                .filter((t) => t.isActive)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </NativeSelect>
          </FormField>
          <FormField label="Data e hora" htmlFor="ex-when">
            <Input
              id="ex-when"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Local / prestador" htmlFor="ex-loc">
          <Input
            id="ex-loc"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

const COMPLETE_FORM_STEPS = ['Aptidão', 'Dados clínicos'] as const;

function CompleteForm({
  exam,
  onClose,
}: {
  exam: ExamRow;
  onClose: () => void;
}) {
  const notify = useToast();
  const complete = useCompleteExam();
  const [fitness, setFitness] = useState<HsFitness>('FIT');
  const [until, setUntil] = useState('');
  const [restr, setRestr] = useState('');
  const [clinical, setClinical] = useState('');
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    complete.mutate(
      {
        id: exam.id,
        fitness,
        validUntil: until ? new Date(until).toISOString() : undefined,
        genericRestrictions: optStr(restr),
        clinicalSummary: optStr(clinical),
        fileId: files[0]?.id,
      },
      {
        onSuccess: () => {
          notify({ title: 'Resultado registado', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e, 'Não foi possível registar.')),
      },
    );
  };
  const stepper = useStepper(COMPLETE_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Registar resultado"
      description={`${exam.fullName} · ${exam.examName}`}
      onClose={onClose}
      onSubmit={submit}
      pending={complete.isPending}
      error={error}
      submitLabel="Registar"
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Aptidão (visível a RH)" htmlFor="res-fit">
            <NativeSelect
              id="res-fit"
              className="w-full"
              value={fitness}
              onChange={(e) => setFitness(e.target.value as HsFitness)}
            >
              {Object.entries(FITNESS).map(([v, b]) => (
                <option key={v} value={v}>
                  {b.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Válido até"
            htmlFor="res-until"
            hint="Vazio: calcula pela periodicidade do tipo de exame."
          >
            <Input
              id="res-until"
              type="date"
              value={until}
              onChange={(e) => setUntil(e.target.value)}
            />
          </FormField>
        </div>
        <FormField
          label="Restrições funcionais (genéricas)"
          htmlFor="res-restr"
        >
          <Textarea
            id="res-restr"
            rows={2}
            value={restr}
            onChange={(e) => setRestr(e.target.value)}
          />
        </FormField>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField
          label="Resumo clínico (cifrado, só o médico lê)"
          htmlFor="res-clin"
        >
          <Textarea
            id="res-clin"
            rows={4}
            value={clinical}
            onChange={(e) => setClinical(e.target.value)}
          />
        </FormField>
        <FileAttach
          label="Anexo clínico (restrito ao médico)"
          purpose="HS_CLINICAL_ATTACHMENT"
          value={files}
          onChange={setFiles}
        />
      </StepPanel>
    </FormModal>
  );
}

function RescheduleForm({
  exam,
  onClose,
}: {
  exam: ExamRow;
  onClose: () => void;
}) {
  const notify = useToast();
  const re = useRescheduleExam();
  const [when, setWhen] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Reagendar exame"
      description={`${exam.fullName} · ${exam.examName}`}
      onClose={onClose}
      pending={re.isPending}
      error={error}
      submitLabel="Reagendar"
      onSubmit={() => {
        if (!when) return setError('Indique a nova data.');
        re.mutate(
          { id: exam.id, scheduledAt: new Date(when).toISOString() },
          {
            onSuccess: () => {
              notify({ title: 'Exame reagendado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível reagendar.')),
          },
        );
      }}
    >
      <FormField label="Nova data e hora" htmlFor="re-when">
        <Input
          id="re-when"
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

const TYPE_FORM_STEPS = ['Tipo de exame', 'Aplicabilidade'] as const;

function TypeForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateExamType();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<HsExamKind>('PERIODIC');
  const [months, setMonths] = useState('');
  const [rule, setRule] = useState<RuleValue>(EMPTY_RULE);
  const [error, setError] = useState('');
  const stepper = useStepper(TYPE_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Novo tipo de exame"
      description="A periodicidade é configurável e deve ser validada com a legislação em vigor."
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!/^[A-Z0-9_]{2,40}$/.test(code))
          return setError('Código: letras maiúsculas, números e _.');
        if (!name.trim()) return setError('Indique o nome.');
        create.mutate(
          {
            code,
            name: name.trim(),
            kind,
            periodicityMonths: optNum(months),
            positionIds: rule.positionIds,
            riskCategories: rule.riskCategories,
          },
          {
            onSuccess: () => {
              notify({ title: 'Tipo de exame criado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Código" htmlFor="et-code">
            <Input
              id="et-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </FormField>
          <FormField label="Nome" htmlFor="et-name">
            <Input
              id="et-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label="Tipo" htmlFor="et-kind">
            <NativeSelect
              id="et-kind"
              className="w-full"
              value={kind}
              onChange={(e) => setKind(e.target.value as HsExamKind)}
            >
              {Object.entries(EXAM_KIND).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Periodicidade (meses)" htmlFor="et-months">
            <Input
              id="et-months"
              type="number"
              min={1}
              value={months}
              onChange={(e) => setMonths(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <RuleFields
          value={rule}
          onChange={setRule}
          hint="Os cargos e riscos que obrigam a este exame (alimenta «Devidos»)."
        />
      </StepPanel>
    </FormModal>
  );
}

export function ExamsTab() {
  const notify = useToast();
  const profile = useHsProfile();
  const p = profile.data;
  const canSchedule = Boolean(p && (p.isAdmin || p.isTechnician || p.isDoctor));
  const isDoctor = p?.isDoctor ?? false;
  const [view, setView] = useState<View>('SCHEDULED');
  const [page, setPage] = useState(1);
  const [scheduling, setScheduling] = useState<{
    user: DirectoryUser | null;
    examTypeId?: string;
  } | null>(null);
  const [completing, setCompleting] = useState<ExamRow | null>(null);
  const [rescheduling, setRescheduling] = useState<ExamRow | null>(null);
  const [newType, setNewType] = useState(false);
  const kpis = useExamKpis();
  const action = useExamAction();
  const list = useExams({
    status:
      view === 'DONE' ? 'DONE' : view === 'SCHEDULED' ? 'SCHEDULED' : undefined,
    overdue: view === 'OVERDUE' ? 'true' : undefined,
    page,
  });
  const due = useDueExams(canSchedule && view === 'DUE');
  const types = useExamTypes();

  const views: { value: View; label: string }[] = [
    { value: 'SCHEDULED', label: 'Agendados' },
    { value: 'CALENDAR', label: 'Calendário' },
    { value: 'OVERDUE', label: 'Em atraso' },
    { value: 'DONE', label: 'Realizados' },
    ...(canSchedule
      ? [
          { value: 'DUE' as View, label: 'Devidos' },
          { value: 'CATALOG' as View, label: 'Catálogo' },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <PrivacyNote>
        O calendário mostra «Exame ocupacional» sem qualquer motivo clínico. O
        exame conta como ausência justificada.
      </PrivacyNote>
      <QueryBoundary
        query={kpis}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(k) => (
          <KpiGrid>
            <KpiCard
              icon={CalendarDays}
              label="Agendados no mês"
              value={k.scheduledMonth}
            />
            <KpiCard
              icon={TimerOff}
              label="Em atraso"
              value={k.overdue}
              intent="danger"
            />
            <KpiCard
              icon={Percent}
              label="Taxa de cumprimento"
              value={
                k.complianceRatePct === null ? '—' : `${k.complianceRatePct}%`
              }
              intent="success"
            />
            <KpiCard
              icon={CalendarClock}
              label="A vencer (alertas)"
              value={k.expiringNext}
              intent="warning"
            />
          </KpiGrid>
        )}
      </QueryBoundary>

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
        <div className="flex gap-2">
          {canSchedule && (
            <>
              <Button
                intent="secondary"
                size="sm"
                type="button"
                onClick={() => void downloadExamMap()}
              >
                <Download size={14} className="mr-1" aria-hidden /> Mapa (CSV)
              </Button>
              <Button
                size="sm"
                type="button"
                onClick={() => setScheduling({ user: null })}
              >
                Agendar exame
              </Button>
            </>
          )}
        </div>
      </div>

      {view === 'CALENDAR' ? (
        <ExamCalendar />
      ) : view === 'CATALOG' ? (
        <QueryBoundary query={types}>
          {(rows) => (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button
                  intent="secondary"
                  size="sm"
                  type="button"
                  onClick={() => setNewType(true)}
                >
                  Novo tipo de exame
                </Button>
              </div>
              <ListCard>
                {rows.map((t) => (
                  <RowItem
                    key={t.id}
                    title={`${t.name} (${t.code})`}
                    subtitle={`${EXAM_KIND[t.kind]}${t.periodicityMonths ? ` · de ${t.periodicityMonths} em ${t.periodicityMonths} meses` : ''}`}
                    right={
                      <Badge intent={t.isActive ? 'success' : 'neutral'}>
                        {t.isActive ? 'Ativo' : 'Inativo'}
                      </Badge>
                    }
                  />
                ))}
              </ListCard>
            </div>
          )}
        </QueryBoundary>
      ) : view === 'DUE' ? (
        <QueryBoundary
          query={due}
          errorTitle="Não foi possível calcular os exames devidos"
        >
          {(res) =>
            res.data.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Nada em falta"
                description="Não há exames devidos para os próximos 30 dias."
              />
            ) : (
              <ListCard>
                {res.data.map((d) => (
                  <RowItem
                    key={`${d.userId}-${d.examTypeId}`}
                    title={d.fullName}
                    subtitle={`${d.examName} · ${EXAM_KIND[d.kind]}`}
                    right={
                      <>
                        <Badge intent={d.overdue ? 'danger' : 'warning'}>
                          {d.overdue
                            ? 'Em atraso'
                            : `até ${formatDate(d.dueAt)}`}
                        </Badge>
                        <Button
                          size="sm"
                          intent="secondary"
                          type="button"
                          onClick={() =>
                            setScheduling({
                              user: {
                                id: d.userId,
                                fullName: d.fullName,
                              } as DirectoryUser,
                              examTypeId: d.examTypeId,
                            })
                          }
                        >
                          Agendar
                        </Button>
                      </>
                    }
                  />
                ))}
              </ListCard>
            )
          }
        </QueryBoundary>
      ) : (
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar os exames"
        >
          {(res) =>
            res.data.length === 0 ? (
              <EmptyState icon={CalendarDays} title="Sem exames nesta vista" />
            ) : (
              <>
                <ListCard>
                  {res.data.map((e) => (
                    <RowItem
                      key={e.id}
                      title={`${e.fullName} · ${e.examName}`}
                      subtitle={`${formatDateTime(e.scheduledAt)}${e.location ? ` · ${e.location}` : ''}`}
                      right={
                        <>
                          {e.fitness && (
                            <StatusPill map={FITNESS} value={e.fitness} />
                          )}
                          <StatusPill map={EXAM_STATUS} value={e.status} />
                          {e.status === 'DONE' && isDoctor && (
                            <Button
                              size="sm"
                              intent="ghost"
                              type="button"
                              onClick={() =>
                                void downloadExamResultFile(e.id).catch(() =>
                                  notify({
                                    title: 'Este exame não tem anexo.',
                                    intent: 'danger',
                                  }),
                                )
                              }
                            >
                              Anexo clínico
                            </Button>
                          )}
                          {e.status === 'SCHEDULED' && canSchedule && (
                            <>
                              {isDoctor && (
                                <Button
                                  size="sm"
                                  type="button"
                                  onClick={() => setCompleting(e)}
                                >
                                  Registar resultado
                                </Button>
                              )}
                              <Button
                                size="sm"
                                intent="ghost"
                                type="button"
                                onClick={() => setRescheduling(e)}
                              >
                                Reagendar
                              </Button>
                              <Button
                                size="sm"
                                intent="ghost"
                                type="button"
                                onClick={() =>
                                  action.mutate(
                                    { id: e.id, action: 'missed' },
                                    {
                                      onSuccess: () =>
                                        notify({
                                          title: 'Falta registada',
                                          intent: 'success',
                                        }),
                                    },
                                  )
                                }
                              >
                                Faltou
                              </Button>
                              <Button
                                size="sm"
                                intent="ghostDanger"
                                type="button"
                                onClick={() =>
                                  action.mutate({ id: e.id, action: 'cancel' })
                                }
                              >
                                Cancelar
                              </Button>
                            </>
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
      {scheduling && (
        <ScheduleForm preset={scheduling} onClose={() => setScheduling(null)} />
      )}
      {completing && (
        <CompleteForm exam={completing} onClose={() => setCompleting(null)} />
      )}
      {rescheduling && (
        <RescheduleForm
          exam={rescheduling}
          onClose={() => setRescheduling(null)}
        />
      )}
      {newType && <TypeForm onClose={() => setNewType(false)} />}
    </div>
  );
}
