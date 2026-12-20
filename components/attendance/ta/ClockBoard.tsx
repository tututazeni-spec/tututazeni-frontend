// components/attendance/ta/ClockBoard.tsx
// Aba 8.1 — vista de gestão: marcações por dia (filtros em pílula), KPIs, marcação manual com
// motivo, correcções por aprovar e exportação. Terminais e importação ficam em ClockAdmin.

'use client';

import { useState } from 'react';
import {
  MapPinOff,
  PlusCircle,
  Timer,
  UserCheck,
  FileWarning,
} from 'lucide-react';
import {
  downloadTaExport,
  useTa,
  useTaMutation,
} from '@/hooks/useTimeAttendance';
import { useToast } from '@/providers/ToastProvider';
import { useDebounce } from '@/hooks/useDebounce';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import type { ExportFormat } from '@/lib/tableExport';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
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
} from './shared';
import {
  ENTRY_TYPE_LABEL,
  REQUEST_STATUS_BADGE,
  fmtMin,
  timeOf,
  todayYmd,
} from './format';
import type {
  BoardResponse,
  BoardStatus,
  CorrectionRequest,
  EntryType,
  Paginated,
} from './types';

type BoardFilter = 'ALL' | 'WORKING' | 'ABSENT' | 'PENDING';

const FILTERS: ReadonlyArray<{ value: BoardFilter; label: string }> = [
  { value: 'ALL', label: 'Todos' },
  { value: 'WORKING', label: 'Em trabalho' },
  { value: 'ABSENT', label: 'Ausentes' },
  { value: 'PENDING', label: 'Com pendências' },
];

const STATUS_LABEL: Record<
  BoardStatus,
  {
    label: string;
    intent: 'success' | 'warning' | 'danger' | 'neutral' | 'info';
  }
> = {
  WORKING: { label: 'Em trabalho', intent: 'success' },
  BREAK: { label: 'Em intervalo', intent: 'warning' },
  DONE: { label: 'Concluído', intent: 'info' },
  ABSENT: { label: 'Ausente', intent: 'danger' },
  OFF: { label: 'Sem expectativa', intent: 'neutral' },
};

const PAGE_SIZE = 20;

export function ClockBoard({ canWrite }: { canWrite: boolean }) {
  const notify = useToast();
  const [date, setDate] = useState(todayYmd());
  const [filter, setFilter] = useState<BoardFilter>('ALL');
  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [page, setPage] = useState(1);
  const [manual, setManual] = useState(false);
  const q = useDebounce(search);
  const board = useTa<BoardResponse>(
    '/clock/board',
    {
      date,
      filter,
      departmentId,
      search: q.trim() || undefined,
      page,
      limit: PAGE_SIZE,
    },
    { refetchInterval: 60_000 },
  );

  async function exportBoard(format: ExportFormat) {
    try {
      await downloadTaExport(
        '/clock/board/export',
        { date, filter, departmentId, search: q.trim() || undefined },
        format,
        'Marcações da equipa',
      );
    } catch {
      notify({ title: 'Não foi possível exportar', intent: 'danger' });
    }
  }

  return (
    <div className="space-y-4">
      <Section
        title="Marcações da equipa"
        titleClassName="text-xl font-extrabold leading-tight text-brand sm:text-2xl"
        hint="Quem está a trabalhar, quem falta e o que precisa de ser tratado."
        actions={
          <>
            <ExportMenu
              formats={['csv', 'pdf']}
              onExport={(f) => void exportBoard(f)}
            />
            {canWrite && (
              <Button size="sm" onClick={() => setManual(true)}>
                <PlusCircle size={14} aria-hidden /> Marcação manual
              </Button>
            )}
          </>
        }
      >
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <PeriodPills
            label="Filtrar marcações"
            options={FILTERS}
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setPage(1);
            }}
          />
          <div className="flex flex-wrap items-end justify-end gap-3">
            <FormField label="Dia" htmlFor="ta-board-date">
              <Input
                id="ta-board-date"
                variant="underline"
                type="date"
                value={date}
                max={todayYmd()}
                onChange={(e) => {
                  setDate(e.target.value || todayYmd());
                  setPage(1);
                }}
              />
            </FormField>
            <FormField label="Departamento" htmlFor="ta-board-dep">
              <DepartmentSelect
                id="ta-board-dep"
                variant="underline"
                value={departmentId}
                onChange={(v) => {
                  setDepartmentId(v);
                  setPage(1);
                }}
              />
            </FormField>
            <FormField label="Pesquisar" htmlFor="ta-board-search">
              <Input
                id="ta-board-search"
                variant="underline"
                type="search"
                placeholder="Pesquisar colaborador"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </FormField>
          </div>
        </div>

        <QueryBoundary
          query={board}
          errorTitle="Não foi possível carregar as marcações"
        >
          {(b) => (
            <>
              <KpiGrid>
                <KpiCard
                  label="Presentes agora"
                  value={b.kpis.presentNow}
                  icon={UserCheck}
                  intent="success"
                />
                <KpiCard
                  label="Marcações pendentes"
                  value={b.kpis.pendingEntries}
                  icon={FileWarning}
                  intent="warning"
                />
                <KpiCard
                  label="Correcções por aprovar"
                  value={b.kpis.pendingCorrections}
                  icon={Timer}
                  intent="info"
                />
                <KpiCard
                  label="Fora do local"
                  value={b.kpis.outsideLocation}
                  icon={MapPinOff}
                  intent="danger"
                />
              </KpiGrid>
              <div className="mt-4">
                {b.data.length === 0 ? (
                  <EmptyState
                    title="Sem resultados"
                    description="Ajuste o dia ou os filtros."
                  />
                ) : (
                  <SimpleTable
                    caption="Marcações por colaborador"
                    columns={[
                      'Colaborador',
                      'Estado',
                      'Entrada',
                      'Saída',
                      'Marcações',
                      'Trabalhadas',
                      'Pendências',
                    ]}
                  >
                    {b.data.map((r) => (
                      <tr key={r.userId}>
                        <td className={`${TD} font-semibold`}>{r.fullName}</td>
                        <td className={TD}>
                          <Badge solid intent={STATUS_LABEL[r.status].intent}>
                            {STATUS_LABEL[r.status].label}
                          </Badge>
                          {r.outsideLocation && (
                            <Badge
                              solid
                              intent="warning"
                              dot={false}
                              className="ml-1"
                            >
                              Fora do local
                            </Badge>
                          )}
                        </td>
                        <td className={`${TD} tabular-nums`}>
                          {timeOf(r.firstIn)}
                        </td>
                        <td className={`${TD} tabular-nums`}>
                          {timeOf(r.lastOut)}
                        </td>
                        <td className={TD}>{r.entries}</td>
                        <td className={`${TD} tabular-nums`}>
                          {fmtMin(r.workedMinutes)}
                        </td>
                        <td className={`${TD} text-xs text-ink-muted`}>
                          {r.pendingReasons.length
                            ? r.pendingReasons.join(' · ')
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </SimpleTable>
                )}
                <Pagination
                  page={b.meta.page}
                  totalPages={b.meta.totalPages}
                  onPageChange={setPage}
                  compact
                />
              </div>
            </>
          )}
        </QueryBoundary>
      </Section>

      <CorrectionsInbox canWrite={canWrite} />
      {manual && <ManualEntryModal onClose={() => setManual(false)} />}
    </div>
  );
}

function CorrectionsInbox({ canWrite }: { canWrite: boolean }) {
  const notify = useToast();
  const list = useTa<Paginated<CorrectionRequest>>('/clock/corrections', {
    status: 'PENDING',
    limit: 20,
  });
  const decide = useTaMutation<{ id: string; approve: boolean; note?: string }>(
    'post',
    (b) => `/clock/corrections/${b.id}/decide`,
    ({ approve, note }) => ({ approve, note }),
  );
  const [note, setNote] = useState<Record<string, string>>({});

  const rows = list.data?.data ?? [];
  if (rows.length === 0) return null;
  return (
    <Section
      title="Correcções de ponto por aprovar"
      hint="Aprovar cria uma nova marcação ligada à original."
    >
      <ul className="space-y-3">
        {rows.map((c) => (
          <li
            key={c.id}
            className="rounded-card border border-border p-3 font-body text-sm"
          >
            <div className="flex flex-wrap items-center gap-2">
              <strong className="text-ink">{c.userName}</strong>
              <span className="text-ink-muted">{c.date.slice(0, 10)}</span>
              <Badge intent="info" dot={false}>
                {c.action === 'ADD'
                  ? 'Marcação em falta'
                  : c.action === 'CHANGE'
                    ? 'Corrigir hora'
                    : 'Anular'}
              </Badge>
              {c.proposedType && c.proposedAt && (
                <span className="text-ink">
                  {ENTRY_TYPE_LABEL[c.proposedType]} às {timeOf(c.proposedAt)}
                </span>
              )}
              <StatusBadge
                value={c.status}
                map={REQUEST_STATUS_BADGE}
                variant="pill"
              />
            </div>
            <p className="mt-1 text-ink-muted">{c.reason}</p>
            {canWrite && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Input
                  aria-label="Nota da decisão"
                  placeholder="Nota (opcional)"
                  value={note[c.id] ?? ''}
                  onChange={(e) =>
                    setNote((n) => ({ ...n, [c.id]: e.target.value }))
                  }
                  className="max-w-xs"
                />
                <Button
                  size="sm"
                  loading={decide.isPending}
                  onClick={() =>
                    decide.mutate(
                      { id: c.id, approve: true, note: note[c.id] },
                      {
                        onSuccess: () =>
                          notify({
                            title: 'Correcção aprovada',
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
                  loading={decide.isPending}
                  onClick={() =>
                    decide.mutate(
                      { id: c.id, approve: false, note: note[c.id] },
                      {
                        onSuccess: () =>
                          notify({
                            title: 'Correcção rejeitada',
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
    </Section>
  );
}

function ManualEntryModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const [userId, setUserId] = useState<number | undefined>();
  const [type, setType] = useState<EntryType>('CLOCK_IN');
  const [at, setAt] = useState('');
  const [reason, setReason] = useState('');
  const send = useTaMutation<Record<string, unknown>>('post', '/clock/manual');
  const valid = !!userId && !!at && reason.trim().length > 3;
  return (
    <TaModal
      open
      onClose={onClose}
      title="Marcação manual"
      description="Fica registada e auditada, e o colaborador é notificado."
      submitLabel="Registar marcação"
      disabled={!valid}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            userId,
            type,
            occurredAt: new Date(at).toISOString(),
            reason: reason.trim(),
          },
          {
            onSuccess: () => {
              notify({ title: 'Marcação registada', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Colaborador" htmlFor="ta-man-user">
        <EmployeePicker id="ta-man-user" value={userId} onChange={setUserId} />
      </FormField>
      <FormField label="Tipo" htmlFor="ta-man-type">
        <NativeSelect
          id="ta-man-type"
          value={type}
          onChange={(e) => setType(e.target.value as EntryType)}
        >
          {(Object.keys(ENTRY_TYPE_LABEL) as EntryType[]).map((t) => (
            <option key={t} value={t}>
              {ENTRY_TYPE_LABEL[t]}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Data e hora" htmlFor="ta-man-at">
        <Input
          id="ta-man-at"
          type="datetime-local"
          value={at}
          onChange={(e) => setAt(e.target.value)}
        />
      </FormField>
      <FormField label="Motivo (obrigatório)" htmlFor="ta-man-reason">
        <Textarea
          id="ta-man-reason"
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}
