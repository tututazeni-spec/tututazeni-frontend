// components/health-safety/RisksTab.tsx
// Aba 10.5 — Gestão de riscos: matriz probabilidade × severidade (inerente e residual), medidas de
// controlo, revisões e mapa de riscos. É a base que determina exames, EPI e formação por cargo.
'use client';

import { useState } from 'react';
import {
  AlertOctagon,
  ClipboardX,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react';
import { FormModal, StatusPill, optStr } from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  useAddMeasure,
  useCreateRisk,
  useHsProfile,
  useRisk,
  useRiskHeatmap,
  useRiskKpis,
  useReviseRisk,
  useRisks,
  useUpdateMeasure,
} from '@/hooks/useHealthSafety';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import {
  ACTION_STATUS,
  CONTROL_HIERARCHY,
  RISK_CATEGORY,
  RISK_LEVEL,
  RISK_LEVEL_ORDER,
} from './constants';
import {
  errMsg,
  KpiGrid,
  ListCard,
  PagerFor,
  RowItem,
  SubTabs,
} from './HsParts';
import { PositionProfileView } from './PositionProfileView';
import { EMPTY_RULE, RuleFields, type RuleValue } from './RuleFields';
import type { HsControlHierarchy, HsRiskCategory, HsRiskLevel } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type View = 'LIST' | 'MAP' | 'PROFILE';

const RISK_FORM_STEPS = [
  'Identificação',
  'Aplicabilidade',
  'Perigo e categoria',
] as const;

function RiskForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateRisk();
  const [title, setTitle] = useState('');
  const [activity, setActivity] = useState('');
  const [location, setLocation] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState<HsRiskCategory>('PHYSICAL');
  const [prob, setProb] = useState('3');
  const [sev, setSev] = useState('3');
  const [rProb, setRProb] = useState('');
  const [rSev, setRSev] = useState('');
  const [rule, setRule] = useState<RuleValue>(EMPTY_RULE);
  const [error, setError] = useState('');
  const submit = () => {
    setError('');
    if (!title.trim()) return setError('Indique o título da avaliação.');
    if (!desc.trim()) return setError('Descreva o perigo identificado.');
    create.mutate(
      {
        title: title.trim(),
        activity: optStr(activity),
        location: optStr(location),
        positionIds: rule.positionIds,
        hazards: [
          {
            description: desc.trim(),
            category,
            inherentProb: Number(prob),
            inherentSev: Number(sev),
            residualProb: rProb ? Number(rProb) : undefined,
            residualSev: rSev ? Number(rSev) : undefined,
          },
        ],
      },
      {
        onSuccess: () => {
          notify({ title: 'Avaliação de risco criada', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e, 'Não foi possível criar.')),
      },
    );
  };
  const scale = [1, 2, 3, 4, 5];
  const validateStep = (s: number): string => {
    if (s === 0 && !title.trim()) return 'Indique o título da avaliação.';
    if (s === 2 && !desc.trim()) return 'Descreva o perigo identificado.';
    return '';
  };
  const stepper = useStepper(RISK_FORM_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Nova avaliação de risco"
      description="Probabilidade × severidade dão o nível de risco. Pode acrescentar mais perigos depois."
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField label="Título" htmlFor="rk-title">
            <Input
              id="rk-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </FormField>
          <FormField label="Atividade" htmlFor="rk-act">
            <Input
              id="rk-act"
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
            />
          </FormField>
          <FormField label="Local" htmlFor="rk-loc">
            <Input
              id="rk-loc"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <RuleFields
          value={rule}
          onChange={setRule}
          withRisk={false}
          hint="Cargos expostos a esta atividade — define o perfil de risco do cargo."
        />
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <FormField label="Perigo identificado" htmlFor="rk-desc">
          <Textarea
            id="rk-desc"
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-5">
          <FormField label="Categoria" htmlFor="rk-cat">
            <NativeSelect
              id="rk-cat"
              className="w-full"
              value={category}
              onChange={(e) => setCategory(e.target.value as HsRiskCategory)}
            >
              {Object.entries(RISK_CATEGORY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {(
            [
              ['Prob. inerente', prob, setProb, 'rk-p'],
              ['Sev. inerente', sev, setSev, 'rk-s'],
              ['Prob. residual', rProb, setRProb, 'rk-rp'],
              ['Sev. residual', rSev, setRSev, 'rk-rs'],
            ] as const
          ).map(([label, value, set, id]) => (
            <FormField key={id} label={label} htmlFor={id}>
              <NativeSelect
                id={id}
                className="w-full"
                value={value}
                onChange={(e) => set(e.target.value)}
              >
                {id.startsWith('rk-r') && <option value="">—</option>}
                {scale.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          ))}
        </div>
      </StepPanel>
    </FormModal>
  );
}

function MeasureForm({
  hazardId,
  onClose,
}: {
  hazardId: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const add = useAddMeasure();
  const [hierarchy, setHierarchy] = useState<HsControlHierarchy>('ENGINEERING');
  const [description, setDescription] = useState('');
  const [due, setDue] = useState('');
  const [error, setError] = useState('');
  return (
    <FormModal
      title="Nova medida de controlo"
      onClose={onClose}
      pending={add.isPending}
      error={error}
      onSubmit={() => {
        if (!description.trim()) return setError('Descreva a medida.');
        add.mutate(
          {
            hazardId,
            hierarchy,
            description: description.trim(),
            dueAt: due ? new Date(due).toISOString() : undefined,
          },
          {
            onSuccess: () => {
              notify({ title: 'Medida adicionada', intent: 'success' });
              onClose();
            },
            onError: (e) => setError(errMsg(e, 'Não foi possível adicionar.')),
          },
        );
      }}
    >
      <FormField label="Hierarquia" htmlFor="ms-h">
        <NativeSelect
          id="ms-h"
          className="w-full"
          value={hierarchy}
          onChange={(e) => setHierarchy(e.target.value as HsControlHierarchy)}
        >
          {Object.entries(CONTROL_HIERARCHY).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Descrição" htmlFor="ms-d">
        <Textarea
          id="ms-d"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>
      <FormField label="Prazo" htmlFor="ms-due">
        <Input
          id="ms-due"
          type="date"
          value={due}
          onChange={(e) => setDue(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}

function RiskDetailModal({
  id,
  canManage,
  onClose,
}: {
  id: string;
  canManage: boolean;
  onClose: () => void;
}) {
  const notify = useToast();
  const risk = useRisk(id);
  const revise = useReviseRisk();
  const upd = useUpdateMeasure();
  const [measureFor, setMeasureFor] = useState<string | null>(null);
  return (
    <FormModal
      title="Avaliação de risco"
      onClose={onClose}
      onSubmit={onClose}
      readOnly
      wide
    >
      <QueryBoundary query={risk}>
        {(r) => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-display text-base font-bold text-ink">
                {r.title}{' '}
                <span className="font-body text-xs text-ink-muted">
                  · versão {r.version}
                </span>
              </p>
              {canManage && (
                <Button
                  intent="secondary"
                  size="sm"
                  type="button"
                  loading={revise.isPending}
                  onClick={() =>
                    revise.mutate(id, {
                      onSuccess: () =>
                        notify({
                          title: 'Nova revisão criada',
                          intent: 'success',
                        }),
                    })
                  }
                >
                  Nova revisão
                </Button>
              )}
            </div>
            {r.hazards.map((h) => (
              <Card key={h.id}>
                <CardBody className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{RISK_CATEGORY[h.category]}</Badge>
                    <span className="font-body text-xs text-ink-muted">
                      Inerente
                    </span>
                    <StatusPill map={RISK_LEVEL} value={h.inherentLevel} />
                    {h.residualLevel && (
                      <>
                        <span className="font-body text-xs text-ink-muted">
                          Residual
                        </span>
                        <StatusPill map={RISK_LEVEL} value={h.residualLevel} />
                      </>
                    )}
                  </div>
                  <p className="font-body text-sm text-ink">{h.description}</p>
                  <ul className="space-y-1">
                    {h.measures.map((m) => (
                      <li
                        key={m.id}
                        className="flex flex-wrap items-center justify-between gap-2 font-body text-xs text-ink-muted"
                      >
                        <span>
                          {CONTROL_HIERARCHY[m.hierarchy]}: {m.description}
                          {m.dueAt ? ` · até ${formatDate(m.dueAt)}` : ''}
                        </span>
                        <span className="flex items-center gap-2">
                          <StatusPill map={ACTION_STATUS} value={m.status} />
                          {canManage && m.status !== 'DONE' && (
                            <Button
                              size="xs"
                              intent="ghost"
                              type="button"
                              onClick={() =>
                                upd.mutate({ id: m.id, status: 'DONE' })
                              }
                            >
                              Concluir
                            </Button>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {canManage && (
                    <Button
                      size="xs"
                      intent="secondary"
                      type="button"
                      onClick={() => setMeasureFor(h.id)}
                    >
                      Adicionar medida
                    </Button>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </QueryBoundary>
      {measureFor && (
        <MeasureForm
          hazardId={measureFor}
          onClose={() => setMeasureFor(null)}
        />
      )}
    </FormModal>
  );
}

const HEAT_CLS: Record<HsRiskLevel, string> = {
  LOW: 'bg-success-subtle text-success-ink',
  MEDIUM: 'bg-warning-subtle text-warning-ink',
  HIGH: 'bg-danger-subtle text-danger-ink',
  CRITICAL: 'bg-danger text-white',
};

export function RisksTab() {
  const profile = useHsProfile();
  const canManage = Boolean(
    profile.data && (profile.data.isAdmin || profile.data.isTechnician),
  );
  const [view, setView] = useState<View>('LIST');
  const [level, setLevel] = useState<HsRiskLevel | ''>('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const kpis = useRiskKpis();
  const list = useRisks({ level: level || undefined, page });
  const heat = useRiskHeatmap();

  return (
    <div className="space-y-5">
      <QueryBoundary
        query={kpis}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(k) => (
          <KpiGrid>
            <KpiCard
              icon={AlertOctagon}
              label="Riscos críticos/altos abertos"
              value={k.highOrCriticalOpen}
              intent="danger"
            />
            <KpiCard
              icon={ClipboardX}
              label="Medidas em atraso"
              value={k.measuresOverdue}
              intent="warning"
            />
            <KpiCard
              icon={ShieldAlert}
              label="Avaliações vencidas"
              value={k.assessmentsOverdue}
              intent="warning"
            />
            <KpiCard
              icon={TrendingDown}
              label="Redução do risco residual"
              value={
                k.residualReductionPct === null
                  ? '—'
                  : `${k.residualReductionPct}%`
              }
              intent="success"
            />
          </KpiGrid>
        )}
      </QueryBoundary>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SubTabs
          label="Vista"
          options={[
            { value: 'LIST' as View, label: 'Avaliações' },
            { value: 'MAP' as View, label: 'Mapa de riscos' },
            { value: 'PROFILE' as View, label: 'Perfil do cargo' },
          ]}
          value={view}
          onChange={setView}
        />
        <div className="flex items-center gap-2">
          {view === 'LIST' && (
            <NativeSelect
              aria-label="Nível de risco"
              value={level}
              onChange={(e) => {
                setLevel(e.target.value as HsRiskLevel | '');
                setPage(1);
              }}
            >
              <option value="">Todos os níveis</option>
              {RISK_LEVEL_ORDER.map((l) => (
                <option key={l} value={l}>
                  {RISK_LEVEL[l].label}
                </option>
              ))}
            </NativeSelect>
          )}
          {canManage && (
            <Button size="sm" type="button" onClick={() => setCreating(true)}>
              Nova avaliação
            </Button>
          )}
        </div>
      </div>

      {view === 'PROFILE' ? (
        <PositionProfileView />
      ) : view === 'MAP' ? (
        <QueryBoundary query={heat}>
          {(cells) =>
            cells.length === 0 ? (
              <EmptyState icon={ShieldAlert} title="Sem riscos registados" />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {cells.map((c) => (
                  <Card key={`${c.departmentId}-${c.location}`}>
                    <CardBody className="space-y-2">
                      <p className="font-body text-sm font-semibold text-ink">
                        {c.department}
                        {c.location ? ` · ${c.location}` : ''}
                      </p>
                      <div className="grid grid-cols-4 gap-1 text-center">
                        {RISK_LEVEL_ORDER.map((l) => (
                          <div
                            key={l}
                            className={`rounded-control px-1 py-2 ${HEAT_CLS[l]}`}
                          >
                            <p className="font-display text-lg font-bold">
                              {c.counts[l]}
                            </p>
                            <p className="font-body text-micro">
                              {RISK_LEVEL[l].label}
                            </p>
                          </div>
                        ))}
                      </div>
                    </CardBody>
                  </Card>
                ))}
              </div>
            )
          }
        </QueryBoundary>
      ) : (
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar as avaliações"
        >
          {(res) =>
            res.data.length === 0 ? (
              <EmptyState
                icon={ShieldAlert}
                title="Sem avaliações de risco"
                description="Crie a primeira avaliação para começar."
              />
            ) : (
              <>
                <ListCard>
                  {res.data.map((r) => (
                    <RowItem
                      key={r.id}
                      onClick={() => setOpenId(r.id)}
                      title={r.title}
                      subtitle={`${r.hazardCount} perigo(s) · ${r.categories.map((c) => RISK_CATEGORY[c]).join(', ')}${r.nextReviewAt ? ` · revisão ${formatDate(r.nextReviewAt)}` : ''}`}
                      right={
                        <>
                          {r.maxInherent && (
                            <StatusPill
                              map={RISK_LEVEL}
                              value={r.maxInherent}
                            />
                          )}
                          {r.maxResidual && (
                            <>
                              <span className="font-body text-xs text-ink-muted">
                                →
                              </span>
                              <StatusPill
                                map={RISK_LEVEL}
                                value={r.maxResidual}
                              />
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
      {creating && <RiskForm onClose={() => setCreating(false)} />}
      {openId && (
        <RiskDetailModal
          id={openId}
          canManage={canManage}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}
