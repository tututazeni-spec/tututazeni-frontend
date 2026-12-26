// components/health-safety/TrainingTab.tsx
// Aba 10.7 — Formação em segurança: camada de REQUISITOS e CONFORMIDADE sobre Cursos, Trainings e
// Matrículas existentes (sem motor de formação próprio). Estado: Em dia · A vencer · Vencida · Nunca realizada.
'use client';

import { useState } from 'react';
import { AlarmClock, Clock, GraduationCap, UserX } from 'lucide-react';
import { FormModal, StatusPill, optNum } from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  downloadExternalTrainingFile,
  useAddExternalTraining,
  useCreateRequirement,
  useEnrollNeeded,
  useExternalTrainings,
  useHsProfile,
  useMyTraining,
  useRequirementSources,
  useTrainingKpis,
  useTrainingMatrix,
  useTrainingRequirements,
} from '@/hooks/useHealthSafety';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { TRAINING_STATUS } from './constants';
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
import { TrainingBlockCheck } from './TrainingBlockCheck';
import { EMPTY_RULE, RuleFields, type RuleValue } from './RuleFields';
import type { HsTrainingStatus } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type View = 'MINE' | 'MATRIX' | 'REQUIREMENTS';

const REQUIREMENT_FORM_STEPS = ['Requisito', 'Aplicabilidade'] as const;

function RequirementForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateRequirement();
  const sources = useRequirementSources();
  const [name, setName] = useState('');
  const [courseId, setCourseId] = useState('');
  const [trainingId, setTrainingId] = useState('');
  const [months, setMonths] = useState('');
  const [blocks, setBlocks] = useState(false);
  const [rule, setRule] = useState<RuleValue>(EMPTY_RULE);
  const [error, setError] = useState('');
  const stepper = useStepper(REQUIREMENT_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Novo requisito de formação"
      description="Ligue a um curso ou formação existente; a validade é configurável."
      onClose={onClose}
      pending={create.isPending}
      error={error}
      onSubmit={() => {
        if (!name.trim()) return setError('Indique o nome.');
        create.mutate(
          {
            name: name.trim(),
            courseId: optNum(courseId),
            trainingId: optNum(trainingId),
            validityMonths: optNum(months),
            blocksAssignment: blocks,
            positionIds: rule.positionIds,
            riskCategories: rule.riskCategories,
          },
          {
            onSuccess: () => {
              notify({ title: 'Requisito criado', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Nome" htmlFor="rq-name">
          <Input
            id="rq-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Curso" htmlFor="rq-course">
            <NativeSelect
              id="rq-course"
              className="w-full"
              value={courseId}
              disabled={sources.loading}
              onChange={(e) => setCourseId(e.target.value)}
            >
              <option value="">
                {sources.loading ? 'A carregar…' : 'Nenhum'}
              </option>
              {sources.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Formação" htmlFor="rq-training">
            <NativeSelect
              id="rq-training"
              className="w-full"
              value={trainingId}
              disabled={sources.loading}
              onChange={(e) => setTrainingId(e.target.value)}
            >
              <option value="">
                {sources.loading ? 'A carregar…' : 'Nenhuma'}
              </option>
              {sources.trainings.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Validade (meses)" htmlFor="rq-months">
            <Input
              id="rq-months"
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
          hint="Quem ocupa estes cargos ou está exposto a estes riscos tem de ter a formação."
        />
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={blocks}
            onChange={(e) => setBlocks(e.target.checked)}
          />
          Alertar/bloquear postos de risco sem esta formação válida
        </label>
      </StepPanel>
    </FormModal>
  );
}

const EXTERNAL_FORM_STEPS = ['Colaborador', 'Formação', 'Certificado'] as const;

function ExternalForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const reqs = useTrainingRequirements();
  const add = useAddExternalTraining();
  const [user, setUser] = useState<DirectoryUser | null>(null);
  const [reqId, setReqId] = useState('');
  const [entity, setEntity] = useState('');
  const [done, setDone] = useState('');
  const [until, setUntil] = useState('');
  const [files, setFiles] = useState<AttachedFile[]>([]);
  const [error, setError] = useState('');
  const stepper = useStepper(EXTERNAL_FORM_STEPS);
  return (
    <FormModal
      stepper={stepper}
      title="Registar formação externa"
      onClose={onClose}
      pending={add.isPending}
      error={error}
      onSubmit={() => {
        if (!user || !reqId || !entity.trim() || !done)
          return setError('Preencha colaborador, requisito, entidade e data.');
        add.mutate(
          {
            requirementId: reqId,
            userId: user.id,
            entityName: entity.trim(),
            completedAt: new Date(done).toISOString(),
            validUntil: until ? new Date(until).toISOString() : undefined,
            fileId: files[0]?.id,
          },
          {
            onSuccess: () => {
              notify({ title: 'Formação registada', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível registar.')),
          },
        );
      }}
    >
      <StepPanel stepper={stepper} index={0}>
        <UserField
          label="Colaborador"
          htmlFor="ext-user"
          value={user}
          onChange={setUser}
        />
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Requisito" htmlFor="ext-req">
            <NativeSelect
              id="ext-req"
              className="w-full"
              value={reqId}
              onChange={(e) => setReqId(e.target.value)}
            >
              <option value="">Selecione…</option>
              {(reqs.data ?? []).map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Entidade formadora" htmlFor="ext-ent">
            <Input
              id="ext-ent"
              value={entity}
              onChange={(e) => setEntity(e.target.value)}
            />
          </FormField>
          <FormField label="Concluída em" htmlFor="ext-done">
            <Input
              id="ext-done"
              type="date"
              value={done}
              onChange={(e) => setDone(e.target.value)}
            />
          </FormField>
          <FormField label="Válida até" htmlFor="ext-until">
            <Input
              id="ext-until"
              type="date"
              value={until}
              onChange={(e) => setUntil(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <FileAttach
          label="Certificado (PDF ou imagem)"
          purpose="HS_EVIDENCE"
          value={files}
          onChange={setFiles}
        />
      </StepPanel>
    </FormModal>
  );
}

function ExternalList() {
  const notify = useToast();
  const list = useExternalTrainings(true);
  return (
    <QueryBoundary query={list}>
      {(rows) =>
        rows.length === 0 ? null : (
          <section className="space-y-2">
            <h3 className="font-display text-sm font-bold text-ink">
              Formações externas
            </h3>
            <ListCard>
              {rows.map((r) => (
                <RowItem
                  key={r.id}
                  title={r.requirement.name}
                  subtitle={`${r.entityName} · ${formatDate(r.completedAt)}${r.validUntil ? ` · válida até ${formatDate(r.validUntil)}` : ''}`}
                  right={
                    r.fileId ? (
                      <Button
                        size="sm"
                        intent="ghost"
                        type="button"
                        onClick={() =>
                          void downloadExternalTrainingFile(r.id).catch(() =>
                            notify({
                              title: 'Não foi possível descarregar.',
                              intent: 'danger',
                            }),
                          )
                        }
                      >
                        Certificado
                      </Button>
                    ) : undefined
                  }
                />
              ))}
            </ListCard>
          </section>
        )
      }
    </QueryBoundary>
  );
}

function Mine() {
  const mine = useMyTraining();
  return (
    <QueryBoundary query={mine}>
      {(cells) =>
        cells.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="Sem formação obrigatória"
            description="Não há requisitos de formação em segurança para a sua função."
          />
        ) : (
          <ListCard>
            {cells.map((c) => (
              <RowItem
                key={c.requirementId}
                title={c.name}
                subtitle={
                  c.validUntil
                    ? `Válida até ${formatDate(c.validUntil)}`
                    : c.lastAt
                      ? 'Sem caducidade'
                      : 'Ainda não realizada'
                }
                right={<StatusPill map={TRAINING_STATUS} value={c.status} />}
              />
            ))}
          </ListCard>
        )
      }
    </QueryBoundary>
  );
}

export function TrainingTab() {
  const notify = useToast();
  const profile = useHsProfile();
  const p = profile.data;
  const canSee = Boolean(
    p && (p.isAdmin || p.isReader || p.isTechnician || p.isManager),
  );
  const canManage = Boolean(p && (p.isAdmin || p.isTechnician));
  const [view, setView] = useState<View>('MINE');
  const [status, setStatus] = useState<HsTrainingStatus | ''>('');
  const [page, setPage] = useState(1);
  const [dlg, setDlg] = useState<'req' | 'ext' | null>(null);
  const kpis = useTrainingKpis(canSee);
  const matrix = useTrainingMatrix(
    { status: status || undefined, page },
    canSee && view === 'MATRIX',
  );
  const reqs = useTrainingRequirements();
  const sources = useRequirementSources();
  const enroll = useEnrollNeeded();

  const views: { value: View; label: string }[] = [
    { value: 'MINE', label: 'A minha formação' },
    ...(canSee
      ? [
          { value: 'MATRIX' as View, label: 'Conformidade' },
          { value: 'REQUIREMENTS' as View, label: 'Requisitos' },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <PrivacyNote>
        As inscrições, presenças e certificados vêm dos módulos de Cursos e
        Formações; aqui só se acompanha o que é obrigatório e a sua validade.
      </PrivacyNote>
      {canSee && (
        <QueryBoundary
          query={kpis}
          errorTitle="Não foi possível carregar os indicadores"
        >
          {(k) => (
            <KpiGrid>
              <KpiCard
                icon={GraduationCap}
                label="Conformidade"
                value={k.compliancePct === null ? '—' : `${k.compliancePct}%`}
                intent="success"
              />
              <KpiCard
                icon={AlarmClock}
                label="A vencer (30 dias)"
                value={k.expiring30}
                intent="warning"
              />
              <KpiCard
                icon={UserX}
                label="Sem formação obrigatória"
                value={k.withoutRequired}
                intent="danger"
              />
              <KpiCard
                icon={Clock}
                label="Horas por colaborador"
                value={k.hoursPerWorker}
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
        {canManage && (
          <div className="flex gap-2">
            <Button
              size="sm"
              intent="secondary"
              type="button"
              onClick={() => setDlg('ext')}
            >
              Formação externa
            </Button>
            <Button size="sm" type="button" onClick={() => setDlg('req')}>
              Novo requisito
            </Button>
          </div>
        )}
      </div>

      {view === 'MINE' && <Mine />}

      {view === 'MATRIX' && (
        <>
          {canSee && <TrainingBlockCheck />}
          <NativeSelect
            aria-label="Estado"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as HsTrainingStatus | '');
              setPage(1);
            }}
          >
            <option value="">Todos os estados</option>
            {Object.entries(TRAINING_STATUS).map(([v, b]) => (
              <option key={v} value={v}>
                {b.label}
              </option>
            ))}
          </NativeSelect>
          <QueryBoundary
            query={matrix}
            errorTitle="Não foi possível carregar a conformidade"
          >
            {(res) =>
              res.data.length === 0 ? (
                <EmptyState
                  icon={GraduationCap}
                  title="Sem colaboradores com requisitos"
                />
              ) : (
                <>
                  <ListCard>
                    {res.data.map((r) => (
                      <RowItem
                        key={r.userId}
                        title={r.fullName}
                        subtitle={r.cells
                          .map(
                            (c) =>
                              `${c.name}: ${TRAINING_STATUS[c.status].label}`,
                          )
                          .join(' · ')}
                        right={
                          <Badge intent={r.compliant ? 'success' : 'danger'}>
                            {r.compliant ? 'Em dia' : 'Pendente'}
                          </Badge>
                        }
                      />
                    ))}
                  </ListCard>
                  <PagerFor data={res} onPage={setPage} />
                </>
              )
            }
          </QueryBoundary>
        </>
      )}

      {view === 'REQUIREMENTS' && (
        <QueryBoundary query={reqs}>
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                icon={GraduationCap}
                title="Sem requisitos"
                description="Crie o primeiro requisito de formação em segurança."
              />
            ) : (
              <ListCard>
                {rows.map((r) => (
                  <RowItem
                    key={r.id}
                    title={r.name}
                    subtitle={`${r.courseId ? `Curso: ${sources.courses.find((c) => c.id === r.courseId)?.title ?? `#${r.courseId}`}` : r.trainingId ? `Formação: ${sources.trainings.find((t) => t.id === r.trainingId)?.title ?? `#${r.trainingId}`}` : 'Só formações externas'}${r.validityMonths ? ` · validade ${r.validityMonths} meses` : ''}`}
                    right={
                      <>
                        {r.blocksAssignment && (
                          <Badge intent="warning">Bloqueia postos</Badge>
                        )}
                        {canManage && r.courseId && (
                          <Button
                            size="sm"
                            intent="secondary"
                            type="button"
                            loading={enroll.isPending}
                            onClick={() =>
                              enroll.mutate(
                                { requirementId: r.id },
                                {
                                  onSuccess: (res) =>
                                    notify({
                                      title: `${res.enrolled} inscrição(ões) criada(s)`,
                                      intent: 'success',
                                    }),
                                  onError: (e) =>
                                    notify({
                                      title: errMsg(e, 'Falhou'),
                                      intent: 'danger',
                                    }),
                                },
                              )
                            }
                          >
                            Inscrever quem precisa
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
      {view === 'REQUIREMENTS' && canSee && <ExternalList />}
      {dlg === 'req' && <RequirementForm onClose={() => setDlg(null)} />}
      {dlg === 'ext' && <ExternalForm onClose={() => setDlg(null)} />}
    </div>
  );
}
