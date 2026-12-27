// components/compliance/RetentionTab.tsx
// Aba 17.9 — Retenção documental: regras por tipo de documento, pré-visualização «o que será
// tratado», fila em duas fases (marcar → tratar depois do período de segurança), registo de
// execuções e legal holds (que suspendem tudo, incluindo a eliminação a pedido do titular).

'use client';

import { useState } from 'react';
import { Archive } from 'lucide-react';
import {
  useCreateHold,
  useDeleteRetentionRule,
  useLegalHolds,
  useReleaseCandidate,
  useReleaseHold,
  useRetentionCandidates,
  useRetentionLogs,
  useRetentionPreview,
  useRetentionRules,
  useRunRetention,
  useSaveRetentionRule,
} from '@/hooks/useCompliance';
import { formatDate, formatDateTime } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import {
  CANDIDATE_STATUS,
  DOC_CATEGORY,
  HOLD_TARGET,
  RETENTION_ACTION,
  RETENTION_TARGET,
} from './constants';
import {
  FormModal,
  SectionTitle,
  StatusPill,
  dayToIso,
  optStr,
} from './shared';
import type { RetentionRule } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

const SECTIONS = [
  { value: 'rules', label: 'Regras' },
  { value: 'queue', label: 'Fila' },
  { value: 'holds', label: 'Legal holds' },
  { value: 'logs', label: 'Execuções' },
] as const;
type Section = (typeof SECTIONS)[number]['value'];

export interface RetentionTabProps {
  canManage: boolean;
}

export function RetentionTab({ canManage }: RetentionTabProps) {
  const [section, setSection] = useState<Section>('rules');
  return (
    <div className="space-y-5">
      <PeriodPills
        label="Secção de retenção"
        options={SECTIONS}
        value={section}
        onChange={setSection}
      />
      <p className="font-body text-xs text-ink-muted">
        Nunca se elimina nada com um legal hold ativo. A eliminação é feita em
        duas fases: o documento é marcado e só é tratado depois do período de
        segurança definido nas definições do módulo. Tudo fica no audit trail.
      </p>
      {section === 'rules' && <Rules canManage={canManage} />}
      {section === 'queue' && <Queue canManage={canManage} />}
      {section === 'holds' && <Holds canManage={canManage} />}
      {section === 'logs' && <Logs />}
    </div>
  );
}

// ─── Regras ───────────────────────────────────────────────────────────────

function Rules({ canManage }: { canManage: boolean }) {
  const notify = useToast();
  const confirm = useConfirm();
  const rules = useRetentionRules();
  const run = useRunRetention();
  const remove = useDeleteRetentionRule();
  const [form, setForm] = useState<{ edit?: RetentionRule } | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const execute = async (r: RetentionRule, phase: 'MARK' | 'EXECUTE') => {
    if (phase === 'EXECUTE') {
      const ok = await confirm({
        title: `${RETENTION_ACTION[r.action]} agora`,
        message:
          'Vão ser tratados todos os documentos marcados que já passaram o período de segurança.',
        confirmLabel: 'Executar',
        destructive: r.action === 'DELETE',
      });
      if (!ok) return;
    }
    run.mutate(
      { id: r.id, phase },
      {
        onSuccess: () =>
          notify({
            title:
              phase === 'MARK' ? 'Documentos marcados' : 'Execução concluída',
            description: 'Veja o resultado em Execuções.',
            intent: 'success',
          }),
      },
    );
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setForm({})}>
            + Nova regra
          </Button>
        </div>
      )}
      <QueryBoundary
        query={rules}
        errorTitle="Não foi possível carregar as regras"
      >
        {(data) =>
          data.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="Sem regras de retenção"
              description="Defina quanto tempo se conserva cada tipo de documento e o que fazer depois."
              action={
                canManage
                  ? { label: 'Nova regra', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <Table aria-label="Regras de retenção">
              <TableHead>
                <tr>
                  <TableHeaderCell>Regra</TableHeaderCell>
                  <TableHeaderCell>Aplica-se a</TableHeaderCell>
                  <TableHeaderCell>Prazo</TableHeaderCell>
                  <TableHeaderCell>Depois</TableHeaderCell>
                  <TableHeaderCell>Fila</TableHeaderCell>
                  <TableHeaderCell>
                    <span className="sr-only">Ações</span>
                  </TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {data.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-semibold">
                      {r.name}
                      {!r.active && (
                        <span className="ml-2 text-xs font-normal text-ink-muted">
                          (desativada)
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {RETENTION_TARGET[r.target]}
                      {r.documentCategory
                        ? ` · ${DOC_CATEGORY[r.documentCategory] ?? r.documentCategory}`
                        : ''}
                    </TableCell>
                    <TableCell>{r.retentionMonths} meses</TableCell>
                    <TableCell>{RETENTION_ACTION[r.action]}</TableCell>
                    <TableCell>
                      {r.marked} marcados · {r.blocked} bloqueados ·{' '}
                      {r.executed} tratados
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          size="xs"
                          intent="ghost"
                          onClick={() => setPreviewId(r.id)}
                        >
                          Pré-visualizar
                        </Button>
                        {canManage && r.active && (
                          <>
                            <Button
                              size="xs"
                              intent="secondary"
                              loading={run.isPending}
                              onClick={() => void execute(r, 'MARK')}
                            >
                              Marcar
                            </Button>
                            <Button
                              size="xs"
                              intent="secondary"
                              loading={run.isPending}
                              onClick={() => void execute(r, 'EXECUTE')}
                            >
                              Tratar
                            </Button>
                          </>
                        )}
                        {canManage && (
                          <>
                            <Button
                              size="xs"
                              intent="ghost"
                              onClick={() => setForm({ edit: r })}
                            >
                              Editar
                            </Button>
                            <Button
                              size="xs"
                              intent="ghostDanger"
                              onClick={async () => {
                                const ok = await confirm({
                                  title: 'Eliminar regra',
                                  message:
                                    'A fila associada é removida com ela.',
                                  confirmLabel: 'Eliminar',
                                  destructive: true,
                                });
                                if (ok) remove.mutate(r.id);
                              }}
                            >
                              Eliminar
                            </Button>
                          </>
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
      {previewId && (
        <PreviewModal id={previewId} onClose={() => setPreviewId(null)} />
      )}
      {form && <RuleForm rule={form.edit} onClose={() => setForm(null)} />}
    </div>
  );
}

function PreviewModal({ id, onClose }: { id: string; onClose: () => void }) {
  const preview = useRetentionPreview(id);
  return (
    <FormModal
      title="O que será tratado"
      description="Pré-visualização: nada é alterado."
      onClose={onClose}
      onSubmit={() => undefined}
      readOnly
    >
      <QueryBoundary
        query={preview}
        errorTitle="Não foi possível calcular a pré-visualização"
      >
        {(p) => (
          <div className="space-y-3">
            {p.globalHold && (
              <AlertCard
                compact
                variant="warning"
                title="Retenção suspensa por um legal hold global"
                message="Enquanto estiver ativo, nada é marcado nem tratado."
              />
            )}
            <p className="font-body text-sm text-ink">
              Regra <strong>{p.rule.name}</strong>: documentos criados antes de{' '}
              <strong>{formatDate(p.cutoff)}</strong> ({p.rule.retentionMonths}{' '}
              meses).
            </p>
            <ul className="font-body text-sm text-ink">
              <li>
                A marcar agora: <strong>{p.toMark}</strong>
              </li>
              <li>
                Bloqueados por legal hold: <strong>{p.blockedByHold}</strong>
              </li>
              <li>
                Já na fila: {p.queue.MARKED ?? 0} marcados,{' '}
                {p.queue.BLOCKED ?? 0} bloqueados, {p.queue.EXECUTED ?? 0}{' '}
                tratados
              </li>
            </ul>
            {p.sample.length > 0 && (
              <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                {p.sample.map((s) => (
                  <li
                    key={s.id}
                    className="flex justify-between gap-3 px-3 py-2 font-body text-sm"
                  >
                    <span className="truncate text-ink">{s.label}</span>
                    <span className="shrink-0 text-ink-muted">
                      {formatDate(s.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </QueryBoundary>
    </FormModal>
  );
}

const RULE_FORM_STEPS = ['Regra', 'Base legal'] as const;

function RuleForm({
  rule: r,
  onClose,
}: {
  rule?: RetentionRule;
  onClose: () => void;
}) {
  const notify = useToast();
  const [name, setName] = useState(r?.name ?? '');
  const [target, setTarget] = useState<string>(r?.target ?? 'DOCUMENT');
  const [category, setCategory] = useState(r?.documentCategory ?? '');
  const [months, setMonths] = useState(String(r?.retentionMonths ?? 60));
  const [basis, setBasis] = useState(r?.legalBasis ?? '');
  const [action, setAction] = useState<string>(r?.action ?? 'ARCHIVE');
  const [active, setActive] = useState(r?.active ?? true);
  const [error, setError] = useState('');
  const save = useSaveRetentionRule(r?.id);

  const submit = () => {
    setError('');
    const m = Number(months);
    if (!name.trim()) return setError('Indique o nome da regra.');
    if (!Number.isInteger(m) || m < 1 || m > 1200) {
      return setError('O prazo tem de ser entre 1 e 1200 meses.');
    }
    save.mutate(
      {
        name: name.trim(),
        target,
        documentCategory: category || undefined,
        retentionMonths: m,
        legalBasis: optStr(basis),
        action,
        active,
      },
      {
        onSuccess: () => {
          notify({
            title: r ? 'Regra atualizada' : 'Regra criada',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível guardar a regra.'),
      },
    );
  };

  const validateStep = (s: number): string => {
    if (s === 0 && !name.trim()) return 'Indique o nome da regra.';
    if (s === 0) {
      const m = Number(months);
      if (!Number.isInteger(m) || m < 1 || m > 1200) {
        return 'O prazo tem de ser entre 1 e 1200 meses.';
      }
    }
    return '';
  };
  const stepper = useStepper(RULE_FORM_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={r ? 'Editar regra' : 'Nova regra de retenção'}
      description="Os recibos de vencimento seguem a lei fiscal e os dados pessoais de ex-colaboradores têm a sua própria retenção em Definições › Privacidade."
      onClose={onClose}
      onSubmit={submit}
      pending={save.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Nome *" htmlFor="rr-name">
          <Input
            id="rr-name"
            value={name}
            maxLength={200}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Aplica-se a" htmlFor="rr-target">
            <NativeSelect
              id="rr-target"
              className="w-full"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            >
              {Object.entries(RETENTION_TARGET).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Categoria"
            htmlFor="rr-cat"
            hint="Vazio = todas as categorias."
          >
            <NativeSelect
              id="rr-cat"
              className="w-full"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">— Todas —</option>
              {Object.entries(DOC_CATEGORY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Conservar durante (meses) *" htmlFor="rr-months">
            <Input
              id="rr-months"
              type="number"
              min={1}
              max={1200}
              value={months}
              onChange={(e) => setMonths(e.target.value)}
            />
          </FormField>
          <FormField label="Depois do prazo" htmlFor="rr-action">
            <NativeSelect
              id="rr-action"
              className="w-full"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            >
              {Object.entries(RETENTION_ACTION).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Base legal do prazo" htmlFor="rr-basis">
          <Input
            id="rr-basis"
            value={basis}
            maxLength={300}
            onChange={(e) => setBasis(e.target.value)}
          />
        </FormField>
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Regra ativa (corre todas as noites)
        </label>
      </StepPanel>
    </FormModal>
  );
}

// ─── Fila ─────────────────────────────────────────────────────────────────

function Queue({ canManage }: { canManage: boolean }) {
  const notify = useToast();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const list = useRetentionCandidates({
    page,
    limit: 15,
    status: status || undefined,
  });
  const release = useReleaseCandidate();

  return (
    <div className="space-y-4">
      <NativeSelect
        aria-label="Filtrar a fila por estado"
        density="sm"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1);
        }}
      >
        <option value="">Todos os estados</option>
        {Object.entries(CANDIDATE_STATUS).map(([v, c]) => (
          <option key={v} value={v}>
            {c.label}
          </option>
        ))}
      </NativeSelect>
      <QueryBoundary query={list} errorTitle="Não foi possível carregar a fila">
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="Fila vazia"
              description="Ainda não há documentos marcados."
              variant="inline"
            />
          ) : (
            <>
              <Table aria-label="Fila de retenção">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Documento</TableHeaderCell>
                    <TableHeaderCell>Regra</TableHeaderCell>
                    <TableHeaderCell>Marcado</TableHeaderCell>
                    <TableHeaderCell>Tratar a partir de</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                    <TableHeaderCell>
                      <span className="sr-only">Ações</span>
                    </TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-semibold">
                        {c.label ?? `#${c.targetId}`}
                      </TableCell>
                      <TableCell>
                        {c.rule.name} (
                        {RETENTION_ACTION[c.rule.action].toLowerCase()})
                      </TableCell>
                      <TableCell>{formatDate(c.markedAt)}</TableCell>
                      <TableCell>{formatDate(c.executeAfter)}</TableCell>
                      <TableCell>
                        <StatusPill map={CANDIDATE_STATUS} value={c.status} />
                        {c.blockedReason && (
                          <span
                            className="block max-w-56 truncate font-body text-xs text-ink-muted"
                            title={c.blockedReason}
                          >
                            {c.blockedReason}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {canManage &&
                          (c.status === 'MARKED' || c.status === 'BLOCKED') && (
                            <Button
                              size="xs"
                              intent="ghost"
                              loading={release.isPending}
                              onClick={() =>
                                release.mutate(c.id, {
                                  onSuccess: () =>
                                    notify({
                                      title: 'Documento mantido',
                                      intent: 'success',
                                    }),
                                })
                              }
                            >
                              Manter
                            </Button>
                          )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
              />
            </>
          )
        }
      </QueryBoundary>
    </div>
  );
}

// ─── Legal holds ──────────────────────────────────────────────────────────

function Holds({ canManage }: { canManage: boolean }) {
  const notify = useToast();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [onlyActive, setOnlyActive] = useState(true);
  const [creating, setCreating] = useState(false);
  const list = useLegalHolds({
    page,
    limit: 10,
    activeOnly: onlyActive ? 'true' : undefined,
  });
  const release = useReleaseHold();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 font-body text-sm text-ink">
          <Checkbox
            checked={onlyActive}
            onChange={(e) => {
              setOnlyActive(e.target.checked);
              setPage(1);
            }}
          />
          Só os em vigor
        </label>
        {canManage && (
          <Button size="sm" onClick={() => setCreating(true)}>
            + Novo legal hold
          </Button>
        )}
      </div>
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os legal holds"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={Archive}
              title="Sem legal holds"
              description="Use um legal hold para suspender a eliminação durante um litígio ou uma auditoria."
              variant="inline"
            />
          ) : (
            <>
              <Table aria-label="Legal holds">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Motivo</TableHeaderCell>
                    <TableHeaderCell>Âmbito</TableHeaderCell>
                    <TableHeaderCell>Desde</TableHeaderCell>
                    <TableHeaderCell>Até</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                    <TableHeaderCell>
                      <span className="sr-only">Ações</span>
                    </TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((h) => (
                    <TableRow key={h.id}>
                      <TableCell className="max-w-72 font-semibold">
                        {h.reason}
                      </TableCell>
                      <TableCell>
                        {h.targetType
                          ? `${HOLD_TARGET[h.targetType] ?? h.targetType} #${h.targetId}`
                          : 'Toda a retenção'}
                      </TableCell>
                      <TableCell>{formatDate(h.activeFrom)}</TableCell>
                      <TableCell>
                        {h.activeUntil
                          ? formatDate(h.activeUntil)
                          : 'Sem prazo'}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`rounded-pill px-2.5 py-0.5 text-xs font-semibold ${h.inForce ? 'bg-warning-subtle text-warning-ink' : 'bg-surface-sunken text-ink-muted'}`}
                        >
                          {h.releasedAt
                            ? 'Libertado'
                            : h.inForce
                              ? 'Em vigor'
                              : 'Terminado'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {canManage && h.inForce && (
                          <Button
                            size="xs"
                            intent="ghost"
                            loading={release.isPending}
                            onClick={async () => {
                              const ok = await confirm({
                                title: 'Libertar legal hold',
                                message:
                                  'A retenção volta a poder tratar os documentos abrangidos.',
                                confirmLabel: 'Libertar',
                              });
                              if (!ok) return;
                              release.mutate(h.id, {
                                onSuccess: () =>
                                  notify({
                                    title: 'Legal hold libertado',
                                    intent: 'success',
                                  }),
                              });
                            }}
                          >
                            Libertar
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination
                page={meta.page}
                totalPages={meta.totalPages}
                onPageChange={setPage}
              />
            </>
          )
        }
      </QueryBoundary>
      {creating && <HoldForm onClose={() => setCreating(false)} />}
    </div>
  );
}

function HoldForm({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const create = useCreateHold();
  const [reason, setReason] = useState('');
  const [targetType, setTargetType] = useState('');
  const [targetId, setTargetId] = useState('');
  const [until, setUntil] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    if (!reason.trim()) return setError('Indique o motivo do legal hold.');
    if (targetType && !targetId.trim())
      return setError('Indique o número do alvo.');
    create.mutate(
      {
        reason: reason.trim(),
        targetType: targetType || undefined,
        targetId: targetType ? targetId.trim() : undefined,
        activeUntil: dayToIso(until),
      },
      {
        onSuccess: () => {
          notify({ title: 'Legal hold criado', intent: 'success' });
          onClose();
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível criar o legal hold.'),
      },
    );
  };

  return (
    <FormModal
      title="Novo legal hold"
      description="Suspende a eliminação do que abrange, até o libertar ou até à data indicada."
      onClose={onClose}
      onSubmit={submit}
      pending={create.isPending}
      error={error}
    >
      <FormField label="Motivo *" htmlFor="lh-reason">
        <Textarea
          id="lh-reason"
          rows={3}
          maxLength={2000}
          className="w-full"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Âmbito"
          htmlFor="lh-type"
          hint="Sem alvo, suspende toda a retenção."
        >
          <NativeSelect
            id="lh-type"
            className="w-full"
            value={targetType}
            onChange={(e) => setTargetType(e.target.value)}
          >
            <option value="">Toda a retenção</option>
            {Object.entries(HOLD_TARGET).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        {targetType && (
          <FormField label="Número do alvo *" htmlFor="lh-id">
            <Input
              id="lh-id"
              value={targetId}
              inputMode="numeric"
              onChange={(e) => setTargetId(e.target.value)}
            />
          </FormField>
        )}
        <FormField label="Até (opcional)" htmlFor="lh-until">
          <Input
            id="lh-until"
            type="date"
            value={until}
            onChange={(e) => setUntil(e.target.value)}
          />
        </FormField>
      </div>
    </FormModal>
  );
}

// ─── Execuções ────────────────────────────────────────────────────────────

function Logs() {
  const [page, setPage] = useState(1);
  const list = useRetentionLogs({ page, limit: 15 });
  return (
    <QueryBoundary
      query={list}
      errorTitle="Não foi possível carregar as execuções"
    >
      {({ data, meta }) =>
        data.length === 0 ? (
          <EmptyState
            icon={Archive}
            title="Sem execuções"
            description="Ainda não correu nenhuma regra."
            variant="inline"
          />
        ) : (
          <>
            <SectionTitle title="Registo de execuções" />
            <Table aria-label="Execuções de retenção">
              <TableHead>
                <tr>
                  <TableHeaderCell>Quando</TableHeaderCell>
                  <TableHeaderCell>Regra</TableHeaderCell>
                  <TableHeaderCell>Fase</TableHeaderCell>
                  <TableHeaderCell>Marcados</TableHeaderCell>
                  <TableHeaderCell>Tratados</TableHeaderCell>
                  <TableHeaderCell>Bloqueados</TableHeaderCell>
                  <TableHeaderCell>Resultado</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {data.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>{formatDateTime(l.runAt)}</TableCell>
                    <TableCell className="font-semibold">
                      {l.rule?.name ?? '—'}
                    </TableCell>
                    <TableCell>
                      {l.phase === 'MARK' ? 'Marcar' : 'Tratar'}
                    </TableCell>
                    <TableCell>{l.marked}</TableCell>
                    <TableCell>{l.executed}</TableCell>
                    <TableCell>{l.blocked}</TableCell>
                    <TableCell
                      className={
                        l.result === 'OK'
                          ? 'text-success-ink'
                          : 'text-danger-ink'
                      }
                    >
                      {l.result === 'OK' ? 'Concluída' : l.result}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pagination
              page={meta.page}
              totalPages={meta.totalPages}
              onPageChange={setPage}
            />
          </>
        )
      }
    </QueryBoundary>
  );
}
