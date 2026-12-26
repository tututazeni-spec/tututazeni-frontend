// components/labour-relations/SettingsTab.tsx
// Configuração do módulo: prazos legais, regras e catálogos de infrações/sanções por tenant.
// Nada é fixo no código; os prazos legais ficam em branco até serem validados por um jurista.
'use client';

import { useState, type ReactNode } from 'react';
import { FormModal, optNum, optStr } from '@/components/compliance/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  useCreateLrInfraction,
  useCreateLrSanction,
  useLrInfractions,
  useLrSanctions,
  useLrSettings,
  useToggleLrInfraction,
  useToggleLrSanction,
  useUpdateLrSettings,
} from '@/hooks/useLabourRelations';
import { useToast } from '@/providers/ToastProvider';
import { DEADLINE_MODE, SANCTION_KIND, SEVERITY } from './constants';
import type {
  LrDeadlineMode,
  LrSanctionKind,
  LrSettings,
  LrSettingsPatch,
  LrSeverity,
} from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

type NullableNumKey =
  | 'preliminaryAnalysisDays'
  | 'chargeResponseDays'
  | 'decisionDays'
  | 'appealDays'
  | 'prescriptionDays'
  | 'recidivismRelevanceMonths'
  | 'complaintAckDays'
  | 'complaintConclusionDays'
  | 'retentionMonths';

const LEGAL_FIELDS: { key: NullableNumKey; label: string; hint: string }[] = [
  {
    key: 'preliminaryAnalysisDays',
    label: 'Análise preliminar (dias)',
    hint: 'Decidir abrir ou arquivar.',
  },
  {
    key: 'chargeResponseDays',
    label: 'Resposta à nota de culpa (dias)',
    hint: 'Prazo de defesa do colaborador.',
  },
  {
    key: 'decisionDays',
    label: 'Decisão (dias)',
    hint: 'Prazo para decidir após a defesa.',
  },
  {
    key: 'appealDays',
    label: 'Recurso/impugnação (dias)',
    hint: 'Prazo após a comunicação da decisão.',
  },
  {
    key: 'prescriptionDays',
    label: 'Prescrição (dias)',
    hint: 'Prescrição do procedimento.',
  },
  {
    key: 'recidivismRelevanceMonths',
    label: 'Reincidência (meses)',
    hint: 'Janela de relevância do histórico.',
  },
  {
    key: 'complaintAckDays',
    label: 'Receção de denúncia (dias)',
    hint: 'Confirmar a receção ao denunciante.',
  },
  {
    key: 'complaintConclusionDays',
    label: 'Conclusão de denúncia (dias)',
    hint: 'Comunicar a conclusão.',
  },
  {
    key: 'retentionMonths',
    label: 'Retenção (meses)',
    hint: 'Arquivo de processos encerrados.',
  },
];

interface SectionHeaderProps {
  title: string;
  description: string;
  action?: ReactNode;
}

function SectionHeader({ title, description, action }: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 px-6 pt-6">
      <div>
        <h2 className="font-display text-base font-bold text-ink">{title}</h2>
        <p className="font-body text-sm text-ink-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

export function SettingsTab() {
  const settings = useLrSettings();
  return (
    <div className="space-y-6">
      <QueryBoundary
        query={settings}
        errorTitle="Não foi possível carregar a configuração"
      >
        {(s) => <SettingsForm key={s.id} settings={s} />}
      </QueryBoundary>
      <InfractionsCard />
      <SanctionsCard />
    </div>
  );
}

function SettingsForm({ settings }: { settings: LrSettings }) {
  const notify = useToast();
  const update = useUpdateLrSettings();
  const [mode, setMode] = useState<LrDeadlineMode>(settings.deadlineMode);
  const [union, setUnion] = useState(settings.unionModuleEnabled);
  const [anon, setAnon] = useState(settings.anonymousChannelEnabled);
  const [reminder, setReminder] = useState(
    String(settings.reminderDaysBeforeDue),
  );
  const [minGroup, setMinGroup] = useState(
    String(settings.aggregateMinGroupSize),
  );
  const [legal, setLegal] = useState<Record<NullableNumKey, string>>(
    () =>
      Object.fromEntries(
        LEGAL_FIELDS.map((f) => [f.key, settings[f.key]?.toString() ?? '']),
      ) as Record<NullableNumKey, string>,
  );

  const save = () => {
    const patch: LrSettingsPatch = {
      deadlineMode: mode,
      unionModuleEnabled: union,
      anonymousChannelEnabled: anon,
      reminderDaysBeforeDue: optNum(reminder) ?? settings.reminderDaysBeforeDue,
      aggregateMinGroupSize: optNum(minGroup) ?? settings.aggregateMinGroupSize,
    };
    // Campo vazio = «por configurar» (null); só se envia o que mudou.
    for (const f of LEGAL_FIELDS) {
      const v = optNum(legal[f.key]) ?? null;
      if (v !== settings[f.key]) patch[f.key] = v;
    }
    update.mutate(patch, {
      onSuccess: () =>
        notify({ title: 'Configuração guardada', intent: 'success' }),
      onError: (e) =>
        notify({
          title: 'Não foi possível guardar',
          description: e.message,
          intent: 'danger',
        }),
    });
  };

  return (
    <Card>
      <SectionHeader
        title="Regras e prazos"
        description="Os prazos legais ficam em branco até serem validados contra a legislação laboral em vigor."
      />
      <CardBody className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField label="Contagem de prazos" htmlFor="lr-mode">
            <NativeSelect
              id="lr-mode"
              className="w-full"
              value={mode}
              onChange={(e) => setMode(e.target.value as LrDeadlineMode)}
            >
              {Object.entries(DEADLINE_MODE).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Alerta antes do prazo (dias)" htmlFor="lr-rem">
            <Input
              id="lr-rem"
              type="number"
              min={0}
              value={reminder}
              onChange={(e) => setReminder(e.target.value)}
            />
          </FormField>
          <FormField
            label="Mínimo para mostrar agregados"
            htmlFor="lr-min"
            hint="Evita identificar pessoas em números pequenos."
          >
            <Input
              id="lr-min"
              type="number"
              min={2}
              value={minGroup}
              onChange={(e) => setMinGroup(e.target.value)}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {LEGAL_FIELDS.map((f) => (
            <FormField
              key={f.key}
              label={f.label}
              htmlFor={`lr-${f.key}`}
              hint={f.hint}
            >
              <Input
                id={`lr-${f.key}`}
                type="number"
                min={0}
                placeholder="Por configurar"
                value={legal[f.key]}
                onChange={(e) =>
                  setLegal((p) => ({ ...p, [f.key]: e.target.value }))
                }
              />
            </FormField>
          ))}
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={union}
              onChange={(e) => setUnion(e.target.checked)}
            />
            Ativar gestão sindical
          </label>
          <label className="flex items-center gap-2 font-body text-sm text-ink">
            <Checkbox
              checked={anon}
              onChange={(e) => setAnon(e.target.checked)}
            />
            Permitir denúncias anónimas
          </label>
        </div>

        <div className="flex justify-end">
          <Button onClick={save} loading={update.isPending}>
            Guardar configuração
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function InfractionsCard() {
  const list = useLrInfractions();
  const toggle = useToggleLrInfraction();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <SectionHeader
        title="Tipos de infração"
        description="Catálogo do tenant; desative em vez de apagar para não afetar casos existentes."
        action={<Button onClick={() => setOpen(true)}>Novo tipo</Button>}
      />
      <CardBody>
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar as infrações"
        >
          {(rows) =>
            rows.length === 0 ? (
              <p className="font-body text-sm text-ink-muted">
                Ainda não há tipos de infração configurados.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {rows.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-sm font-semibold text-ink">
                        {r.name}
                      </p>
                      <p className="font-body text-xs text-ink-muted">
                        {r.code} · {SEVERITY[r.severity]}
                        {r.prescriptionDays
                          ? ` · prescrição ${r.prescriptionDays} dias`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!r.isActive && <Badge>Inativo</Badge>}
                      <Button
                        intent="ghost"
                        onClick={() =>
                          toggle.mutate({ id: r.id, isActive: !r.isActive })
                        }
                      >
                        {r.isActive ? 'Desativar' : 'Ativar'}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </CardBody>
      {open && <InfractionModal onClose={() => setOpen(false)} />}
    </Card>
  );
}

const INFRACTION_MODAL_STEPS = ['Infração', 'Base legal'] as const;

function InfractionModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateLrInfraction();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [severity, setSeverity] = useState<LrSeverity>('LIGHT');
  const [presc, setPresc] = useState('');
  const [basis, setBasis] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    if (!/^[A-Z0-9_]{2,40}$/.test(code))
      return setError('O código usa letras maiúsculas, números e _.');
    if (!name.trim()) return setError('Indique o nome.');
    create.mutate(
      {
        code,
        name: name.trim(),
        severity,
        prescriptionDays: optNum(presc),
        legalBasis: optStr(basis),
      },
      {
        onSuccess: () => {
          notify({ title: 'Tipo de infração criado', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível guardar.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !/^[A-Z0-9_]{2,40}$/.test(code)) {
      return 'O código usa letras maiúsculas, números e _.';
    }
    if (s === 0 && !name.trim()) return 'Indique o nome.';
    return '';
  };
  const stepper = useStepper(INFRACTION_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Novo tipo de infração"
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Código"
            htmlFor="inf-code"
            hint="Ex.: ABANDONO_POSTO"
          >
            <Input
              id="inf-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </FormField>
          <FormField label="Nome" htmlFor="inf-name">
            <Input
              id="inf-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label="Gravidade" htmlFor="inf-sev">
            <NativeSelect
              id="inf-sev"
              className="w-full"
              value={severity}
              onChange={(e) => setSeverity(e.target.value as LrSeverity)}
            >
              {Object.entries(SEVERITY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Prescrição (dias)"
            htmlFor="inf-presc"
            hint="Vazio = usa a configuração geral."
          >
            <Input
              id="inf-presc"
              type="number"
              min={1}
              value={presc}
              onChange={(e) => setPresc(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField
          label="Base legal"
          htmlFor="inf-basis"
          hint="Texto livre, validado por jurista."
        >
          <Input
            id="inf-basis"
            value={basis}
            onChange={(e) => setBasis(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}

function SanctionsCard() {
  const list = useLrSanctions();
  const toggle = useToggleLrSanction();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <SectionHeader
        title="Tipos de sanção"
        description="Nenhuma sanção é aplicada automaticamente: quando há impacto salarial, gera-se só uma proposta para confirmação humana."
        action={<Button onClick={() => setOpen(true)}>Novo tipo</Button>}
      />
      <CardBody>
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar as sanções"
        >
          {(rows) =>
            rows.length === 0 ? (
              <p className="font-body text-sm text-ink-muted">
                Ainda não há tipos de sanção configurados.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {rows.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-sm font-semibold text-ink">
                        {r.name}
                      </p>
                      <p className="font-body text-xs text-ink-muted">
                        {r.code} · {SANCTION_KIND[r.kind]}
                        {r.maxDurationDays
                          ? ` · até ${r.maxDurationDays} dias`
                          : ''}
                        {r.generatesPayrollProposal
                          ? ' · gera proposta para a folha'
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {!r.isActive && <Badge>Inativo</Badge>}
                      <Button
                        intent="ghost"
                        onClick={() =>
                          toggle.mutate({ id: r.id, isActive: !r.isActive })
                        }
                      >
                        {r.isActive ? 'Desativar' : 'Ativar'}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </CardBody>
      {open && <SanctionModal onClose={() => setOpen(false)} />}
    </Card>
  );
}

const SANCTION_MODAL_STEPS = ['Sanção', 'Regras'] as const;

function SanctionModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateLrSanction();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<LrSanctionKind>('WARNING');
  const [maxDays, setMaxDays] = useState('');
  const [relevance, setRelevance] = useState('');
  const [proposal, setProposal] = useState(false);
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    if (!/^[A-Z0-9_]{2,40}$/.test(code))
      return setError('O código usa letras maiúsculas, números e _.');
    if (!name.trim()) return setError('Indique o nome.');
    create.mutate(
      {
        code,
        name: name.trim(),
        kind,
        maxDurationDays: optNum(maxDays),
        relevanceMonths: optNum(relevance),
        generatesPayrollProposal: proposal,
      },
      {
        onSuccess: () => {
          notify({ title: 'Tipo de sanção criado', intent: 'success' });
          onClose();
        },
        onError: (e) => setError(e.message || 'Não foi possível guardar.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !/^[A-Z0-9_]{2,40}$/.test(code)) {
      return 'O código usa letras maiúsculas, números e _.';
    }
    if (s === 0 && !name.trim()) return 'Indique o nome.';
    return '';
  };
  const stepper = useStepper(SANCTION_MODAL_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title="Novo tipo de sanção"
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Código"
            htmlFor="san-code"
            hint="Ex.: ADVERTENCIA_ESCRITA"
          >
            <Input
              id="san-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
            />
          </FormField>
          <FormField label="Nome" htmlFor="san-name">
            <Input
              id="san-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </FormField>
          <FormField label="Natureza" htmlFor="san-kind">
            <NativeSelect
              id="san-kind"
              className="w-full"
              value={kind}
              onChange={(e) => setKind(e.target.value as LrSanctionKind)}
            >
              {Object.entries(SANCTION_KIND).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Duração máxima (dias)" htmlFor="san-max">
            <Input
              id="san-max"
              type="number"
              min={1}
              value={maxDays}
              onChange={(e) => setMaxDays(e.target.value)}
            />
          </FormField>
          <FormField
            label="Relevância para reincidência (meses)"
            htmlFor="san-rel"
          >
            <Input
              id="san-rel"
              type="number"
              min={1}
              value={relevance}
              onChange={(e) => setRelevance(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={proposal}
            onChange={(e) => setProposal(e.target.checked)}
          />
          Gera proposta para Payroll/Assiduidade (confirmação humana)
        </label>
      </StepPanel>
    </FormModal>
  );
}
