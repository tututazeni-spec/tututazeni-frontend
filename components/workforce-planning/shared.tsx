// components/workforce-planning/shared.tsx
// Peças partilhadas pelas abas do módulo 12: StatCard local, seletores de departamento/competência,
// botões de ação do fluxo de aprovação e ajudantes de formulário. Sem lógica de negócio.
'use client';

import { useState, type ReactNode } from 'react';
import { History } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { FormModal } from '@/components/compliance/shared';
import { useWfpLookups } from '@/hooks/useWorkforcePlanning';
import { cn } from '@/lib/cn';
import { dayLabel } from './format';
import type { ApprovalEntry, WorkflowAction } from './types';

export {
  FormModal,
  SectionTitle,
  ErrorNote,
  StatusPill,
  optNum,
  optStr,
} from '@/components/compliance/shared';

type Tone = 'navy' | 'green' | 'orange' | 'red' | 'blue';

const TONE: Record<Tone, string> = {
  navy: 'bg-brand text-white',
  green: 'bg-success-subtle text-success-ink',
  orange: 'bg-warning-subtle text-warning-ink',
  red: 'bg-danger-subtle text-danger-ink',
  blue: 'bg-info-subtle text-info-ink',
};

/** KPI do módulo: ícone num badge colorido, número grande e etiqueta discreta. */
export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = 'navy',
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub?: string;
  tone?: Tone;
}) {
  return (
    <Card className="rounded-panel transition-shadow duration-200 hover:shadow-lg">
      <CardBody className="flex items-start gap-3 p-4">
        <span
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-card',
            TONE[tone],
          )}
        >
          <Icon size={20} strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-display text-2xl font-bold leading-tight text-ink">
            {value}
          </p>
          <p className="font-body text-xs text-ink-muted">{label}</p>
          {sub && (
            <p className="mt-0.5 font-body text-xs text-ink-faint">{sub}</p>
          )}
        </div>
      </CardBody>
    </Card>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {children}
    </div>
  );
}

/** Seletor de departamento alimentado pelo âmbito do perfil (GET /overview/lookups). */
export function DepartmentSelect({
  value,
  onChange,
  allLabel = 'Todos os departamentos',
  id,
  required,
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  allLabel?: string;
  id?: string;
  required?: boolean;
}) {
  const { data } = useWfpLookups();
  return (
    <NativeSelect
      id={id}
      className="w-full"
      value={value ?? ''}
      required={required}
      onChange={(e) =>
        onChange(e.target.value ? Number(e.target.value) : undefined)
      }
    >
      <option value="">{allLabel}</option>
      {(data?.departments ?? []).map((d) => (
        <option key={d.id} value={d.id}>
          {d.name}
        </option>
      ))}
    </NativeSelect>
  );
}

export function useDepartmentName(): (id: number | null | undefined) => string {
  const { data } = useWfpLookups();
  const map = new Map((data?.departments ?? []).map((d) => [d.id, d.name]));
  return (id) =>
    id == null ? 'Organização' : (map.get(id) ?? `Departamento ${id}`);
}

const ACTION_LABEL: Record<WorkflowAction, string> = {
  SUBMIT: 'Submeter para revisão',
  VALIDATE: 'Validar (Finanças)',
  APPROVE: 'Aprovar',
  REJECT: 'Rejeitar',
  RETURN: 'Devolver',
  ACTIVATE: 'Tornar vigente',
  ARCHIVE: 'Arquivar',
};

export const actionLabel = (a: WorkflowAction): string => ACTION_LABEL[a];

/** Botões do fluxo de aprovação conforme o estado e os perfis do utilizador. */
export function nextActions(
  status: string,
  kind: 'PLAN' | 'BUDGET',
  perms: { manage: boolean; approve: boolean },
): WorkflowAction[] {
  const out: WorkflowAction[] = [];
  if ((status === 'DRAFT' || status === 'REJECTED') && perms.manage)
    out.push('SUBMIT');
  if (status === 'IN_REVIEW' && kind === 'BUDGET' && perms.manage)
    out.push('VALIDATE');
  if (
    status === (kind === 'BUDGET' ? 'VALIDATED' : 'IN_REVIEW') &&
    perms.approve
  )
    out.push('APPROVE');
  if ((status === 'IN_REVIEW' || status === 'VALIDATED') && perms.approve)
    out.push('REJECT');
  if ((status === 'IN_REVIEW' || status === 'VALIDATED') && perms.manage)
    out.push('RETURN');
  if (status === 'APPROVED' && perms.manage) out.push('ACTIVATE');
  if (status !== 'ARCHIVED' && status !== 'DRAFT' && perms.manage)
    out.push('ARCHIVE');
  return out;
}

export function ActionBar({
  actions,
  pending,
  onAct,
}: {
  actions: WorkflowAction[];
  pending?: boolean;
  onAct: (a: WorkflowAction) => void;
}) {
  if (!actions.length) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((a) => (
        <Button
          key={a}
          size="sm"
          intent={a === 'REJECT' || a === 'ARCHIVE' ? 'secondary' : 'primary'}
          disabled={pending}
          onClick={() => onAct(a)}
        >
          {actionLabel(a)}
        </Button>
      ))}
    </div>
  );
}

const DECISION_LABEL: Record<string, string> = {
  SUBMITTED: 'Submetido',
  VALIDATED: 'Validado',
  APPROVED: 'Aprovado',
  REJECTED: 'Rejeitado',
  RETURNED: 'Devolvido',
};

/** Histórico de decisões de uma versão/necessidade/orçamento. */
export function ApprovalTrail({ items }: { items: ApprovalEntry[] }) {
  if (!items.length) return null;
  return (
    <div className="space-y-1.5">
      <p className="flex items-center gap-1.5 font-body text-xs font-semibold text-ink-muted">
        <History size={14} aria-hidden /> Histórico
      </p>
      <ul className="space-y-1">
        {items.map((a) => (
          <li key={a.id} className="font-body text-xs text-ink-muted">
            <span className="font-semibold text-ink">
              {DECISION_LABEL[a.decision] ?? a.decision}
            </span>{' '}
            · {dayLabel(a.createdAt)}
            {a.comment ? ` — ${a.comment.replace(/^\[[A-Z]+\]\s?/, '')}` : ''}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Barra horizontal simples (valor/máximo) para rankings e comparações. */
export function MiniBar({
  value,
  max,
  tone = 'navy',
}: {
  value: number;
  max: number;
  tone?: 'navy' | 'orange' | 'red' | 'green';
}) {
  const w = max > 0 ? Math.max(2, Math.min(100, (value / max) * 100)) : 0;
  const color = {
    navy: 'bg-brand',
    orange: 'bg-warning',
    red: 'bg-danger',
    green: 'bg-success',
  }[tone];
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-sunken">
      <div
        className={cn('h-full rounded-full', color)}
        style={{ width: `${w}%` }}
      />
    </div>
  );
}

/** Mensagem de erro legível a partir de um erro desconhecido. */
export function errMsg(
  e: unknown,
  fallback = 'Não foi possível concluir a ação.',
): string {
  if (e instanceof Error && e.message) return e.message;
  return fallback;
}

export const THIS_YEAR = new Date().getFullYear();

/** Pede um motivo (rejeitar, devolver, cancelar) — substitui prompts nativos do browser. */
export function ReasonModal({
  title,
  onClose,
  onSubmit,
  pending,
}: {
  title: string;
  onClose: () => void;
  onSubmit: (reason: string) => void;
  pending?: boolean;
}) {
  const [reason, setReason] = useState('');
  return (
    <FormModal
      title={title}
      onClose={onClose}
      onSubmit={() => reason.trim() && onSubmit(reason.trim())}
      pending={pending}
      submitDisabled={!reason.trim()}
      submitLabel="Confirmar"
    >
      <FormField label="Motivo" htmlFor="wfp-reason">
        <Textarea
          id="wfp-reason"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </FormModal>
  );
}
