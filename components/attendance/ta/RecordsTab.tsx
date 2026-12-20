// components/attendance/ta/RecordsTab.tsx
// Aba 8.2 — Gestão de assiduidade: apuramento diário, folha de ponto mensal, justificações e
// fecho de período (bloqueia alterações e envia os dados à folha de salários).

'use client';

import { useMemo, useState } from 'react';
import {
  CalendarDays,
  FileCheck2,
  FileText,
  Lock,
  RefreshCcw,
  Users,
  Clock3,
  Filter,
  Upload,
  UserX,
  X,
} from 'lucide-react';
import {
  downloadTaExport,
  useTa,
  useTaMutation,
} from '@/hooks/useTimeAttendance';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Select } from '@/components/ui/Select';
import { FormField } from '@/components/ui/FormField';
import { KpiCard } from '@/components/ui/KpiCard';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import { PeriodPills } from '@/components/ui/Pills';
import { BANNER_ACTION, BANNER_GHOST, TaBanner } from './TaBanner';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import {
  DepartmentSelect,
  KpiGrid,
  Section,
  SimpleTable,
  TD,
  TaModal,
  balanceClass,
} from './shared';
import { TA_ADMIN_ROLES, TA_MANAGER_ROLES, TA_READ_ROLES } from './constants';
import {
  DAY_STATUS_BADGE,
  DAY_STATUS_SOLID,
  REQUEST_STATUS_BADGE,
  fmtMin,
  monthRange,
  shortDate,
  timeOf,
  todayYmd,
} from './format';
import type {
  AttKpis,
  ClosePreview,
  DayStatus,
  DaysResponse,
  Justification,
  JustificationType,
  Paginated,
  PeriodClose,
  SheetResponse,
} from './types';

type View = 'DAILY' | 'SHEET' | 'JUSTIFICATIONS' | 'CLOSE';

const PAGE_SIZE = 25;
const MAX_FILES = 5;

export function RecordsTab() {
  const isReader = useHasRole(TA_READ_ROLES);
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const [view, setView] = useState<View>(isReader ? 'DAILY' : 'SHEET');
  const options = useMemo(
    () =>
      [
        ...(isReader
          ? [{ value: 'DAILY' as View, label: 'Vista diária' }]
          : []),
        { value: 'SHEET' as View, label: 'Folha de ponto' },
        { value: 'JUSTIFICATIONS' as View, label: 'Justificações' },
        ...(isAdmin
          ? [{ value: 'CLOSE' as View, label: 'Fecho de período' }]
          : []),
      ] as const,
    [isReader, isAdmin],
  );

  return (
    <div className="space-y-4">
      {isReader && <RecordsKpis />}
      <PeriodPills
        label="Vista"
        options={options}
        value={view}
        onChange={setView}
      />
      {view === 'DAILY' && <DailyView />}
      {view === 'SHEET' && <SheetView />}
      {view === 'JUSTIFICATIONS' && <JustificationsView />}
      {view === 'CLOSE' && <CloseView />}
    </div>
  );
}

function RecordsKpis() {
  const month = monthRange(todayYmd());
  const kpis = useTa<AttKpis>('/records/kpis', {
    from: month.from,
    to: month.to,
  });
  return (
    <QueryBoundary
      query={kpis}
      errorTitle="Não foi possível carregar os indicadores"
    >
      {(k) => (
        <KpiGrid>
          <DonutStatCard
            label="Taxa de presença"
            value={k.presenceRate}
            sub="no mês"
          />
          <DonutStatCard
            label="Taxa de absentismo"
            value={k.absenteeismRate}
            sub="no mês"
          />
          <KpiCard
            label="Atrasos no mês"
            value={k.lateCount}
            icon={Clock3}
            intent="info"
          />
          <KpiCard
            label="Faltas injustificadas"
            value={k.unjustifiedAbsences}
            icon={UserX}
            intent="danger"
          />
        </KpiGrid>
      )}
    </QueryBoundary>
  );
}

// ─── Vista diária ─────────────────────────────────────────────────────────────

function DailyView() {
  const notify = useToast();
  const canWrite = useHasRole(TA_MANAGER_ROLES);
  const [date, setDate] = useState(todayYmd());
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [status, setStatus] = useState<DayStatus | ''>('');
  const [page, setPage] = useState(1);
  const days = useTa<DaysResponse>('/records/days', {
    date,
    departmentId,
    status: status || undefined,
    page,
    limit: PAGE_SIZE,
  });
  const recalc = useTaMutation<
    { from: string; to: string; departmentId?: number },
    { queued: boolean; written?: number }
  >('post', '/records/recalculate');
  const [justify, setJustify] = useState<number[] | null>(null);

  return (
    <section className="rounded-panel border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-col items-stretch gap-3">
        <TaBanner
          icon={Users}
          eyebrow="Presenças do dia"
          headline={date.split('-').reverse().join('/')}
          message="Apuramento calculado sobre o horário atribuído; recalculável enquanto o período estiver aberto."
        >
          <div className="flex flex-wrap items-end justify-start gap-3">
            <FormField label="Dia" htmlFor="ta-rec-date">
              <Input
                id="ta-rec-date"
                className="[color-scheme:dark]"
                variant="dark"
                type="date"
                value={date}
                max={todayYmd()}
                onChange={(e) => {
                  setDate(e.target.value || todayYmd());
                  setPage(1);
                }}
              />
            </FormField>
            <FormField label="Departamento" htmlFor="ta-rec-dep">
              <DepartmentSelect
                id="ta-rec-dep"
                variant="dark"
                value={departmentId}
                onChange={(v) => {
                  setDepartmentId(v);
                  setPage(1);
                }}
              />
            </FormField>
            <FormField label="Estado" htmlFor="ta-rec-status">
              <Select
                variant="dark"
                icon={Filter}
                items={[
                  { value: 'ALL', label: 'Todos os estados' },
                  ...(Object.keys(DAY_STATUS_BADGE) as DayStatus[]).map(
                    (st) => ({
                      value: st,
                      label: DAY_STATUS_BADGE[st].label,
                    }),
                  ),
                ]}
                value={status || 'ALL'}
                onValueChange={(v) => {
                  setStatus(v === 'ALL' ? '' : (v as DayStatus));
                  setPage(1);
                }}
              />
            </FormField>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <ExportMenu
                formats={['csv', 'pdf']}
                onExport={(format) =>
                  void downloadTaExport(
                    '/records/export',
                    { from: date, to: date, departmentId },
                    format,
                    'Presenças do dia',
                  ).catch(() =>
                    notify({
                      title: 'Não foi possível exportar',
                      intent: 'danger',
                    }),
                  )
                }
              />
              {canWrite && (
                <Button
                  size="sm"
                  className={BANNER_ACTION}
                  loading={recalc.isPending}
                  onClick={() =>
                    recalc.mutate(
                      { from: date, to: date, departmentId },
                      {
                        onSuccess: () =>
                          notify({
                            title: 'Dia recalculado',
                            intent: 'success',
                          }),
                      },
                    )
                  }
                >
                  <RefreshCcw size={14} aria-hidden /> Recalcular
                </Button>
              )}
            </div>
          </div>
        </TaBanner>
      </div>
      <QueryBoundary
        query={days}
        errorTitle="Não foi possível carregar o apuramento"
      >
        {(d) =>
          d.data.length === 0 ? (
            <EmptyState
              title="Sem registos para este dia"
              description="O apuramento é calculado a partir do horário e das marcações."
            />
          ) : (
            <>
              <SimpleTable
                caption="Apuramento diário"
                columns={[
                  'Colaborador',
                  'Estado',
                  'Entrada',
                  'Saída',
                  'Previstas',
                  'Trabalhadas',
                  'Atraso',
                  'Extra',
                  'Saldo',
                  '',
                ]}
              >
                {d.data.map((r) => (
                  <tr key={r.id}>
                    <td className={`${TD} font-semibold`}>{r.userName}</td>
                    <td className={TD}>
                      <StatusBadge
                        value={r.status}
                        map={DAY_STATUS_SOLID}
                        variant="pill"
                      />
                      {r.locked && (
                        <Lock
                          size={12}
                          className="ml-1 inline text-ink-muted"
                          aria-label="Período fechado"
                        />
                      )}
                    </td>
                    <td className={`${TD} tabular-nums`}>
                      {timeOf(r.firstIn)}
                    </td>
                    <td className={`${TD} tabular-nums`}>
                      {timeOf(r.lastOut)}
                    </td>
                    <td className={`${TD} tabular-nums`}>
                      {fmtMin(r.expectedMinutes)}
                    </td>
                    <td className={`${TD} tabular-nums`}>
                      {fmtMin(r.workedMinutes)}
                    </td>
                    <td className={`${TD} tabular-nums`}>
                      {r.lateMinutes ? `${r.lateMinutes} min` : '—'}
                    </td>
                    <td className={`${TD} tabular-nums`}>
                      {r.overtimeMinutes ? fmtMin(r.overtimeMinutes) : '—'}
                    </td>
                    <td
                      className={`${TD} tabular-nums ${balanceClass(r.balanceMinutes)}`}
                    >
                      {fmtMin(r.balanceMinutes)}
                    </td>
                    <td className={TD}>
                      {canWrite &&
                        r.status === 'UNJUSTIFIED_ABSENCE' &&
                        !r.locked && (
                          <Button
                            size="xs"
                            intent="secondary"
                            onClick={() => setJustify([r.userId])}
                          >
                            Justificar
                          </Button>
                        )}
                    </td>
                  </tr>
                ))}
              </SimpleTable>
              <Pagination
                page={d.meta.page}
                totalPages={d.meta.totalPages}
                onPageChange={setPage}
                compact
              />
            </>
          )
        }
      </QueryBoundary>
      {justify && (
        <MassJustifyModal
          userIds={justify}
          date={date}
          onClose={() => setJustify(null)}
        />
      )}
    </section>
  );
}

function MassJustifyModal({
  userIds,
  date,
  onClose,
}: {
  userIds: number[];
  date: string;
  onClose: () => void;
}) {
  const notify = useToast();
  const types = useTa<JustificationType[]>('/settings/justification-types');
  const [typeCode, setTypeCode] = useState('');
  const [reason, setReason] = useState('');
  const send = useTaMutation<{
    userIds: number[];
    date: string;
    typeCode: string;
    reason: string;
  }>('post', '/records/justifications/mass');
  return (
    <TaModal
      open
      onClose={onClose}
      title="Justificar falta"
      description="Fica aprovada de imediato e auditada."
      submitLabel="Justificar"
      disabled={!typeCode || reason.trim().length < 3}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          { userIds, date, typeCode, reason: reason.trim() },
          {
            onSuccess: () => {
              notify({ title: 'Falta justificada', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Tipo de justificação" htmlFor="ta-mj-type">
        <NativeSelect
          id="ta-mj-type"
          value={typeCode}
          onChange={(e) => setTypeCode(e.target.value)}
        >
          <option value="">Escolher…</option>
          {(types.data ?? [])
            .filter((t) => t.active)
            .map((t) => (
              <option key={t.id} value={t.code}>
                {t.name} {t.paid ? '(remunerada)' : '(sem remuneração)'}
              </option>
            ))}
        </NativeSelect>
      </FormField>
      <FormField label="Motivo" htmlFor="ta-mj-reason">
        <Textarea
          id="ta-mj-reason"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}

// ─── Folha de ponto ───────────────────────────────────────────────────────────

function SheetView() {
  const notify = useToast();
  const me = useCurrentUser();
  const isReader = useHasRole(TA_READ_ROLES);
  const [month, setMonth] = useState(todayYmd().slice(0, 7));
  const [userId, setUserId] = useState<number | undefined>();
  const target = userId ?? me.data?.id;
  const range = monthRange(`${month}-01`);
  const sheet = useTa<SheetResponse>(
    target ? `/records/sheet/${target}` : '/records/sheet/0',
    { from: range.from, to: range.to },
    { enabled: !!target },
  );

  return (
    <section className="rounded-panel border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="mb-3">
        <TaBanner
          icon={CalendarDays}
          eyebrow="Folha de ponto mensal"
          headline={new Date(`${month}-01T12:00:00`).toLocaleDateString(
            'pt-PT',
            { month: 'long', year: 'numeric' },
          )}
          message={
            sheet.data ? (
              <>
                <strong>{sheet.data.user.fullName}</strong> ·{' '}
                {sheet.data.totals.presentDays} dias presente ·{' '}
                {sheet.data.totals.lateDays} atrasos ·{' '}
                {sheet.data.totals.unjustifiedAbsences} faltas injustificadas ·
                Trabalhadas {fmtMin(sheet.data.totals.workedMinutes)} de{' '}
                {fmtMin(sheet.data.totals.expectedMinutes)} · Extra{' '}
                {fmtMin(sheet.data.totals.overtimeMinutes)} · Saldo{' '}
                {fmtMin(sheet.data.totals.balanceMinutes)}
              </>
            ) : (
              'Resumo mensal de presenças, atrasos, faltas e saldo do colaborador.'
            )
          }
        >
          <div className="flex flex-wrap items-end justify-start gap-3">
            <FormField label="Mês" htmlFor="ta-sheet-month">
              <Input
                id="ta-sheet-month"
                className="[color-scheme:dark]"
                variant="dark"
                type="month"
                value={month}
                onChange={(e) =>
                  setMonth(e.target.value || todayYmd().slice(0, 7))
                }
              />
            </FormField>
            {isReader && (
              <div className="min-w-[260px]">
                <FormField label="Colaborador" htmlFor="ta-sheet-user">
                  <EmployeePicker
                    id="ta-sheet-user"
                    variant="dark"
                    value={userId}
                    onChange={setUserId}
                    initialLabel=""
                    placeholder="O próprio (ou procurar colaborador)"
                  />
                </FormField>
              </div>
            )}
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <ExportMenu
                formats={['csv', 'pdf']}
                disabled={!target}
                onExport={(format) =>
                  void downloadTaExport(
                    '/records/export',
                    { from: range.from, to: range.to, userId: target },
                    format,
                    'Folha de ponto mensal',
                  ).catch(() =>
                    notify({
                      title: 'Não foi possível exportar',
                      intent: 'danger',
                    }),
                  )
                }
              />
            </div>
          </div>
        </TaBanner>
      </div>
      {target && (
        <QueryBoundary
          query={sheet}
          errorTitle="Não foi possível carregar a folha de ponto"
        >
          {(s) => (
            <>
              {s.days.length === 0 ? (
                <EmptyState variant="inline" title="Sem registos neste mês" />
              ) : (
                <SimpleTable
                  caption="Folha de ponto"
                  columns={[
                    'Dia',
                    'Estado',
                    'Entrada',
                    'Saída',
                    'Previstas',
                    'Trabalhadas',
                    'Saldo',
                  ]}
                >
                  {s.days.map((r) => (
                    <tr key={r.id}>
                      <td className={TD}>{shortDate(r.date)}</td>
                      <td className={TD}>
                        <StatusBadge
                          value={r.status}
                          map={DAY_STATUS_SOLID}
                          variant="pill"
                        />
                      </td>
                      <td className={`${TD} tabular-nums`}>
                        {timeOf(r.firstIn)}
                      </td>
                      <td className={`${TD} tabular-nums`}>
                        {timeOf(r.lastOut)}
                      </td>
                      <td className={`${TD} tabular-nums`}>
                        {fmtMin(r.expectedMinutes)}
                      </td>
                      <td className={`${TD} tabular-nums`}>
                        {fmtMin(r.workedMinutes)}
                      </td>
                      <td
                        className={`${TD} tabular-nums ${balanceClass(r.balanceMinutes)}`}
                      >
                        {fmtMin(r.balanceMinutes)}
                      </td>
                    </tr>
                  ))}
                </SimpleTable>
              )}
            </>
          )}
        </QueryBoundary>
      )}
    </section>
  );
}

// ─── Justificações ────────────────────────────────────────────────────────────

function JustificationsView() {
  const notify = useToast();
  const canWrite = useHasRole(TA_MANAGER_ROLES);
  const [status, setStatus] = useState<'PENDING' | 'APPROVED' | 'REJECTED'>(
    'PENDING',
  );
  const [creating, setCreating] = useState(false);
  const [note, setNote] = useState<Record<string, string>>({});
  const list = useTa<Paginated<Justification>>('/records/justifications', {
    status,
    limit: 30,
  });
  const review = useTaMutation<{ id: string; approve: boolean; note?: string }>(
    'post',
    (v) => `/records/justifications/${v.id}/review`,
    ({ approve, note: n }) => ({ approve, note: n }),
  );
  return (
    <section className="rounded-panel border border-border bg-surface p-4 shadow-sm sm:p-5">
      <div className="mb-3">
        <TaBanner
          icon={FileCheck2}
          eyebrow="Justificações de faltas e atrasos"
          headline={
            status === 'PENDING'
              ? 'Por decidir'
              : status === 'APPROVED'
                ? 'Aprovadas'
                : 'Rejeitadas'
          }
          message="O colaborador submete motivo e anexo; o gestor ou RH aprova ou rejeita."
        >
          <div className="flex flex-wrap items-center gap-3">
            <PeriodPills
              label="Estado"
              options={[
                { value: 'PENDING', label: 'Por decidir' },
                { value: 'APPROVED', label: 'Aprovadas' },
                { value: 'REJECTED', label: 'Rejeitadas' },
              ]}
              value={status}
              onChange={setStatus}
            />
            <Button
              size="sm"
              className={`ml-auto ${BANNER_ACTION}`}
              onClick={() => setCreating(true)}
            >
              <FileCheck2 size={14} aria-hidden /> Justificar uma falta
            </Button>
          </div>
        </TaBanner>
      </div>
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar as justificações"
      >
        {(l) =>
          l.data.length === 0 ? (
            <EmptyState
              variant="inline"
              title="Sem justificações neste estado"
            />
          ) : (
            <ul className="space-y-3">
              {l.data.map((j) => (
                <li
                  key={j.id}
                  className="rounded-card border border-border p-3 font-body text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="text-ink">{j.userName}</strong>
                    <span className="text-ink-muted">
                      {j.date.slice(0, 10)}
                    </span>
                    <Badge intent="info" dot={false}>
                      {j.kind === 'ABSENCE'
                        ? 'Falta'
                        : j.kind === 'LATE'
                          ? 'Atraso'
                          : 'Saída antecipada'}
                    </Badge>
                    {j.typeName && (
                      <span className="text-xs text-ink-muted">
                        {j.typeName} ·{' '}
                        {j.paid ? 'remunerada' : 'sem remuneração'}
                      </span>
                    )}
                    <StatusBadge
                      value={j.status}
                      map={REQUEST_STATUS_BADGE}
                      variant="pill"
                    />
                  </div>
                  <p className="mt-1 text-ink-muted">{j.reason}</p>
                  {j.attachments.length > 0 && (
                    <p className="mt-1 text-xs text-ink-muted">
                      {j.attachments.length} anexo(s)
                    </p>
                  )}
                  {canWrite && j.status === 'PENDING' && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Input
                        aria-label="Nota da decisão"
                        placeholder="Nota (opcional)"
                        className="max-w-xs"
                        value={note[j.id] ?? ''}
                        onChange={(e) =>
                          setNote((n) => ({ ...n, [j.id]: e.target.value }))
                        }
                      />
                      <Button
                        size="sm"
                        loading={review.isPending}
                        onClick={() =>
                          review.mutate(
                            { id: j.id, approve: true, note: note[j.id] },
                            {
                              onSuccess: () =>
                                notify({
                                  title: 'Justificação aprovada',
                                  intent: 'success',
                                }),
                            },
                          )
                        }
                      >
                        Aprovar
                      </Button>
                      <Button
                        size="sm"
                        intent="danger"
                        loading={review.isPending}
                        onClick={() =>
                          review.mutate(
                            { id: j.id, approve: false, note: note[j.id] },
                            {
                              onSuccess: () =>
                                notify({
                                  title: 'Justificação rejeitada',
                                  intent: 'info',
                                }),
                            },
                          )
                        }
                      >
                        Rejeitar
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
      {creating && <NewJustificationModal onClose={() => setCreating(false)} />}
    </section>
  );
}

function NewJustificationModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const types = useTa<JustificationType[]>('/settings/justification-types');
  const [date, setDate] = useState(todayYmd());
  const [kind, setKind] = useState<'ABSENCE' | 'LATE' | 'EARLY_LEAVE'>(
    'ABSENCE',
  );
  const [typeCode, setTypeCode] = useState('');
  const [reason, setReason] = useState('');
  const [files, setFiles] = useState<
    { name: string; size: number; data: string }[]
  >([]);
  const send = useTaMutation<Record<string, unknown>>(
    'post',
    '/records/justifications',
  );
  const type = (types.data ?? []).find((t) => t.code === typeCode);
  const needsFile = !!type?.requiresAttachment && files.length === 0;

  function onFiles(list: FileList | null) {
    if (!list) return;
    Array.from(list).forEach((file) => {
      if (files.length >= MAX_FILES) {
        notify({
          title: 'Máximo de documentos atingido',
          description: `Pode anexar até ${MAX_FILES} documentos.`,
          intent: 'danger',
        });
        return;
      }
      if (file.size > 3_000_000) {
        notify({
          title: 'Ficheiro demasiado grande',
          description: `${file.name}: máximo de 3 MB.`,
          intent: 'danger',
        });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const data = typeof reader.result === 'string' ? reader.result : '';
        if (!data) return;
        setFiles((cur) =>
          cur.length >= MAX_FILES
            ? cur
            : [...cur, { name: file.name, size: file.size, data }],
        );
      };
      reader.readAsDataURL(file);
    });
  }

  return (
    <TaModal
      open
      onClose={onClose}
      title="Justificar falta ou atraso"
      submitLabel="Submeter"
      disabled={!typeCode || reason.trim().length < 3 || needsFile}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            date,
            kind,
            typeCode,
            reason: reason.trim(),
            attachments: files.length ? files.map((f) => f.data) : undefined,
          },
          {
            onSuccess: () => {
              notify({
                title: 'Justificação submetida',
                description: 'O gestor foi notificado.',
                intent: 'success',
              });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Dia" htmlFor="ta-j-date">
        <Input
          id="ta-j-date"
          type="date"
          value={date}
          max={todayYmd()}
          onChange={(e) => setDate(e.target.value)}
        />
      </FormField>
      <FormField label="O que quer justificar?" htmlFor="ta-j-kind">
        <NativeSelect
          id="ta-j-kind"
          value={kind}
          onChange={(e) => setKind(e.target.value as typeof kind)}
        >
          <option value="ABSENCE">Falta</option>
          <option value="LATE">Atraso</option>
          <option value="EARLY_LEAVE">Saída antecipada</option>
        </NativeSelect>
      </FormField>
      <FormField label="Tipo" htmlFor="ta-j-type">
        <NativeSelect
          id="ta-j-type"
          value={typeCode}
          onChange={(e) => setTypeCode(e.target.value)}
        >
          <option value="">Escolher…</option>
          {(types.data ?? [])
            .filter((t) => t.active)
            .map((t) => (
              <option key={t.id} value={t.code}>
                {t.name}
              </option>
            ))}
        </NativeSelect>
      </FormField>
      <FormField label="Motivo" htmlFor="ta-j-reason">
        <Textarea
          id="ta-j-reason"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
      <FormField
        label={
          type?.requiresAttachment
            ? 'Documentos (obrigatório): atestado ou declaração'
            : 'Documentos (opcional)'
        }
        htmlFor="ta-j-file"
        hint={`PDF ou imagem, até 3 MB cada, máximo ${MAX_FILES} documentos.`}
      >
        <div>
          <label
            htmlFor="ta-j-file"
            className="flex cursor-pointer flex-col items-center gap-1 rounded-control border-[1.5px] border-dashed border-border-strong bg-surface-sunken px-4 py-5 text-center font-body text-sm text-ink-muted transition-colors hover:border-brand hover:text-brand"
          >
            <Upload size={22} aria-hidden />
            <span className="font-semibold">Carregar documentos</span>
            <span className="text-xs">Clique para escolher ficheiros</span>
          </label>
          <input
            id="ta-j-file"
            type="file"
            multiple
            accept="image/*,application/pdf"
            className="sr-only"
            onChange={(e) => {
              onFiles(e.target.files);
              e.target.value = '';
            }}
          />
          {files.length > 0 && (
            <ul className="mt-2 space-y-1.5">
              {files.map((f, i) => (
                <li
                  key={`${f.name}-${i}`}
                  className="flex items-center gap-2 rounded-control border border-border bg-surface px-3 py-1.5 font-body text-sm text-ink"
                >
                  <FileText size={14} aria-hidden className="shrink-0" />
                  <span className="min-w-0 flex-1 truncate">{f.name}</span>
                  <span className="shrink-0 text-xs text-ink-muted">
                    {Math.max(1, Math.round(f.size / 1024))} KB
                  </span>
                  <button
                    type="button"
                    aria-label={`Remover ${f.name}`}
                    className="shrink-0 text-ink-muted hover:text-danger"
                    onClick={() =>
                      setFiles((cur) => cur.filter((_, j) => j !== i))
                    }
                  >
                    <X size={14} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </FormField>
    </TaModal>
  );
}

// ─── Fecho de período ─────────────────────────────────────────────────────────

function CloseView() {
  const notify = useToast();
  const prev = (() => {
    const d = new Date();
    d.setDate(0);
    return monthRange(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`,
    );
  })();
  const [from, setFrom] = useState(prev.from);
  const [to, setTo] = useState(prev.to);
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [acceptIncomplete, setAcceptIncomplete] = useState(false);
  const [reopening, setReopening] = useState<PeriodClose | null>(null);
  const preview = useTa<ClosePreview>('/records/closes/preview', {
    from,
    to,
    departmentId,
  });
  const closes = useTa<PeriodClose[]>('/records/closes');
  const close = useTaMutation<{
    from: string;
    to: string;
    departmentId?: number;
    acceptIncomplete: boolean;
  }>('post', '/records/closes');
  const decide = useTaMutation<{ id: string; approve: boolean }>(
    'post',
    (v) => `/records/closes/${v.id}/reopen-decision`,
    ({ approve }) => ({ approve }),
  );
  const me = useCurrentUser();

  return (
    <div className="space-y-4">
      <section className="rounded-panel border border-border bg-surface p-4 shadow-sm sm:p-5">
        <TaBanner
          icon={Lock}
          eyebrow="Fechar período"
          headline={`${from.split('-').reverse().join('/')} – ${to.split('-').reverse().join('/')}`}
          message="Bloqueia as alterações do período e envia as faltas e horas extra à folha de salários."
        >
          <div className="mb-4 flex flex-wrap items-end justify-start gap-3">
            <FormField label="De" htmlFor="ta-close-from">
              <Input
                id="ta-close-from"
                className="[color-scheme:dark]"
                variant="dark"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </FormField>
            <FormField label="Até" htmlFor="ta-close-to">
              <Input
                id="ta-close-to"
                className="[color-scheme:dark]"
                variant="dark"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </FormField>
            <FormField label="Departamento" htmlFor="ta-close-dep">
              <DepartmentSelect
                id="ta-close-dep"
                variant="dark"
                value={departmentId}
                onChange={setDepartmentId}
              />
            </FormField>
          </div>
          <QueryBoundary
            query={preview}
            errorTitle="Não foi possível validar o período"
          >
            {(p) => (
              <div className="space-y-3 font-body text-sm text-white">
                <ul className="grid gap-1 sm:grid-cols-2">
                  <li>
                    Colaboradores: <strong>{p.users}</strong>
                  </li>
                  <li>
                    Justificações por decidir:{' '}
                    <strong>{p.pendingJustifications}</strong>
                  </li>
                  <li>
                    Correcções por decidir:{' '}
                    <strong>{p.pendingCorrections}</strong>
                  </li>
                  <li>
                    Horas extra por decidir:{' '}
                    <strong>{p.unapprovedOvertime}</strong>
                  </li>
                  <li>
                    Dias incompletos: <strong>{p.incompleteDays}</strong>
                  </li>
                  <li>
                    Faltas injustificadas:{' '}
                    <strong>{p.unjustifiedAbsences}</strong>
                  </li>
                </ul>
                {p.blockers.length > 0 && (
                  <p className="rounded-control bg-warning-subtle px-3 py-2 text-warning-ink">
                    Para fechar, resolva primeiro: {p.blockers.join('; ')}.
                  </p>
                )}
                {p.incompleteDays > 0 && (
                  <label className="flex items-center gap-2 text-white/90">
                    <Checkbox
                      checked={acceptIncomplete}
                      onChange={(e) => setAcceptIncomplete(e.target.checked)}
                    />
                    Fechar mesmo com dias incompletos
                  </label>
                )}
                <Button
                  className={BANNER_ACTION}
                  disabled={
                    !p.canClose || (p.incompleteDays > 0 && !acceptIncomplete)
                  }
                  loading={close.isPending}
                  onClick={() =>
                    close.mutate(
                      { from, to, departmentId, acceptIncomplete },
                      {
                        onSuccess: () =>
                          notify({
                            title: 'Período fechado',
                            description:
                              'Os dados seguiram para a folha de salários.',
                            intent: 'success',
                          }),
                      },
                    )
                  }
                >
                  <Lock size={14} aria-hidden /> Fechar período
                </Button>
              </div>
            )}
          </QueryBoundary>
        </TaBanner>
      </section>

      <Section title="Períodos fechados">
        <QueryBoundary
          query={closes}
          errorTitle="Não foi possível carregar os fechos"
        >
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                variant="inline"
                title="Ainda não há períodos fechados"
              />
            ) : (
              <ul className="divide-y divide-border font-body text-sm">
                {rows.map((c) => (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center gap-3 py-2"
                  >
                    <strong className="text-ink">
                      {shortDate(c.startDate)} → {shortDate(c.endDate)}
                    </strong>
                    <Badge
                      intent={c.status === 'CLOSED' ? 'success' : 'neutral'}
                    >
                      {c.status === 'CLOSED' ? 'Fechado' : 'Reaberto'}
                    </Badge>
                    <span className="text-xs text-ink-muted">
                      por {c.closedByName ?? '—'}
                    </span>
                    {c.reopenReason && c.status === 'CLOSED' && (
                      <span className="text-xs text-warning-ink">
                        Reabertura pedida por {c.reopenRequestedByName}:{' '}
                        {c.reopenReason}
                      </span>
                    )}
                    <div className="ml-auto flex gap-2">
                      {c.status === 'CLOSED' && !c.reopenReason && (
                        <Button
                          size="xs"
                          intent="secondary"
                          onClick={() => setReopening(c)}
                        >
                          Pedir reabertura
                        </Button>
                      )}
                      {c.status === 'CLOSED' &&
                        c.reopenReason &&
                        me.data?.role?.name === 'ADMIN' && (
                          <>
                            <Button
                              size="xs"
                              onClick={() =>
                                decide.mutate(
                                  { id: c.id, approve: true },
                                  {
                                    onSuccess: () =>
                                      notify({
                                        title: 'Período reaberto',
                                        intent: 'success',
                                      }),
                                  },
                                )
                              }
                            >
                              Aprovar reabertura
                            </Button>
                            <Button
                              size="xs"
                              intent="danger"
                              onClick={() =>
                                decide.mutate({ id: c.id, approve: false })
                              }
                            >
                              Recusar
                            </Button>
                          </>
                        )}
                    </div>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </Section>
      {reopening && (
        <ReopenModal close={reopening} onClose={() => setReopening(null)} />
      )}
    </div>
  );
}

function ReopenModal({
  close,
  onClose,
}: {
  close: PeriodClose;
  onClose: () => void;
}) {
  const notify = useToast();
  const [reason, setReason] = useState('');
  const send = useTaMutation<{ reason: string }>(
    'post',
    `/records/closes/${close.id}/reopen-request`,
  );
  return (
    <TaModal
      open
      onClose={onClose}
      title="Pedir reabertura do período"
      description="Precisa da aprovação de outro administrador. O pedido e a decisão ficam auditados."
      submitLabel="Pedir reabertura"
      disabled={reason.trim().length < 5}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          { reason: reason.trim() },
          {
            onSuccess: () => {
              notify({ title: 'Pedido enviado', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Motivo" htmlFor="ta-reopen-reason">
        <Textarea
          id="ta-reopen-reason"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}
