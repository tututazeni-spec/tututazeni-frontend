// components/workforce-planning/SkillsPlanningTab.tsx
// 12.4 Planeamento de competências: usa o catálogo e os níveis do módulo Competências (sem
// catálogo paralelo). Aqui só se regista a PROCURA futura, a criticidade e a estratégia.
'use client';

import { useState } from 'react';
import { Flame, Layers, Plus, Sprout, Target, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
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
  useCreateSkillRequirement,
  useDeleteSkillRequirement,
  useSkillRequirements,
  useSkillsOverview,
  useWfpLookups,
} from '@/hooks/useWorkforcePlanning';
import { useToast } from '@/providers/ToastProvider';
import { SKILL_STRATEGY, SKILL_TREND, WFP_PROPOSE_ROLES } from './constants';
import { dayLabel, int, pct } from './format';
import {
  DepartmentSelect,
  errMsg,
  FormModal,
  optNum,
  SectionTitle,
  StatCard,
  StatGrid,
} from './shared';
import type { SkillScope, SkillStrategy, SkillTrend } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

const TREND_INTENT: Record<
  SkillTrend,
  'danger' | 'info' | 'neutral' | 'warning'
> = {
  CRITICAL: 'danger',
  EMERGING: 'info',
  DECLINING: 'warning',
  STABLE: 'neutral',
};

const HORIZONS: [
  keyof NonNullable<ReturnType<typeof useSkillsOverview>['data']>['byHorizon'],
  string,
][] = [
  ['H6', 'Até 6 meses'],
  ['H12', '6–12 meses'],
  ['H24', '1–2 anos'],
  ['H24P', 'Mais de 2 anos'],
];

export function SkillsPlanningTab() {
  const toast = useToast();
  const canEdit = useHasRole(WFP_PROPOSE_ROLES);
  const overview = useSkillsOverview();
  const list = useSkillRequirements();
  const remove = useDeleteSkillRequirement();
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-6">
      <QueryBoundary query={overview}>
        {(o) => (
          <>
            <StatGrid>
              <StatCard
                icon={Flame}
                label="Competências críticas mapeadas"
                value={int(o.criticalMapped)}
                tone="red"
              />
              <StatCard
                icon={Layers}
                label="Requisitos planeados"
                value={int(o.requirements)}
              />
              <StatCard
                icon={Sprout}
                label="Competências emergentes"
                value={int(o.emerging)}
                tone="blue"
                sub={`${o.declining} em declínio`}
              />
              <StatCard
                icon={Target}
                label="Cobertura planeada"
                value={pct(o.plannedCoveragePct)}
                tone="green"
                sub="Requisitos com estratégia definida"
              />
            </StatGrid>
            <Card>
              <CardBody className="space-y-3">
                <SectionTitle
                  title="Procura por horizonte"
                  hint="Pessoas necessárias, somando os requisitos."
                />
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {HORIZONS.map(([k, label]) => (
                    <div key={k} className="rounded-card bg-surface-sunken p-3">
                      <p className="font-body text-xs text-ink-muted">
                        {label}
                      </p>
                      <p className="font-display text-xl font-bold text-ink">
                        {int(o.byHorizon[k])}
                      </p>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>
          </>
        )}
      </QueryBoundary>

      <Card>
        <CardBody className="space-y-4">
          <SectionTitle
            title="Competências necessárias"
            hint="Ordenadas por prioridade: impacto estratégico × dificuldade de obtenção."
            action={
              canEdit && (
                <Button size="sm" onClick={() => setCreating(true)}>
                  <Plus size={14} aria-hidden /> Novo requisito
                </Button>
              )
            }
          />
          <QueryBoundary query={list}>
            {(d) =>
              d.rows.length === 0 ? (
                <EmptyState
                  icon={Target}
                  title="Ainda não há requisitos de competências."
                  description="Indique que competências, a que nível e em que quantidade vão ser precisas."
                  action={
                    canEdit
                      ? {
                          label: 'Novo requisito',
                          onClick: () => setCreating(true),
                        }
                      : undefined
                  }
                />
              ) : (
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeaderCell>Competência</TableHeaderCell>
                      <TableHeaderCell>Âmbito</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Nível
                      </TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Pessoas
                      </TableHeaderCell>
                      <TableHeaderCell>Até</TableHeaderCell>
                      <TableHeaderCell>Tendência</TableHeaderCell>
                      <TableHeaderCell>Estratégia</TableHeaderCell>
                      <TableHeaderCell className="text-right">
                        Prioridade
                      </TableHeaderCell>
                      {canEdit && <TableHeaderCell> </TableHeaderCell>}
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {d.rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-semibold">
                          {r.competency?.name ?? `#${r.competencyId}`}
                        </TableCell>
                        <TableCell>
                          {r.position ??
                            r.initiative ??
                            r.department ??
                            'Organização'}
                        </TableCell>
                        <TableCell className="text-right">
                          {r.requiredLevel}
                        </TableCell>
                        <TableCell className="text-right">
                          {int(r.requiredCount)}
                        </TableCell>
                        <TableCell>{dayLabel(r.horizonDate)}</TableCell>
                        <TableCell>
                          <Badge intent={TREND_INTENT[r.trend]}>
                            {SKILL_TREND[r.trend]}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {r.strategy ? SKILL_STRATEGY[r.strategy] : '—'}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {r.priorityScore}
                        </TableCell>
                        {canEdit && (
                          <TableCell>
                            <Button
                              size="icon"
                              intent="ghostDanger"
                              aria-label="Eliminar requisito"
                              disabled={remove.isPending}
                              onClick={() =>
                                remove.mutate(r.id, {
                                  onSuccess: () =>
                                    toast({
                                      title: 'Requisito eliminado.',
                                      intent: 'success',
                                    }),
                                  onError: (e) =>
                                    toast({
                                      title: errMsg(e),
                                      intent: 'danger',
                                    }),
                                })
                              }
                            >
                              <Trash2 size={14} aria-hidden />
                            </Button>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )
            }
          </QueryBoundary>
        </CardBody>
      </Card>

      {creating && <NewRequirementModal onClose={() => setCreating(false)} />}
    </div>
  );
}

const NEW_REQUIREMENT_MODAL_STEPS = [
  'Competência e âmbito',
  'Necessidade',
  'Notas',
] as const;

function NewRequirementModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const create = useCreateSkillRequirement();
  const { data: lookups } = useWfpLookups();
  const [competencyId, setCompetencyId] = useState('');
  const [scope, setScope] = useState<SkillScope>('DEPARTMENT');
  const [positionId, setPositionId] = useState('');
  const [dept, setDept] = useState<number | undefined>();
  const [initiative, setInitiative] = useState('');
  const [level, setLevel] = useState('3');
  const [count, setCount] = useState('1');
  const [horizon, setHorizon] = useState('');
  const [trend, setTrend] = useState<SkillTrend>('STABLE');
  const [strategy, setStrategy] = useState<SkillStrategy | ''>('');
  const [impact, setImpact] = useState('3');
  const [hard, setHard] = useState('3');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    const comp = optNum(competencyId);
    if (!comp || !horizon) {
      setError('Escolha a competência e a data limite.');
      return;
    }
    create.mutate(
      {
        competencyId: comp,
        scope,
        positionId: scope === 'POSITION' ? optNum(positionId) : undefined,
        departmentId: dept,
        initiative:
          scope === 'INITIATIVE' ? initiative.trim() || undefined : undefined,
        requiredLevel: optNum(level) ?? 3,
        requiredCount: optNum(count) ?? 1,
        horizonDate: new Date(`${horizon}T12:00:00`).toISOString(),
        trend,
        strategy: strategy || undefined,
        strategicImpact: optNum(impact) ?? 3,
        acquisitionHard: optNum(hard) ?? 3,
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast({ title: 'Requisito guardado.', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(errMsg(e)),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && (!comp || !horizon)) {
      return 'Escolha a competência e a data.';
    }
    return '';
  };
  const stepper = useStepper(NEW_REQUIREMENT_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Novo requisito de competência"
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
      wide
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField
          label="Competência (catálogo do módulo Competências)"
          htmlFor="wfp-sk-comp"
        >
          <NativeSelect
            id="wfp-sk-comp"
            className="w-full"
            value={competencyId}
            onChange={(e) => setCompetencyId(e.target.value)}
          >
            <option value="">Selecione…</option>
            {(lookups?.competencies ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Âmbito" htmlFor="wfp-sk-scope">
            <NativeSelect
              id="wfp-sk-scope"
              className="w-full"
              value={scope}
              onChange={(e) => setScope(e.target.value as SkillScope)}
            >
              <option value="DEPARTMENT">Departamento / equipa</option>
              <option value="POSITION">Cargo</option>
              <option value="INITIATIVE">Iniciativa estratégica</option>
            </NativeSelect>
          </FormField>
          <FormField label="Departamento" htmlFor="wfp-sk-dept">
            <DepartmentSelect
              id="wfp-sk-dept"
              value={dept}
              onChange={setDept}
              allLabel="Toda a organização"
            />
          </FormField>
          {scope === 'POSITION' && (
            <FormField label="Cargo" htmlFor="wfp-sk-pos">
              <NativeSelect
                id="wfp-sk-pos"
                className="w-full"
                value={positionId}
                onChange={(e) => setPositionId(e.target.value)}
              >
                <option value="">Selecione…</option>
                {(lookups?.positions ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          )}
          {scope === 'INITIATIVE' && (
            <FormField label="Iniciativa" htmlFor="wfp-sk-init">
              <Input
                id="wfp-sk-init"
                value={initiative}
                onChange={(e) => setInitiative(e.target.value)}
              />
            </FormField>
          )}
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Nível necessário" htmlFor="wfp-sk-level">
            <Input
              id="wfp-sk-level"
              type="number"
              min={1}
              max={10}
              value={level}
              onChange={(e) => setLevel(e.target.value)}
            />
          </FormField>
          <FormField label="Quantas pessoas" htmlFor="wfp-sk-count">
            <Input
              id="wfp-sk-count"
              type="number"
              min={1}
              value={count}
              onChange={(e) => setCount(e.target.value)}
            />
          </FormField>
          <FormField label="Necessário até" htmlFor="wfp-sk-horizon">
            <Input
              id="wfp-sk-horizon"
              type="date"
              value={horizon}
              onChange={(e) => setHorizon(e.target.value)}
            />
          </FormField>
          <FormField label="Tendência" htmlFor="wfp-sk-trend">
            <NativeSelect
              id="wfp-sk-trend"
              className="w-full"
              value={trend}
              onChange={(e) => setTrend(e.target.value as SkillTrend)}
            >
              {Object.entries(SKILL_TREND).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Como obter" htmlFor="wfp-sk-strategy">
            <NativeSelect
              id="wfp-sk-strategy"
              className="w-full"
              value={strategy}
              onChange={(e) =>
                setStrategy(e.target.value as SkillStrategy | '')
              }
            >
              <option value="">Por definir</option>
              {Object.entries(SKILL_STRATEGY).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Impacto estratégico (1–5)" htmlFor="wfp-sk-impact">
            <Input
              id="wfp-sk-impact"
              type="number"
              min={1}
              max={5}
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
            />
          </FormField>
          <FormField
            label="Dificuldade de obtenção (1–5)"
            htmlFor="wfp-sk-hard"
          >
            <Input
              id="wfp-sk-hard"
              type="number"
              min={1}
              max={5}
              value={hard}
              onChange={(e) => setHard(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={2}>
        <FormField label="Notas" htmlFor="wfp-sk-notes">
          <Textarea
            id="wfp-sk-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}
