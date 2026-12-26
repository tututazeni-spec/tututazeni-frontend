// components/certificates/RulesTab.tsx
// Regras de emissão por curso ou evento: modo (automático / manual / mediante
// aprovação), critérios e validade. Só ADMIN/RH criam ou alteram; o backend
// valida de novo (critérios, limites, atividade existente).

'use client';

import { useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Check as CheckIcon,
  ChevronRight,
  ClipboardCheck,
  Plus,
  Settings,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDate } from '@/lib/format';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { QueryError } from '@/components/ui/QueryError';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { BannerCard } from './BannerCard';
import { describeCriteria, KIND_LABEL, MODE_LABEL } from './labels';
import type {
  ActivityKind,
  CertificateRuleView,
  IssueMode,
  RuleCriteria,
  TemplateSummaryRow,
} from './types';
import { Checkbox } from '@/components/ui/Checkbox';
import {
  ModalSteps,
  StepFooter,
  StepPanel,
  useStepper,
} from '@/components/ui/Stepper';

interface FormState {
  activityKind: 'COURSE' | 'EVENT';
  activityId: string;
  mode: IssueMode;
  requireFullCompletion: boolean;
  minScore: string;
  minAttendancePct: string;
  requirePracticalPass: boolean;
  requireInstructorApproval: boolean;
  requireManagerApproval: boolean;
  validityDays: string;
  /** '' = não escolhido (fica o corporativo clássico). */
  templateId: string;
  active: boolean;
}

const EMPTY: FormState = {
  activityKind: 'COURSE',
  activityId: '',
  mode: 'AUTOMATIC',
  requireFullCompletion: true,
  minScore: '',
  minAttendancePct: '',
  requirePracticalPass: false,
  requireInstructorApproval: false,
  requireManagerApproval: false,
  validityDays: '',
  templateId: '',
  active: true,
};

const MODE_ITEMS = (Object.keys(MODE_LABEL) as IssueMode[]).map((m) => ({
  value: m,
  label: MODE_LABEL[m],
}));

const KIND_ITEMS = [
  { value: 'COURSE', label: KIND_LABEL.COURSE },
  { value: 'EVENT', label: KIND_LABEL.EVENT },
];

function fromRule(r: CertificateRuleView): FormState {
  return {
    activityKind: r.activityKind === 'EVENT' ? 'EVENT' : 'COURSE',
    activityId: String(r.activityId),
    mode: r.mode,
    requireFullCompletion: !!r.criteria.requireFullCompletion,
    minScore:
      r.criteria.minScore !== undefined ? String(r.criteria.minScore) : '',
    minAttendancePct:
      r.criteria.minAttendancePct !== undefined
        ? String(r.criteria.minAttendancePct)
        : '',
    requirePracticalPass: !!r.criteria.requirePracticalPass,
    requireInstructorApproval: !!r.criteria.requireInstructorApproval,
    requireManagerApproval: !!r.criteria.requireManagerApproval,
    validityDays: r.validityDays ? String(r.validityDays) : '',
    templateId: r.templateId ?? '',
    active: r.active,
  };
}

function toCriteria(f: FormState): RuleCriteria {
  const c: RuleCriteria = {};
  if (f.requireFullCompletion) c.requireFullCompletion = true;
  if (f.minScore !== '') c.minScore = Number(f.minScore);
  if (f.minAttendancePct !== '')
    c.minAttendancePct = Number(f.minAttendancePct);
  if (f.requirePracticalPass) c.requirePracticalPass = true;
  if (f.requireInstructorApproval) c.requireInstructorApproval = true;
  if (f.requireManagerApproval) c.requireManagerApproval = true;
  return c;
}

function validate(f: FormState): string | null {
  if (!f.activityId)
    return 'Escolha o curso ou o evento a que a regra se aplica.';
  const c = toCriteria(f);
  if (Object.keys(c).length === 0)
    return 'Defina pelo menos um critério de emissão.';
  for (const [label, v] of [
    ['A nota mínima', f.minScore],
    ['A presença mínima', f.minAttendancePct],
  ] as const) {
    if (
      v !== '' &&
      !(Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100)
    ) {
      return `${label} tem de ser um número inteiro entre 0 e 100.`;
    }
  }
  if (
    f.validityDays !== '' &&
    !(
      Number.isInteger(Number(f.validityDays)) &&
      Number(f.validityDays) >= 1 &&
      Number(f.validityDays) <= 3650
    )
  ) {
    return 'A validade tem de ser um número de dias entre 1 e 3650.';
  }
  return null;
}

interface CheckProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

function Check({ id, label, checked, onChange }: CheckProps) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm text-ink">
      <Checkbox
        id={id}

        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

const RULE_FORM_MODAL_STEPS = [
  'Âmbito',
  'Requisitos',
  'Validade e modelo',
] as const;

function RuleFormModal({
  initial,
  onClose,
}: {
  initial: CertificateRuleView | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState<FormState>(
    initial ? fromRule(initial) : EMPTY,
  );
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<FormState>) =>
    setForm((f) => ({ ...f, ...patch }));

  const path = form.activityKind === 'COURSE' ? '/courses' : '/events';
  const listParams = { limit: 100 };
  const activities = useApiQuery<{ data: { id: number; title: string }[] }>(
    [...queryKeys.certificates.all, 'activities', form.activityKind],
    path,
    {
      params: listParams,
      staleTime: STALE_TIME.SEMI_STATIC,
      enabled: !initial,
    },
  );
  const activityItems = (activities.data?.data ?? []).map((a) => ({
    value: String(a.id),
    label: a.title,
  }));

  const templates = useApiQuery<TemplateSummaryRow[]>(
    queryKeys.certificates.templates(),
    '/certificates/templates',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const templateItems = (templates.data ?? []).map((t) => ({
    value: t.id,
    label: t.name,
  }));

  const save = useApiMutation(
    () =>
      apiClient.put('/certificates/rules', {
        activityKind: form.activityKind,
        activityId: Number(form.activityId),
        mode: form.mode,
        criteria: toCriteria(form),
        validityDays:
          form.validityDays === '' ? undefined : Number(form.validityDays),
        ...(form.templateId ? { templateId: form.templateId } : {}),
        active: form.active,
      }),
    {
      invalidateKeys: [
        queryKeys.certificates.rules(),
        queryKeys.certificates.history({}),
      ],
      onSuccess: () => {
        toast({ title: 'Regra de emissão guardada.', intent: 'success' });
        onClose();
      },
      onError: (e) => setError(e.message),
    },
  );

  function submit() {
    const problem = validate(form);
    setError(problem);
    if (!problem) save.mutate(undefined);
  }

  const stepper = useStepper(RULE_FORM_MODAL_STEPS);
  return (
    <Modal open onOpenChange={(o) => !o && onClose()}>
      <ModalContent
        title={initial ? 'Editar regra de emissão' : 'Nova regra de emissão'}
        description="Define quando o certificado é emitido e que requisitos são verificados."
        navyHeader
      >
        <ModalSteps stepper={stepper} />
        <div className="space-y-4">
          {error && (
            <AlertCard
              variant="danger"
              title="Não foi possível guardar"
              message={error}
              compact
            />
          )}

          <StepPanel stepper={stepper} index={0}>
            {initial ? (
              <p className="text-sm text-ink">
                {KIND_LABEL[initial.activityKind]}:{' '}
                <strong>
                  {initial.activityTitle ?? `#${initial.activityId}`}
                </strong>
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Aplica-se a" htmlFor="rule-kind">
                  <Select
                    items={KIND_ITEMS}
                    value={form.activityKind}
                    onValueChange={(v) =>
                      set({
                        activityKind: v as 'COURSE' | 'EVENT',
                        activityId: '',
                      })
                    }
                  />
                </FormField>
                <FormField label="Atividade" htmlFor="rule-activity">
                  <Select
                    items={activityItems}
                    value={form.activityId}
                    onValueChange={(v) => set({ activityId: v })}
                    placeholder="Escolher…"
                  />
                </FormField>
              </div>
            )}

            <FormField label="Modo de emissão" htmlFor="rule-mode">
              <Select
                items={MODE_ITEMS}
                value={form.mode}
                onValueChange={(v) => set({ mode: v as IssueMode })}
              />
            </FormField>
          </StepPanel>
          <StepPanel stepper={stepper} index={1}>
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium text-ink">
                Critérios
              </legend>
              <Check
                id="c-completion"
                label="Conteúdo obrigatório concluído"
                checked={form.requireFullCompletion}
                onChange={(v) => set({ requireFullCompletion: v })}
              />
              <Check
                id="c-practical"
                label="Avaliação prática aprovada"
                checked={form.requirePracticalPass}
                onChange={(v) => set({ requirePracticalPass: v })}
              />
              <Check
                id="c-instructor"
                label="Aprovação do instrutor"
                checked={form.requireInstructorApproval}
                onChange={(v) => set({ requireInstructorApproval: v })}
              />
              <Check
                id="c-manager"
                label="Aprovação do gestor"
                checked={form.requireManagerApproval}
                onChange={(v) => set({ requireManagerApproval: v })}
              />
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                <FormField label="Nota mínima (%)" htmlFor="c-score">
                  <Input
                    id="c-score"
                    type="number"
                    min={0}
                    max={100}
                    value={form.minScore}
                    onChange={(e) => set({ minScore: e.target.value })}
                  />
                </FormField>
                <FormField label="Presença mínima (%)" htmlFor="c-attendance">
                  <Input
                    id="c-attendance"
                    type="number"
                    min={0}
                    max={100}
                    value={form.minAttendancePct}
                    onChange={(e) => set({ minAttendancePct: e.target.value })}
                  />
                </FormField>
              </div>
            </fieldset>
          </StepPanel>
          <StepPanel stepper={stepper} index={2}>
            <FormField
              label="Validade (dias)"
              htmlFor="rule-validity"
              hint="Deixe vazio para um certificado sem expiração."
            >
              <Input
                id="rule-validity"
                type="number"
                min={1}
                max={3650}
                value={form.validityDays}
                onChange={(e) => set({ validityDays: e.target.value })}
              />
            </FormField>

            <FormField
              label="Modelo de certificado"
              htmlFor="rule-template"
              hint="Sem escolha, usa o Corporativo clássico."
            >
              <Select
                items={templateItems}
                value={form.templateId}
                onValueChange={(v) => set({ templateId: v })}
                placeholder="Corporativo clássico (predefinido)"
              />
            </FormField>

            <Check
              id="rule-active"
              label="Regra activa"
              checked={form.active}
              onChange={(v) => set({ active: v })}
            />
          </StepPanel>
          <StepFooter stepper={stepper} onCancel={onClose}>
            <Button onClick={submit} disabled={save.isPending}>
              {save.isPending ? 'A guardar…' : 'Guardar regra'}
            </Button>
          </StepFooter>
        </div>
      </ModalContent>
    </Modal>
  );
}

/** Lâmpada incandescente realista: vidro com brilho, filamento e casquilho metálico. */
function RuleIllustration() {
  return (
    <svg
      viewBox="0 0 120 160"
      className="h-[84px] w-[63px]"
      role="presentation"
    >
      <defs>
        <radialGradient id="rule-glow" cx="50%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#FFF3B0" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#FFD84D" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rule-glass" cx="42%" cy="34%" r="70%">
          <stop offset="0%" stopColor="#FFFBE0" />
          <stop offset="45%" stopColor="#FFE680" />
          <stop offset="100%" stopColor="#F2B705" />
        </radialGradient>
        <linearGradient id="rule-metal" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#7C8794" />
          <stop offset="35%" stopColor="#E6EBF0" />
          <stop offset="65%" stopColor="#B8C1CB" />
          <stop offset="100%" stopColor="#66707C" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="52" r="52" fill="url(#rule-glow)" />
      <path
        d="M60 6C36 6 18 24 18 47c0 14 6 23 14 32 5 6 8 11 8 17v4h40v-4c0-6 3-11 8-17 8-9 14-18 14-32C102 24 84 6 60 6Z"
        fill="url(#rule-glass)"
        stroke="#FFFFFF"
        strokeOpacity="0.55"
        strokeWidth="1.5"
      />
      <path
        d="M52 100V78c-3-2-6-6-6-10M68 100V78c3-2 6-6 6-10"
        stroke="#8A6A12"
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M46 68c3-9 8-9 11 0s8 9 11 0 4-5 6 0"
        stroke="#FF9F1A"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M30 34c4-11 14-19 26-21"
        stroke="#FFFFFF"
        strokeOpacity="0.85"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <rect
        x="39"
        y="100"
        width="42"
        height="9"
        rx="2"
        fill="url(#rule-metal)"
      />
      <rect
        x="40"
        y="109"
        width="40"
        height="9"
        rx="2"
        fill="url(#rule-metal)"
      />
      <rect
        x="41"
        y="118"
        width="38"
        height="9"
        rx="2"
        fill="url(#rule-metal)"
      />
      <path d="M48 127h24l-4 11H52Z" fill="#3A424C" />
      <rect x="53" y="138" width="14" height="6" rx="2" fill="#2A3038" />
    </svg>
  );
}

export function RulesTab({ canEdit }: { canEdit: boolean }) {
  const templates = useApiQuery<TemplateSummaryRow[]>(
    queryKeys.certificates.templates(),
    '/certificates/templates',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  const templateName = (id: string | null) =>
    id
      ? (templates.data?.find((t) => t.id === id)?.name ??
        'Modelo personalizado')
      : 'Corporativo clássico';
  const [editing, setEditing] = useState<CertificateRuleView | 'new' | null>(
    null,
  );
  const { data, isLoading, error, refetch } = useApiQuery<
    CertificateRuleView[]
  >(queryKeys.certificates.rules(), '/certificates/rules', {
    staleTime: STALE_TIME.DYNAMIC,
  });

  if (isLoading) return <Skeleton rows={3} />;
  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-ink-muted">
          Cursos e eventos sem regra própria emitem o certificado quando o
          conteúdo está concluído (cursos) ou a presença está confirmada
          (eventos).
        </p>
        {canEdit && (
          <Button onClick={() => setEditing('new')}>
            <Plus size={14} strokeWidth={1.75} />
            Nova regra
          </Button>
        )}
      </div>

      {!data || data.length === 0 ? (
        <EmptyState
          title="Sem regras configuradas"
          description="Ainda não há regras de emissão personalizadas."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {data.map((r) => (
            <BannerCard
              key={r.id}
              src="/images/regras .jpeg"
              box={[30, 25, 1542, 843]}
              split={0.44}
            >
              <div className="flex h-full flex-col justify-between py-[2.5%] pr-[3%]">
                {/* 1. Título */}
                <h3 className="break-words font-display text-[10.5cqh] font-extrabold leading-[1.05]">
                  {r.activityTitle ??
                    `${KIND_LABEL[r.activityKind as ActivityKind]} #${r.activityId}`}
                </h3>

                {/* 2. Emissão, modelo e estado */}
                <dl className="grid grid-cols-[auto_1fr_auto] gap-x-[4cqh]">
                  <div>
                    <dt className="text-[3.1cqh] uppercase tracking-wide text-white/65">
                      Emissão
                    </dt>
                    <dd className="text-[4.4cqh] font-semibold">
                      {MODE_LABEL[r.mode]}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-[3.1cqh] uppercase tracking-wide text-white/65">
                      Modelo
                    </dt>
                    <dd className="truncate text-[4.4cqh] font-semibold">
                      {templateName(r.templateId)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[3.1cqh] uppercase tracking-wide text-white/65">
                      Estado
                    </dt>
                    <dd className="flex items-center gap-[1.1cqh] text-[4.4cqh] font-semibold">
                      <span
                        className={`h-[2.8cqh] w-[2.8cqh] rounded-full ${r.active ? 'bg-emerald-300' : 'bg-white/60'}`}
                      />
                      {r.active ? 'Activa' : 'Inactiva'}
                    </dd>
                  </div>
                </dl>

                {/* 3. Critérios */}
                <div>
                  <div className="h-px w-full bg-white/20">
                    <div className="h-px w-1/6 bg-[#16A34A]" />
                  </div>
                  <ul className="mt-[1cqh] divide-y divide-white/15">
                    {describeCriteria(r.criteria).map((c) => {
                      const Icon = /Conteúdo/.test(c)
                        ? CheckIcon
                        : /Nota|Presença/.test(c)
                          ? BarChart3
                          : ClipboardCheck;
                      return (
                        <li
                          key={c}
                          className="flex items-center gap-[2.5cqh] py-[0.8cqh]"
                        >
                          <span className="flex h-[8cqh] w-[8cqh] shrink-0 items-center justify-center rounded-full bg-[#14346F]">
                            <Icon
                              className="h-[4.2cqh] w-[4.2cqh]"
                              strokeWidth={2}
                            />
                          </span>
                          <span className="text-[4.6cqh] font-semibold leading-tight">
                            {c}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* 4. Validade e acção */}
                <div className="flex items-end justify-between gap-[2.1cqh]">
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setEditing(r)}
                      aria-label="Editar regra"
                      className="inline-flex shrink-0 items-center gap-[1.7cqh] whitespace-nowrap rounded-full border-2 border-white/85 px-[4.2cqh] py-[2cqh] text-[5cqh] font-semibold text-white transition-colors hover:bg-white hover:text-[#0F1F3D]"
                    >
                      <Settings className="h-[6cqh] w-[6cqh]" strokeWidth={2} />
                      Configurar Regras
                      <ChevronRight
                        className="h-[6cqh] w-[6cqh]"
                        strokeWidth={2}
                      />
                    </button>
                  )}
                  <div className="ml-auto space-y-[0.4cqh] text-right text-[3.6cqh] text-white/80">
                    <div className="flex items-center justify-end gap-[1.1cqh]">
                      <CalendarDays
                        className="h-[4cqh] w-[4cqh]"
                        strokeWidth={1.75}
                      />
                      {r.validityDays
                        ? `Validade ${r.validityDays} dias`
                        : 'Sem expiração'}
                    </div>
                    <div>Actualizada em {formatDate(r.updatedAt)}</div>
                  </div>
                </div>
              </div>
            </BannerCard>
          ))}
        </div>
      )}

      {editing && (
        <RuleFormModal
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}
