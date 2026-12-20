// components/attendance/ta/CalendarTab.tsx
// Aba 8.9 — Calendário de ausências: individual, equipa/departamento e empresa; mês e linha do tempo;
// legenda por cor, filtros por tipo, cobertura mínima e privacidade (colegas só vêem «Ausente»).

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Download,
} from 'lucide-react';
import { useTa, useTaMutation, saveIcsFile } from '@/hooks/useTimeAttendance';
import { useHasRole } from '@/hooks/useCurrentRole';
import { apiClient } from '@/lib/apiClient';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { FormField } from '@/components/ui/FormField';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import { DepartmentSelect, Section, TaModal } from './shared';
import { TA_MANAGER_ROLES } from './constants';
import {
  WEEKDAY_SHORT,
  addDaysYmd,
  eachDayYmd,
  monthRange,
  mondayOf,
  shortDate,
  todayYmd,
} from './format';
import type {
  CalendarEntry,
  CalendarKind,
  CalendarResponse,
  JustificationType,
} from './types';

type View = 'MY' | 'TEAM' | 'COMPANY';
type Layout = 'MONTH' | 'TIMELINE';

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export function CalendarTab() {
  const canMark = useHasRole(TA_MANAGER_ROLES);
  const orgWide = useHasRole(['ADMIN', 'RH', 'DIRECTOR', 'AUDITOR']);
  const [view, setView] = useState<View>('MY');
  const [layout, setLayout] = useState<Layout>('MONTH');
  const [anchor, setAnchor] = useState(todayYmd().slice(0, 7));
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [search, setSearch] = useState('');
  const [hidden, setHidden] = useState<CalendarKind[]>([]);
  const [detail, setDetail] = useState<CalendarEntry | null>(null);
  const [marking, setMarking] = useState(false);
  const notify = useToast();
  const range = monthRange(`${anchor}-01`);
  const cal = useTa<CalendarResponse>('/calendar', {
    view,
    from: range.from,
    to: range.to,
    departmentId: view === 'MY' ? undefined : departmentId,
    search: view === 'MY' ? undefined : search.trim() || undefined,
  });

  function shift(delta: number) {
    const [y, m] = anchor.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setAnchor(
      `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`,
    );
  }

  async function exportIcs() {
    try {
      const file = await apiClient.get<{ filename: string; ics: string }>(
        '/time-attendance/calendar/export/ics',
        {
          params: { view, from: range.from, to: range.to, departmentId },
        },
      );
      saveIcsFile(file);
    } catch {
      notify({
        title: 'Não foi possível exportar o calendário',
        intent: 'danger',
      });
    }
  }

  const [y, m] = anchor.split('-').map(Number);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <PeriodPills
          label="Vista do calendário"
          options={[
            { value: 'MY' as View, label: 'O meu calendário' },
            { value: 'TEAM' as View, label: 'Equipa / departamento' },
            ...(orgWide
              ? [{ value: 'COMPANY' as View, label: 'Empresa' }]
              : []),
          ]}
          value={view}
          onChange={setView}
        />
        {view !== 'MY' && (
          <PeriodPills
            label="Apresentação"
            options={[
              { value: 'MONTH' as Layout, label: 'Mês' },
              { value: 'TIMELINE' as Layout, label: 'Linha do tempo' },
            ]}
            value={layout}
            onChange={setLayout}
          />
        )}
      </div>

      <Section
        title={`${MONTHS[m - 1]} ${y}`}
        hint="O colaborador comum vê apenas «Ausente» nos colegas; o motivo é visível ao próprio, ao RH e à chefia directa."
        actions={
          <>
            <Button
              size="compact"
              intent="secondary"
              aria-label="Mês anterior"
              onClick={() => shift(-1)}
            >
              <ArrowLeft size={14} aria-hidden />
            </Button>
            <Button
              size="compact"
              intent="secondary"
              aria-label="Mês seguinte"
              onClick={() => shift(1)}
            >
              <ArrowRight size={14} aria-hidden />
            </Button>
            <Button
              size="sm"
              intent="secondary"
              onClick={() => void exportIcs()}
            >
              <Download size={14} aria-hidden /> ICS
            </Button>
            <Button size="sm" intent="secondary" onClick={() => window.print()}>
              Imprimir / PDF
            </Button>
            {canMark && (
              <Button size="sm" onClick={() => setMarking(true)}>
                <CalendarPlus size={14} aria-hidden /> Marcar ausência
              </Button>
            )}
          </>
        }
      >
        {view !== 'MY' && (
          <div className="mb-3 flex flex-wrap items-end gap-3">
            <DepartmentSelect
              variant="underline"
              value={departmentId}
              onChange={setDepartmentId}
            />
            <Input
              variant="underline"
              type="search"
              placeholder="Pesquisar colaborador"
              aria-label="Pesquisar colaborador"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}
        <QueryBoundary
          query={cal}
          errorTitle="Não foi possível carregar o calendário"
        >
          {(c) => {
            const visible = c.entries.filter((e) => !hidden.includes(e.kind));
            return (
              <>
                <ul className="mb-3 flex flex-wrap gap-2 font-body text-xs">
                  {c.legend.map((l) => {
                    const off = hidden.includes(l.kind);
                    return (
                      <li key={l.kind}>
                        <button
                          type="button"
                          aria-pressed={!off}
                          onClick={() =>
                            setHidden((h) =>
                              off
                                ? h.filter((k) => k !== l.kind)
                                : [...h, l.kind],
                            )
                          }
                          className={`flex items-center gap-1.5 rounded-pill border px-2.5 py-1 ${off ? 'border-border text-ink-muted line-through' : 'border-border-strong text-ink'}`}
                        >
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ background: l.color }}
                            aria-hidden
                          />
                          {l.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {c.coverage.length > 0 && (
                  <div className="mb-3 rounded-control bg-warning-subtle px-3 py-2 font-body text-sm text-warning-ink">
                    <p className="flex items-center gap-2 font-semibold">
                      <AlertTriangle size={16} aria-hidden /> Cobertura mínima
                      em risco
                    </p>
                    <ul className="mt-1 text-xs">
                      {c.coverage.slice(0, 6).map((v) => (
                        <li key={`${v.date}-${v.departmentId}`}>
                          {shortDate(v.date)} · {v.department}: {v.absent} de{' '}
                          {v.headcount} ausentes ({v.percent}% — limite{' '}
                          {v.limit}%)
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {layout === 'TIMELINE' && view !== 'MY' ? (
                  <Timeline
                    from={c.from}
                    to={c.to}
                    entries={visible}
                    holidays={c.holidays}
                    onPick={setDetail}
                  />
                ) : (
                  <MonthGrid
                    from={c.from}
                    to={c.to}
                    entries={visible}
                    holidays={c.holidays}
                    showNames={view !== 'MY'}
                    onPick={setDetail}
                  />
                )}
              </>
            );
          }}
        </QueryBoundary>
      </Section>

      {detail && (
        <TaModal
          open
          onClose={() => setDetail(null)}
          title={detail.masked ? 'Ausente' : detail.label}
          description={detail.userName}
        >
          <p className="font-body text-sm text-ink">
            {shortDate(detail.startDate)}
            {detail.endDate !== detail.startDate
              ? ` → ${shortDate(detail.endDate)}`
              : ''}
            {detail.partial ? ' (parcial)' : ''}
          </p>
          {detail.masked ? (
            <p className="font-body text-xs text-ink-muted">
              O motivo desta ausência é reservado.
            </p>
          ) : (
            detail.detail && (
              <p className="font-body text-sm text-ink-muted">
                {detail.detail}
              </p>
            )
          )}
        </TaModal>
      )}
      {marking && <MarkAbsenceModal onClose={() => setMarking(false)} />}
    </div>
  );
}

function entriesOn(entries: CalendarEntry[], day: string): CalendarEntry[] {
  return entries.filter((e) => e.startDate <= day && e.endDate >= day);
}

function MonthGrid({
  from,
  to,
  entries,
  holidays,
  showNames,
  onPick,
}: {
  from: string;
  to: string;
  entries: CalendarEntry[];
  holidays: CalendarResponse['holidays'];
  showNames: boolean;
  onPick: (e: CalendarEntry) => void;
}) {
  const start = mondayOf(from);
  const days = eachDayYmd(start, addDaysYmd(mondayOf(to), 6));
  const holidayBy = new Map(holidays.map((h) => [h.date, h.name]));
  return (
    <div role="grid" aria-label="Calendário mensal">
      <div className="grid grid-cols-7 gap-px text-center font-body text-xs font-semibold text-ink-muted">
        {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
          <div key={wd} className="py-1">
            {WEEKDAY_SHORT[wd]}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-px rounded-card bg-border">
        {days.map((d) => {
          const inMonth = d >= from && d <= to;
          const list = entriesOn(entries, d);
          const hol = holidayBy.get(d);
          return (
            <div
              key={d}
              className={`min-h-[84px] bg-surface p-1 ${inMonth ? '' : 'opacity-40'} ${d === todayYmd() ? 'ring-2 ring-inset ring-brand' : ''}`}
            >
              <div className="flex justify-between font-body text-[11px] text-ink-muted">
                <span>{Number(d.slice(8))}</span>
                {hol && (
                  <span className="truncate text-warning-ink" title={hol}>
                    {hol}
                  </span>
                )}
              </div>
              <ul className="mt-0.5 space-y-0.5">
                {list.slice(0, 3).map((e) => (
                  <li key={`${e.id}-${d}`}>
                    <button
                      type="button"
                      onClick={() => onPick(e)}
                      className="block w-full truncate rounded px-1 py-0.5 text-left text-[11px] font-semibold text-white"
                      style={{ background: e.color }}
                      title={showNames ? `${e.userName} — ${e.label}` : e.label}
                    >
                      {showNames
                        ? `${e.userName.split(' ')[0]}: ${e.label}`
                        : e.label}
                    </button>
                  </li>
                ))}
                {list.length > 3 && (
                  <li className="px-1 text-[11px] text-ink-muted">
                    +{list.length - 3} mais
                  </li>
                )}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Timeline({
  from,
  to,
  entries,
  holidays,
  onPick,
}: {
  from: string;
  to: string;
  entries: CalendarEntry[];
  holidays: CalendarResponse['holidays'];
  onPick: (e: CalendarEntry) => void;
}) {
  const days = eachDayYmd(from, to);
  const holiday = new Set(holidays.map((h) => h.date));
  const byUser = new Map<number, { name: string; items: CalendarEntry[] }>();
  for (const e of entries) {
    const cur = byUser.get(e.userId) ?? { name: e.userName, items: [] };
    cur.items.push(e);
    byUser.set(e.userId, cur);
  }
  if (byUser.size === 0)
    return (
      <p className="font-body text-sm text-ink-muted">
        Sem ausências neste mês.
      </p>
    );
  return (
    <div className="overflow-x-auto rounded-card border border-border">
      <table className="w-full border-collapse font-body text-[11px]">
        <thead className="bg-surface-sunken text-ink-muted">
          <tr>
            <th
              scope="col"
              className="sticky left-0 z-10 min-w-[150px] bg-surface-sunken px-2 py-1 text-left"
            >
              Colaborador
            </th>
            {days.map((d) => (
              <th
                key={d}
                scope="col"
                className={`min-w-[22px] px-0.5 py-1 text-center font-normal ${holiday.has(d) ? 'text-warning-ink' : ''}`}
              >
                {Number(d.slice(8))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...byUser.entries()].map(([uid, u]) => (
            <tr key={uid} className="border-t border-border">
              <th
                scope="row"
                className="sticky left-0 z-10 bg-surface px-2 py-1 text-left font-semibold text-ink"
              >
                {u.name}
              </th>
              {days.map((d) => {
                const e = u.items.find(
                  (x) => x.startDate <= d && x.endDate >= d,
                );
                return (
                  <td key={d} className="p-px">
                    {e ? (
                      <button
                        type="button"
                        aria-label={`${u.name}: ${e.label}, ${shortDate(d)}`}
                        onClick={() => onPick(e)}
                        className="block h-5 w-full rounded-sm"
                        style={{ background: e.color }}
                      />
                    ) : (
                      <span
                        className={`block h-5 w-full ${holiday.has(d) ? 'bg-warning-subtle' : ''}`}
                      />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MarkAbsenceModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const types = useTa<JustificationType[]>('/settings/justification-types');
  const [userId, setUserId] = useState<number | undefined>();
  const [date, setDate] = useState(todayYmd());
  const [dateTo, setDateTo] = useState('');
  const [typeCode, setTypeCode] = useState('');
  const [reason, setReason] = useState('');
  const send = useTaMutation<
    Record<string, unknown>,
    { days: number; errors: string[] }
  >('post', '/calendar/absences');
  return (
    <TaModal
      open
      onClose={onClose}
      title="Marcar ausência"
      description="Cria justificações aprovadas para os dias indicados. Fica auditado."
      submitLabel="Marcar"
      disabled={!userId || !typeCode || reason.trim().length < 3}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            userId,
            date,
            dateTo: dateTo || undefined,
            typeCode,
            reason: reason.trim(),
          },
          {
            onSuccess: (r) => {
              notify({
                title: `${r.days} dia(s) marcados`,
                description: r.errors.slice(0, 2).join(' ') || undefined,
                intent: r.errors.length ? 'info' : 'success',
              });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Colaborador" htmlFor="ta-mk-user">
        <EmployeePicker id="ta-mk-user" value={userId} onChange={setUserId} />
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="De" htmlFor="ta-mk-from">
          <Input
            id="ta-mk-from"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </FormField>
        <FormField label="Até (opcional)" htmlFor="ta-mk-to">
          <Input
            id="ta-mk-to"
            type="date"
            value={dateTo}
            min={date}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Tipo" htmlFor="ta-mk-type">
        <NativeSelect
          id="ta-mk-type"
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
      <FormField label="Motivo" htmlFor="ta-mk-reason">
        <Textarea
          id="ta-mk-reason"
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}
