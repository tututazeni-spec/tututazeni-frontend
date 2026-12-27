// components/workforce-planning/HiringNeedsTab.tsx
// 12.3 Planeamento de necessidades: necessidades de contratação (propostas, geradas pelo plano ou
// pelas lacunas), fluxo gestor → RH → direção e botão «Criar requisição» que gera a requisição no
// Recrutamento. Aprovar uma necessidade não contrata ninguém.
'use client';

import { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Plus,
  Wand2,
  Wallet,
} from 'lucide-react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { Textarea } from '@/components/ui/Textarea';
import { useHasRole } from '@/hooks/useCurrentRole';
import {
  useCreateNeed,
  useCreateRequisition,
  useGenerateNeeds,
  useHeadcountCheck,
  useNeedAction,
  useNeedKpis,
  useNeeds,
  useNeedsConsolidated,
  useWfpPlans,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import {
  NEED_ALTERNATIVE,
  NEED_REASON,
  NEED_STATUS,
  PRIORITY,
  WFP_APPROVE_ROLES,
  WFP_MANAGE_ROLES,
  WFP_PROPOSE_ROLES,
} from './constants';
import { dayLabel, int, money, pct } from './format';
import {
  DepartmentSelect,
  errMsg,
  FormModal,
  optNum,
  ReasonModal,
  SectionTitle,
  StatCard,
  StatGrid,
  StatusPill,
} from './shared';
import type {
  HiringNeed,
  NeedAction,
  NeedAlternative,
  NeedReason,
  WfpPriority,
} from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type StatusFilter = 'ALL' | 'OPEN' | 'APPROVED' | 'CONVERTED';

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'OPEN', label: 'Em fluxo' },
  { value: 'APPROVED', label: 'Aprovadas' },
  { value: 'CONVERTED', label: 'Convertidas em vaga' },
];

const OPEN_STATUSES = new Set(['DRAFT', 'PROPOSED', 'IN_REVIEW']);

export function HiringNeedsTab() {
  const toast = useToast();
  const canManage = useHasRole(WFP_MANAGE_ROLES);
  const canPropose = useHasRole(WFP_PROPOSE_ROLES);
  const canApprove = useHasRole(WFP_APPROVE_ROLES);
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [creating, setCreating] = useState(false);
  const [reqFor, setReqFor] = useState<HiringNeed | null>(null);
  const [rejecting, setRejecting] = useState<HiringNeed | null>(null);

  const kpis = useNeedKpis();
  const needs = useNeeds({});
  const consolidated = useNeedsConsolidated();
  const plans = useWfpPlans();
  const act = useNeedAction();
  const generate = useGenerateNeeds();

  const rows = useMemo(
    () =>
      (needs.data?.rows ?? []).filter((n) =>
        filter === 'ALL'
          ? true
          : filter === 'OPEN'
            ? OPEN_STATUSES.has(n.status)
            : n.status === filter,
      ),
    [needs.data, filter],
  );

  const run = (id: string, action: NeedAction, comment?: string) =>
    act.mutate(
      { id, action, comment },
      {
        onSuccess: () =>
          toast({ title: 'Necessidade atualizada.', intent: 'success' }),
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );

  const actionsFor = (
    n: HiringNeed,
  ): { action: NeedAction; label: string; show: boolean }[] => [
    {
      action: 'SUBMIT',
      label: 'Submeter',
      show: n.status === 'DRAFT' && canPropose,
    },
    {
      action: 'REVIEW',
      label: 'Rever (RH)',
      show: n.status === 'PROPOSED' && canManage,
    },
    {
      action: 'APPROVE',
      label: 'Aprovar',
      show: n.status === 'IN_REVIEW' && canApprove,
    },
    {
      action: 'REJECT',
      label: 'Rejeitar',
      show: (n.status === 'IN_REVIEW' || n.status === 'PROPOSED') && canApprove,
    },
    {
      action: 'REOPEN',
      label: 'Reabrir',
      show: (n.status === 'REJECTED' || n.status === 'CANCELLED') && canManage,
    },
  ];

  const generateFromPlan = () => {
    const plan =
      (plans.data ?? []).find((p) => p.activeVersion) ?? (plans.data ?? [])[0];
    const v = plan?.activeVersion ?? plan?.latestVersion;
    if (!v) {
      toast({
        title: 'Crie primeiro um plano de efetivos com previsão.',
        intent: 'info',
      });
      return;
    }
    generate.mutate(
      { planVersionId: v.id },
      {
        onSuccess: (r) =>
          toast({
            title: r.generated
              ? `${r.generated} necessidades geradas a partir do plano.`
              : 'O plano não gera novas necessidades.',
            intent: r.generated ? 'success' : 'info',
          }),
        onError: (e) => toast({ title: errMsg(e), intent: 'danger' }),
      },
    );
  };

  return (
    <div className="space-y-6">
      <QueryBoundary query={kpis}>
        {(k) => (
          <StatGrid>
            <StatCard
              icon={ClipboardList}
              label="Necessidades abertas"
              value={int(k.open)}
              tone="orange"
            />
            <StatCard
              icon={CheckCircle2}
              label="Aprovadas"
              value={int(k.approved)}
              tone="green"
            />
            <StatCard
              icon={Briefcase}
              label="Convertidas em vagas"
              value={int(k.converted)}
              sub={`Cumprimento: ${pct(k.fulfilmentPct)}`}
              tone="blue"
            />
            <StatCard
              icon={Wallet}
              label="Custo estimado"
              value={money(k.estimatedCost)}
            />
          </StatGrid>
        )}
      </QueryBoundary>

      <Card>
        <CardBody className="space-y-4">
          <SectionTitle
            title="Necessidades de contratação"
            hint="Previsto − atual − pipeline em curso. A decisão final é sempre humana."
            action={
              <div className="flex flex-wrap gap-2">
                {canManage && (
                  <Button
                    size="sm"
                    intent="secondary"
                    loading={generate.isPending}
                    onClick={generateFromPlan}
                  >
                    <Wand2 size={14} aria-hidden /> Gerar a partir do plano
                  </Button>
                )}
                {canPropose && (
                  <Button size="sm" onClick={() => setCreating(true)}>
                    <Plus size={14} aria-hidden /> Nova necessidade
                  </Button>
                )}
              </div>
            }
          />
          <PeriodPills
            label="Filtrar"
            options={FILTERS}
            value={filter}
            onChange={setFilter}
          />
          <QueryBoundary query={needs}>
            {() =>
              rows.length === 0 ? (
                <EmptyState
                  icon={Briefcase}
                  title="Sem necessidades neste filtro."
                />
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Função</TableHeaderCell>
                      <TableHeaderCell>Departamento</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Qtd.
                      </TableHeaderCell>
                      <TableHeaderCell>Entrada / abrir vaga</TableHeaderCell>
                      <TableHeaderCell>Motivo</TableHeaderCell>
                      <TableHeaderCell>Prioridade</TableHeaderCell>
                      <TableHeaderCell>Estado</TableHeaderCell>
                      <TableHeaderCell>Ações</TableHeaderCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((n) => (
                      <TableRow key={n.id}>
                        <TableCell>
                          <p className="font-semibold">{n.title}</p>
                          <p className="text-xs text-ink-muted">
                            {n.code} · {NEED_ALTERNATIVE[n.alternative]}
                          </p>
                        </TableCell>
                        <TableCell>{n.department ?? '—'}</TableCell>
                        <TableCell className="text-right">
                          {int(n.quantity)}
                        </TableCell>
                        <TableCell>
                          {dayLabel(n.neededBy)}
                          <p className="text-xs text-ink-muted">
                            abrir até {dayLabel(n.openBy)}
                          </p>
                        </TableCell>
                        <TableCell>{NEED_REASON[n.reason]}</TableCell>
                        <TableCell>
                          <StatusPill map={PRIORITY} value={n.priority} />
                        </TableCell>
                        <TableCell>
                          <StatusPill map={NEED_STATUS} value={n.status} />
                          {n.requisition && (
                            <p className="mt-1 text-xs text-ink-muted">
                              Vaga {n.requisition.code} · {n.requisition.filled}
                              /{n.quantity} preenchidas
                            </p>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1.5">
                            {actionsFor(n)
                              .filter((a) => a.show)
                              .map((a) => (
                                <Button
                                  key={a.action}
                                  size="xs"
                                  intent={
                                    a.action === 'REJECT'
                                      ? 'secondary'
                                      : 'primary'
                                  }
                                  disabled={act.isPending}
                                  onClick={() =>
                                    a.action === 'REJECT'
                                      ? setRejecting(n)
                                      : run(n.id, a.action)
                                  }
                                >
                                  {a.label}
                                </Button>
                              ))}
                            {n.status === 'APPROVED' &&
                              canManage &&
                              n.alternative === 'HIRE' && (
                                <Button size="xs" onClick={() => setReqFor(n)}>
                                  Criar requisição de vaga
                                </Button>
                              )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            }
          </QueryBoundary>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-4">
          <SectionTitle
            title="Consolidação e calendário"
            hint="Necessidades combinadas por função e quando abrir cada vaga."
          />
          <QueryBoundary query={consolidated}>
            {(c) =>
              c.groups.length === 0 ? (
                <EmptyState variant="inline" title="Sem necessidades ativas." />
              ) : (
                <div className="grid gap-5 lg:grid-cols-2">
                  <ul className="space-y-2">
                    {c.groups.map((g) => (
                      <li
                        key={`${g.departmentId}-${g.title}`}
                        className="flex items-center justify-between gap-3 rounded-card bg-surface-sunken p-3"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-body text-sm font-semibold text-ink">
                            {g.title}
                          </p>
                          <p className="font-body text-xs text-ink-muted">
                            {g.department} · {money(g.cost)}
                          </p>
                        </div>
                        <span className="font-display text-lg font-bold text-ink">
                          {int(g.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <ul className="space-y-2">
                    {c.calendar.slice(0, 12).map((e) => (
                      <li
                        key={e.id}
                        className="flex items-center gap-3 font-body text-sm"
                      >
                        <CalendarClock
                          size={16}
                          className="shrink-0 text-ink-muted"
                          aria-hidden
                        />
                        <span className="text-ink">{dayLabel(e.openBy)}</span>
                        <span className="min-w-0 flex-1 truncate text-ink-muted">
                          abrir vaga: {e.title} ({e.quantity})
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )
            }
          </QueryBoundary>
        </CardBody>
      </Card>

      {creating && <NewNeedModal onClose={() => setCreating(false)} />}
      {reqFor && (
        <RequisitionModal need={reqFor} onClose={() => setReqFor(null)} />
      )}
      {rejecting && (
        <ReasonModal
          title="Rejeitar necessidade"
          pending={act.isPending}
          onClose={() => setRejecting(null)}
          onSubmit={(reason) => {
            run(rejecting.id, 'REJECT', reason);
            setRejecting(null);
          }}
        />
      )}
    </div>
  );
}

const NEW_NEED_MODAL_STEPS = [
  'Necessidade',
  'Contratação',
  'Custo e justificação',
] as const;

function NewNeedModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const create = useCreateNeed();
  const [title, setTitle] = useState('');
  const [dept, setDept] = useState<number | undefined>();
  const [quantity, setQuantity] = useState('1');
  const [neededBy, setNeededBy] = useState('');
  const [reason, setReason] = useState<NeedReason>('GROWTH');
  const [priority, setPriority] = useState<WfpPriority>('MEDIUM');
  const [alternative, setAlternative] = useState<NeedAlternative>('HIRE');
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [justification, setJustification] = useState('');
  const [error, setError] = useState('');
  const qty = optNum(quantity) ?? 1;
  const check = useHeadcountCheck(dept, qty);

  const submit = () => {
    if (!title.trim() || !neededBy || !optNum(quantity)) {
      setError(
        'Indique a função, a quantidade e a data de entrada pretendida.',
      );
      return;
    }
    create.mutate(
      {
        title: title.trim(),
        departmentId: dept,
        quantity: qty,
        neededBy: new Date(`${neededBy}T12:00:00`).toISOString(),
        reason,
        priority,
        alternative,
        salaryMin: optNum(salaryMin),
        salaryMax: optNum(salaryMax),
        justification: justification.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast({
            title: 'Necessidade criada em rascunho.',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && (!title.trim() || !neededBy || !optNum(quantity))) {
      return 'Indique a função, a quantidade e a data de entrada.';
    }
    return '';
  };
  const stepper = useStepper(NEW_NEED_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Nova necessidade de contratação"
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        {check.data?.exceeds && (
          <AlertCard
            variant="warning"
            title="Ultrapassa o headcount aprovado"
            message={`Com ${check.data.occupied} ocupados e ${check.data.pipeline} em curso, esta contratação passa o aprovado (${check.data.approved}). A requisição vai exigir uma exceção justificada.`}
          />
        )}
        <FormField label="Função / cargo" htmlFor="wfp-need-title">
          <Input
            id="wfp-need-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Departamento" htmlFor="wfp-need-dept">
            <DepartmentSelect
              id="wfp-need-dept"
              value={dept}
              onChange={setDept}
              allLabel="Selecione…"
            />
          </FormField>
          <FormField label="Quantidade" htmlFor="wfp-need-qty">
            <Input
              id="wfp-need-qty"
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </FormField>
          <FormField label="Entrada pretendida" htmlFor="wfp-need-date">
            <Input
              id="wfp-need-date"
              type="date"
              value={neededBy}
              onChange={(e) => setNeededBy(e.target.value)}
            />
          </FormField>
          <FormField label="Motivo" htmlFor="wfp-need-reason">
            <NativeSelect
              id="wfp-need-reason"
              className="w-full"
              value={reason}
              onChange={(e) => setReason(e.target.value as NeedReason)}
            >
              {Object.entries(NEED_REASON).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Prioridade" htmlFor="wfp-need-prio">
            <NativeSelect
              id="wfp-need-prio"
              className="w-full"
              value={priority}
              onChange={(e) => setPriority(e.target.value as WfpPriority)}
            >
              {Object.entries(PRIORITY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Alternativa à contratação" htmlFor="wfp-need-alt">
            <NativeSelect
              id="wfp-need-alt"
              className="w-full"
              value={alternative}
              onChange={(e) =>
                setAlternative(e.target.value as NeedAlternative)
              }
            >
              {Object.entries(NEED_ALTERNATIVE).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Salário mínimo (mensal)" htmlFor="wfp-need-smin">
            <Input
              id="wfp-need-smin"
              type="number"
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
            />
          </FormField>
          <FormField label="Salário máximo (mensal)" htmlFor="wfp-need-smax">
            <Input
              id="wfp-need-smax"
              type="number"
              value={salaryMax}
              onChange={(e) => setSalaryMax(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <FormField label="Justificação" htmlFor="wfp-need-just">
          <Textarea
            id="wfp-need-just"
            rows={3}
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

function RequisitionModal({
  need,
  onClose,
}: {
  need: HiringNeed;
  onClose: () => void;
}) {
  const toast = useToast();
  const create = useCreateRequisition();
  const check = useHeadcountCheck(
    need.departmentId ?? undefined,
    need.quantity,
  );
  const [location, setLocation] = useState('');
  const [exception, setException] = useState('');
  const [error, setError] = useState('');
  const requiresException = check.data?.requiresException ?? false;

  return (
    <FormModal
      title="Criar requisição de vaga"
      description={`${need.title} · ${need.quantity} posição(ões). A requisição segue o fluxo de aprovação do Recrutamento.`}
      onClose={onClose}
      pending={create.isPending}
      error={error}
      submitLabel="Criar requisição"
      onSubmit={() =>
        create.mutate(
          {
            id: need.id,
            location: location.trim() || undefined,
            exceptionJustification: exception.trim() || undefined,
          },
          {
            onSuccess: (r) => {
              toast({
                title: `Requisição ${r.requisition.code} criada no Recrutamento.`,
                intent: 'success',
              });
              onClose();
            },
            onError: (e) => setError(errMsg(e)),
          },
        )
      }
    >
      {requiresException && (
        <AlertCard
          variant="warning"
          title="Sem posição aprovada suficiente"
          message="Esta contratação ultrapassa o headcount aprovado. Justifique a exceção para continuar."
        />
      )}
      <FormField label="Local" htmlFor="wfp-req-loc">
        <Input
          id="wfp-req-loc"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />
      </FormField>
      {requiresException && (
        <FormField label="Justificação da exceção" htmlFor="wfp-req-exc">
          <Textarea
            id="wfp-req-exc"
            rows={3}
            value={exception}
            onChange={(e) => setException(e.target.value)}
          />
        </FormField>
      )}
    </FormModal>
  );
}
