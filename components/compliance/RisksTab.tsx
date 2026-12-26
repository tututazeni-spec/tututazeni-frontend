// components/compliance/RisksTab.tsx
// Aba 17.8 — Gestão de riscos: matriz de calor 5×5 (probabilidade × impacto), lista com filtros,
// ficha com plano de mitigação e as origens graves (constatações críticas, incidentes) que ainda
// não têm risco. O nível é calculado no servidor; risco alto/crítico exige responsável e revisão.

'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  useDeleteRisk,
  useRiskFromSource,
  useRiskMatrix,
  useRiskStatus,
  useRiskSuggestions,
  useRisks,
  useSaveRisk,
  useSyncRisks,
} from '@/hooks/useCompliance';
import { useDebounce } from '@/hooks/useDebounce';
import { formatDate } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import type { ExportFormat } from '@/lib/tableExport';
import { fetchAllPages, useComplianceExport } from './useComplianceExport';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Pagination } from '@/components/ui/Pagination';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SearchInput } from '@/components/ui/SearchInput';
import { Textarea } from '@/components/ui/Textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import {
  RISK_CATEGORY,
  RISK_CELL_CLS,
  RISK_LEVEL,
  RISK_STATUS,
} from './constants';
import {
  FormModal,
  PlainText,
  SectionTitle,
  StatusPill,
  dayToIso,
  optStr,
} from './shared';
import type { Risk, RiskLevel, RiskStatus } from './types';
import { StepPanel, useStepper } from '@/components/ui/Stepper';

const PAGE_SIZE = 10;

const LEVEL_FILTERS: { value: RiskLevel | 'ALL'; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'CRITICAL', label: 'Críticos' },
  { value: 'HIGH', label: 'Altos' },
  { value: 'MEDIUM', label: 'Médios' },
  { value: 'LOW', label: 'Baixos' },
];

export interface RisksTabProps {
  canManage: boolean;
}

export function RisksTab({ canManage }: RisksTabProps) {
  const [level, setLevel] = useState<RiskLevel | 'ALL'>('ALL');
  const [cell, setCell] = useState<{
    probability: number;
    impact: number;
  } | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [shown, setShown] = useState<Risk | null>(null);
  const [form, setForm] = useState<{ edit?: Risk } | null>(null);
  const q = useDebounce(search);

  const { exporting, run: runExport } = useComplianceExport('risks');
  const exportList = (format: ExportFormat) =>
    runExport(format, async () => {
      const rows = await fetchAllPages<Risk>('/compliance/risks', {
        level: level === 'ALL' ? undefined : level,
        probability: cell?.probability,
        impact: cell?.impact,
        q: q.trim() || undefined,
      });
      return {
        title: 'Registo de riscos de conformidade',
        headers: [
          'Risco',
          'Categoria',
          'Probabilidade',
          'Impacto',
          'Pontuação',
          'Nível',
          'Responsável',
          'Revisão até',
          'Estado',
        ],
        rows: rows.map((r) => [
          r.title,
          RISK_CATEGORY[r.category],
          r.probability,
          r.impact,
          r.score,
          RISK_LEVEL[r.level].label,
          r.ownerName ?? '',
          r.reviewDueAt ? formatDate(r.reviewDueAt) : '',
          RISK_STATUS[r.status].label,
        ]),
      };
    });

  const list = useRisks({
    page,
    limit: PAGE_SIZE,
    level: level === 'ALL' ? undefined : level,
    probability: cell?.probability,
    impact: cell?.impact,
    q: q.trim() || undefined,
  });

  return (
    <div className="space-y-6">
      <Matrix
        selected={cell}
        onSelect={(c) => {
          setCell(c);
          setPage(1);
        }}
      />
      {canManage && <Suggestions />}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <PeriodPills
          label="Nível do risco"
          options={LEVEL_FILTERS}
          value={level}
          onChange={(v) => {
            setLevel(v);
            setPage(1);
          }}
        />
        <div className="flex items-center gap-3">
          <SearchInput
            aria-label="Pesquisar riscos"
            placeholder="Pesquisar por título"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <ExportMenu loading={exporting} onExport={exportList} />
          {canManage && (
            <Button size="sm" onClick={() => setForm({})}>
              + Registar risco
            </Button>
          )}
        </div>
      </div>
      {cell && (
        <p className="font-body text-xs text-ink-muted">
          Filtrado pela célula probabilidade {cell.probability} × impacto{' '}
          {cell.impact}.{' '}
          <Button size="xs" intent="ghost" onClick={() => setCell(null)}>
            Limpar
          </Button>
        </p>
      )}

      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os riscos"
      >
        {({ data, meta }) =>
          data.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="Sem riscos"
              description="Registe os riscos de conformidade para os acompanhar na matriz."
              action={
                canManage
                  ? { label: 'Registar risco', onClick: () => setForm({}) }
                  : undefined
              }
            />
          ) : (
            <>
              <Table aria-label="Riscos de conformidade">
                <TableHead>
                  <tr>
                    <TableHeaderCell>Risco</TableHeaderCell>
                    <TableHeaderCell>Categoria</TableHeaderCell>
                    <TableHeaderCell>P × I</TableHeaderCell>
                    <TableHeaderCell>Nível</TableHeaderCell>
                    <TableHeaderCell>Responsável</TableHeaderCell>
                    <TableHeaderCell>Revisão</TableHeaderCell>
                    <TableHeaderCell>Estado</TableHeaderCell>
                  </tr>
                </TableHead>
                <TableBody>
                  {data.map((r) => (
                    <TableRow
                      key={r.id}
                      className="cursor-pointer"
                      tabIndex={0}
                      onClick={() => setShown(r)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') setShown(r);
                      }}
                    >
                      <TableCell className="font-semibold">{r.title}</TableCell>
                      <TableCell>{RISK_CATEGORY[r.category]}</TableCell>
                      <TableCell>
                        {r.probability} × {r.impact} = {r.score}
                      </TableCell>
                      <TableCell>
                        <StatusPill map={RISK_LEVEL} value={r.level} />
                      </TableCell>
                      <TableCell>{r.ownerName ?? '—'}</TableCell>
                      <TableCell>
                        {r.reviewDueAt ? formatDate(r.reviewDueAt) : '—'}
                      </TableCell>
                      <TableCell>
                        <StatusPill map={RISK_STATUS} value={r.status} />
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

      {shown && (
        <RiskDetail
          risk={shown}
          canManage={canManage}
          onClose={() => setShown(null)}
          onEdit={(r) => {
            setShown(null);
            setForm({ edit: r });
          }}
        />
      )}
      {form && <RiskForm risk={form.edit} onClose={() => setForm(null)} />}
    </div>
  );
}

// ─── Matriz de calor ──────────────────────────────────────────────────────

function Matrix({
  selected,
  onSelect,
}: {
  selected: { probability: number; impact: number } | null;
  onSelect: (c: { probability: number; impact: number } | null) => void;
}) {
  const matrix = useRiskMatrix();
  return (
    <section className="space-y-3">
      <SectionTitle
        title="Matriz de riscos"
        hint="Probabilidade (linhas) × impacto (colunas). Clique numa célula para filtrar a lista."
      />
      <QueryBoundary
        query={matrix}
        errorTitle="Não foi possível carregar a matriz"
      >
        {(m) => (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            <div className="overflow-x-auto">
              <table
                className="border-separate border-spacing-1.5 font-body text-sm"
                aria-label="Matriz de riscos 5 por 5"
              >
                <thead>
                  <tr>
                    <th className="text-xs font-semibold text-ink-muted">
                      P \ I
                    </th>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <th
                        key={i}
                        className="text-xs font-semibold text-ink-muted"
                      >
                        {i}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[...m.cells].reverse().map((row) => (
                    <tr key={row[0].probability}>
                      <th className="pr-1 text-xs font-semibold text-ink-muted">
                        {row[0].probability}
                      </th>
                      {row.map((c) => {
                        const active =
                          selected?.probability === c.probability &&
                          selected?.impact === c.impact;
                        return (
                          <td key={c.impact}>
                            <Button
                              type="button"
                              intent="ghost"
                              aria-pressed={active}
                              aria-label={`Probabilidade ${c.probability}, impacto ${c.impact}: ${c.count} riscos`}
                              onClick={() =>
                                onSelect(
                                  active
                                    ? null
                                    : {
                                        probability: c.probability,
                                        impact: c.impact,
                                      },
                                )
                              }
                              className={`h-14 w-14 rounded-control text-base font-bold ${RISK_CELL_CLS[c.level]} ${active ? 'ring-2 ring-brand' : ''}`}
                            >
                              {c.count > 0 ? c.count : ''}
                            </Button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="space-y-2 font-body text-sm">
              {(['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'] as RiskLevel[]).map(
                (lv) => (
                  <li key={lv} className="flex items-center gap-2">
                    <StatusPill map={RISK_LEVEL} value={lv} />
                    <span className="text-ink">
                      {
                        m.totals[
                          lv.toLowerCase() as
                            'critical' | 'high' | 'medium' | 'low'
                        ]
                      }{' '}
                      riscos abertos
                    </span>
                  </li>
                ),
              )}
              {m.totals.overdueReview > 0 && (
                <li className="text-danger-ink">
                  {m.totals.overdueReview} com a revisão em atraso
                </li>
              )}
            </ul>
          </div>
        )}
      </QueryBoundary>
    </section>
  );
}

// ─── Origens graves sem risco ─────────────────────────────────────────────

function Suggestions() {
  const notify = useToast();
  const suggestions = useRiskSuggestions();
  const fromSource = useRiskFromSource();
  const sync = useSyncRisks();

  const items = [
    ...(suggestions.data?.findings ?? []).map((s) => ({
      ...s,
      kind: 'Constatação de auditoria',
    })),
    ...(suggestions.data?.incidents ?? []).map((s) => ({
      ...s,
      kind: 'Incidente',
    })),
  ];
  if (items.length === 0) return null;

  return (
    <section className="space-y-3 rounded-card border border-border bg-surface p-4">
      <SectionTitle
        title="Origens graves ainda sem risco"
        hint="Constatações altas/críticas e incidentes graves. As críticas entram sozinhas de hora a hora."
        action={
          <Button
            size="sm"
            intent="secondary"
            loading={sync.isPending}
            onClick={() =>
              sync.mutate(undefined, {
                onSuccess: (r) =>
                  notify({
                    title: r.created
                      ? `${r.created} risco(s) criado(s)`
                      : 'Nada novo a criar',
                    intent: 'success',
                  }),
              })
            }
          >
            Sincronizar agora
          </Button>
        }
      />
      <ul className="divide-y divide-border">
        {items.slice(0, 6).map((s) => (
          <li
            key={`${s.sourceType}:${s.sourceId}`}
            className="flex flex-wrap items-center justify-between gap-3 py-2"
          >
            <div className="min-w-0">
              <p className="truncate font-body text-sm font-semibold text-ink">
                {s.title}
              </p>
              <p className="font-body text-xs text-ink-muted">
                {s.kind} · {s.reference} · {formatDate(s.detectedAt)}
              </p>
            </div>
            <Button
              size="sm"
              intent="secondary"
              loading={fromSource.isPending}
              onClick={() =>
                fromSource.mutate(
                  { sourceType: s.sourceType, sourceId: s.sourceId },
                  {
                    onSuccess: () =>
                      notify({ title: 'Risco registado', intent: 'success' }),
                  },
                )
              }
            >
              Registar risco
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ─── Ficha e formulário ───────────────────────────────────────────────────

const STATUS_ACTIONS: { status: RiskStatus; label: string }[] = [
  { status: 'MITIGATING', label: 'Em mitigação' },
  { status: 'ACCEPTED', label: 'Aceitar risco' },
  { status: 'CLOSED', label: 'Fechar' },
  { status: 'IDENTIFIED', label: 'Reabrir' },
];

function RiskDetail({
  risk: r,
  canManage,
  onClose,
  onEdit,
}: {
  risk: Risk;
  canManage: boolean;
  onClose: () => void;
  onEdit: (r: Risk) => void;
}) {
  const notify = useToast();
  const confirm = useConfirm();
  const setStatus = useRiskStatus();
  const remove = useDeleteRisk();
  const [error, setError] = useState('');

  return (
    <FormModal
      title={r.title}
      description={`${RISK_CATEGORY[r.category]} · ${r.probability} × ${r.impact} = ${r.score}`}
      onClose={onClose}
      onSubmit={() => undefined}
      readOnly
      error={error}
    >
      <div className="flex flex-wrap gap-2">
        <StatusPill map={RISK_LEVEL} value={r.level} />
        <StatusPill map={RISK_STATUS} value={r.status} />
      </div>
      {r.description && <PlainText text={r.description} />}
      <dl className="grid gap-3 font-body text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-ink-muted">Responsável</dt>
          <dd className="font-medium text-ink">{r.ownerName ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Revisão até</dt>
          <dd className="font-medium text-ink">
            {r.reviewDueAt ? formatDate(r.reviewDueAt) : '—'}
          </dd>
        </div>
      </dl>
      <div>
        <p className="text-xs text-ink-muted">Plano de mitigação</p>
        {r.mitigationPlan ? (
          <PlainText text={r.mitigationPlan} />
        ) : (
          <p className="font-body text-sm text-ink-muted">Ainda sem plano.</p>
        )}
      </div>
      {r.sourceType && (
        <p className="font-body text-xs text-ink-muted">
          Criado automaticamente a partir de{' '}
          {r.sourceType === 'SECURITY_INCIDENT'
            ? 'um incidente de segurança'
            : 'uma constatação de auditoria'}
          .
        </p>
      )}
      {canManage && (
        <div className="flex flex-wrap gap-2">
          {STATUS_ACTIONS.filter((a) => a.status !== r.status).map((a) => (
            <Button
              key={a.status}
              type="button"
              size="sm"
              intent="secondary"
              loading={setStatus.isPending}
              onClick={() =>
                setStatus.mutate(
                  { id: r.id, status: a.status },
                  {
                    onSuccess: () => {
                      notify({ title: 'Estado atualizado', intent: 'success' });
                      onClose();
                    },
                    onError: (e) => setError(e.message),
                  },
                )
              }
            >
              {a.label}
            </Button>
          ))}
          <Button
            type="button"
            size="sm"
            intent="ghost"
            onClick={() => onEdit(r)}
          >
            Editar
          </Button>
          <Button
            type="button"
            size="sm"
            intent="ghostDanger"
            onClick={async () => {
              const ok = await confirm({
                title: 'Eliminar risco',
                message: 'A acção fica no audit trail.',
                confirmLabel: 'Eliminar',
                destructive: true,
              });
              if (!ok) return;
              remove.mutate(r.id, {
                onSuccess: () => {
                  notify({ title: 'Risco eliminado', intent: 'success' });
                  onClose();
                },
                onError: (e) => setError(e.message),
              });
            }}
          >
            Eliminar
          </Button>
        </div>
      )}
    </FormModal>
  );
}

function levelOf(score: number): RiskLevel {
  if (score >= 17) return 'CRITICAL';
  if (score >= 10) return 'HIGH';
  if (score >= 5) return 'MEDIUM';
  return 'LOW';
}

const RISK_FORM_STEPS = ['Avaliação', 'Descrição e mitigação'] as const;

function RiskForm({ risk: r, onClose }: { risk?: Risk; onClose: () => void }) {
  const notify = useToast();
  const [title, setTitle] = useState(r?.title ?? '');
  const [description, setDescription] = useState(r?.description ?? '');
  const [category, setCategory] = useState<string>(r?.category ?? 'LEGAL');
  const [probability, setProbability] = useState(String(r?.probability ?? 3));
  const [impact, setImpact] = useState(String(r?.impact ?? 3));
  const [ownerId, setOwnerId] = useState<number | undefined>(
    r?.ownerId ?? undefined,
  );
  const [reviewDueAt, setReviewDueAt] = useState(
    r?.reviewDueAt?.slice(0, 10) ?? '',
  );
  const [plan, setPlan] = useState(r?.mitigationPlan ?? '');
  const [error, setError] = useState('');
  const save = useSaveRisk(r?.id);

  const score = Number(probability) * Number(impact);
  const level = levelOf(score);
  const strict = level === 'HIGH' || level === 'CRITICAL';

  const submit = () => {
    setError('');
    if (!title.trim()) return setError('Indique o título do risco.');
    if (strict && (!ownerId || !reviewDueAt)) {
      return setError(
        'Um risco alto ou crítico exige responsável e data de revisão.',
      );
    }
    save.mutate(
      {
        title: title.trim(),
        description: optStr(description),
        category,
        probability: Number(probability),
        impact: Number(impact),
        ownerId,
        mitigationPlan: optStr(plan),
        reviewDueAt: dayToIso(reviewDueAt),
      },
      {
        onSuccess: () => {
          notify({
            title: r ? 'Risco atualizado' : 'Risco registado',
            intent: 'success',
          });
          onClose();
        },
        onError: (e) =>
          setError(e.message || 'Não foi possível guardar o risco.'),
      },
    );
  };

  const scale = [1, 2, 3, 4, 5];
  const validateStep = (s: number): string => {
    if (s === 0 && !title.trim()) return 'Indique o título do risco.';
    return '';
  };
  const stepper = useStepper(RISK_FORM_STEPS, validateStep);
  return (
    <FormModal
      stepper={stepper}
      title={r ? 'Editar risco' : 'Registar risco'}
      description="O nível calcula-se por probabilidade × impacto."
      onClose={onClose}
      onSubmit={submit}
      pending={save.isPending}
      error={error}
    >
      <StepPanel stepper={stepper} index={0}>
        <FormField label="Título *" htmlFor="rk-title">
          <Input
            id="rk-title"
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-4">
          <FormField label="Categoria" htmlFor="rk-cat">
            <NativeSelect
              id="rk-cat"
              className="w-full"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {Object.entries(RISK_CATEGORY).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Probabilidade (1-5)" htmlFor="rk-p">
            <NativeSelect
              id="rk-p"
              className="w-full"
              value={probability}
              onChange={(e) => setProbability(e.target.value)}
            >
              {scale.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Impacto (1-5)" htmlFor="rk-i">
            <NativeSelect
              id="rk-i"
              className="w-full"
              value={impact}
              onChange={(e) => setImpact(e.target.value)}
            >
              {scale.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <div className="flex flex-col gap-1.5">
            <span className="font-body text-xs font-medium text-ink">
              Nível
            </span>
            <span className="pt-2">
              <StatusPill map={RISK_LEVEL} value={level} />
              <span className="ml-2 font-body text-xs text-ink-muted">
                {score}
              </span>
            </span>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label={strict ? 'Responsável *' : 'Responsável'}
            htmlFor="rk-owner"
          >
            <EmployeePicker
              id="rk-owner"
              value={ownerId}
              initialLabel={r?.ownerName ?? undefined}
              onChange={setOwnerId}
            />
          </FormField>
          <FormField
            label={strict ? 'Revisão até *' : 'Revisão até'}
            htmlFor="rk-review"
          >
            <Input
              id="rk-review"
              type="date"
              value={reviewDueAt}
              onChange={(e) => setReviewDueAt(e.target.value)}
            />
          </FormField>
        </div>
      </StepPanel>
      <StepPanel stepper={stepper} index={1}>
        <FormField label="Descrição" htmlFor="rk-desc">
          <Textarea
            id="rk-desc"
            rows={3}
            maxLength={5000}
            className="w-full"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </FormField>
        <FormField label="Plano de mitigação" htmlFor="rk-plan">
          <Textarea
            id="rk-plan"
            rows={3}
            maxLength={5000}
            className="w-full"
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
          />
        </FormField>
      </StepPanel>
    </FormModal>
  );
}
