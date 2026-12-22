// components/attendance/ta/CalendarTab.tsx
// Aba 8.9 — Calendário de ausências: individual, equipa/departamento e empresa; mês e linha do tempo;
// legenda por cor, filtros por tipo, cobertura mínima e privacidade (colegas só vêem «Ausente»).

'use client';

import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CalendarPlus,
  Download,
} from 'lucide-react';
import { useTa, useTaMutation, saveIcsFile } from '@/hooks/useTimeAttendance';
import { useHasRole } from '@/hooks/useCurrentRole';
import { apiClient } from '@/lib/apiClient';
import { useToast } from '@/providers/ToastProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Textarea } from '@/components/ui/Textarea';
import { FormField } from '@/components/ui/FormField';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import { DepartmentSelect, TaModal } from './shared';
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

const SIDEBAR_BG =
  'linear-gradient(170deg, #1E3A5F 0%, #0F1F3D 55%, #0A1630 100%)';

const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, white)`;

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

      <div className="flex flex-col overflow-hidden rounded-[24px] border border-brand/10 bg-white shadow-[0_8px_24px_rgba(15,31,61,0.12)] lg:flex-row">
        <aside
          className="flex flex-col gap-4 p-5 text-white lg:w-52 lg:shrink-0"
          style={{ background: SIDEBAR_BG }}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-card border-2 border-white">
            <CalendarDays size={22} strokeWidth={1.75} aria-hidden />
          </span>
          <h3 className="font-display text-2xl font-bold">Ausências</h3>
          <hr className="border-white/25" />
          <ul className="space-y-3">
            {(cal.data?.legend ?? []).map((l) => {
              const off = hidden.includes(l.kind);
              return (
                <li key={l.kind}>
                  <button
                    type="button"
                    aria-pressed={!off}
                    onClick={() =>
                      setHidden((h) =>
                        off ? h.filter((k) => k !== l.kind) : [...h, l.kind],
                      )
                    }
                    className={`flex items-center gap-2.5 text-left font-body text-sm font-semibold ${off ? 'text-white/50 line-through' : ''}`}
                  >
                    <span
                      aria-hidden
                      className="h-3.5 w-3.5 shrink-0 rounded-full"
                      style={{ backgroundColor: l.color }}
                    />
                    {l.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <div className="min-w-0 flex-1 space-y-4 bg-surface-sunken p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <IconButton
                icon={ArrowLeft}
                label="Mês anterior"
                intent="ghost"
                className="rounded-full border border-brand/15 bg-white shadow-sm"
                onClick={() => shift(-1)}
              />
              <h3 className="font-display text-xl font-bold capitalize text-brand">
                {MONTHS[m - 1]} {y}
              </h3>
              <IconButton
                icon={ArrowRight}
                label="Mês seguinte"
                intent="ghost"
                className="rounded-full border border-brand/15 bg-white shadow-sm"
                onClick={() => shift(1)}
              />
              <Button
                intent="ghost"
                size="sm"
                onClick={() => setAnchor(todayYmd().slice(0, 7))}
              >
                Hoje
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                intent="secondary"
                onClick={() => void exportIcs()}
              >
                <Download size={14} aria-hidden /> ICS
              </Button>
              <Button
                size="sm"
                intent="secondary"
                onClick={() => window.print()}
              >
                Imprimir / PDF
              </Button>
              {canMark && (
                <Button size="sm" onClick={() => setMarking(true)}>
                  <CalendarPlus size={14} aria-hidden /> Marcar ausência
                </Button>
              )}
            </div>
          </div>
          <p className="font-body text-xs text-ink-muted">
            O colaborador comum vê apenas «Ausente» nos colegas; o motivo é
            visível ao próprio, ao RH e à chefia directa.
          </p>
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
        </div>
      </div>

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
    <div className="overflow-x-auto">
      <div
        role="grid"
        aria-label="Calendário mensal"
        className="grid min-w-[640px] grid-cols-7 gap-2"
      >
        {[1, 2, 3, 4, 5, 6, 0].map((wd) => (
          <div
            key={wd}
            className="rounded-card bg-brand/[0.07] py-2 text-center font-body text-sm font-bold text-brand"
          >
            {WEEKDAY_SHORT[wd]}
          </div>
        ))}
        {days.map((d) => {
          const inMonth = d >= from && d <= to;
          const list = entriesOn(entries, d);
          const hol = holidayBy.get(d);
          const isToday = d === todayYmd();
          return (
            <div
              key={d}
              className={`relative flex min-h-24 flex-col overflow-hidden rounded-card border border-brand/10 shadow-[0_1px_3px_rgba(15,31,61,0.08)] ${inMonth ? 'bg-white' : 'bg-white/40'} ${isToday && list.length > 0 ? 'ring-2 ring-brand' : ''}`}
              style={
                isToday && list.length === 0
                  ? { background: tint('#2563EB', 14) }
                  : undefined
              }
            >
              <div
                className={`flex items-start justify-between gap-1 p-2 ${list.length > 0 ? 'pointer-events-none absolute inset-x-0 top-0 z-10' : ''}`}
              >
                <span
                  className={`text-sm font-bold ${inMonth ? 'text-brand' : 'text-brand-muted/60'}`}
                >
                  {Number(d.slice(8))}
                </span>
                {hol && (
                  <span
                    className="truncate font-body text-micro text-warning-ink"
                    title={hol}
                  >
                    {hol}
                  </span>
                )}
              </div>
              {list.length > 0 && (
                <div className="flex flex-1 flex-col">
                  {list.slice(0, 3).map((e, idx) => (
                    <button
                      key={`${e.id}-${d}`}
                      type="button"
                      onClick={() => onPick(e)}
                      className={`flex w-full flex-1 basis-0 items-center break-words px-2 py-1 text-left ${idx === 0 ? 'pt-8' : ''} font-body text-micro font-semibold leading-tight text-brand transition hover:brightness-95`}
                      style={{ background: tint(e.color, 38) }}
                      title={showNames ? `${e.userName} — ${e.label}` : e.label}
                    >
                      {showNames
                        ? `${e.userName.split(' ')[0]}: ${e.label}`
                        : e.label}
                    </button>
                  ))}
                </div>
              )}
              {list.length > 3 && (
                <span
                  className="block px-2 py-1 font-body text-micro font-semibold text-brand"
                  style={{ background: tint(list[2].color, 38) }}
                >
                  +{list.length - 3} mais
                </span>
              )}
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
              className="sticky left-0 z-10 min-w-[150px] bg-surface-sunken px-2 py-1 text-left font-bold text-[#0F1F3D]"
            >
              <span style={{ color: '#0F1F3D' }}>Colaborador</span>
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
                className="sticky left-0 z-10 bg-surface px-2 py-1 text-left font-semibold text-[#0F1F3D]"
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
