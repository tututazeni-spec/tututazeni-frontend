// components/attendance/ta/SchedulesTab.tsx
// Aba 8.3 — Gestão de horários: modelos (fixo, flexível, turnos, tempo parcial, isenção),
// atribuição colectiva/individual com histórico, pré-visualização da semana, conflitos e feriados.

'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import {
  Archive,
  ArchiveRestore,
  Copy,
  Pencil,
  Plus,
  UserPlus,
} from 'lucide-react';
import { useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import {
  usePositionOptions,
  useUnitOptions,
} from '@/components/onboarding/planData';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { AlertCard } from '@/components/ui/AlertCard';
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { EmptyState } from '@/components/ui/EmptyState';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import { DepartmentSelect, Section, TaModal } from './shared';
import { TA_ADMIN_ROLES } from './constants';
import {
  SCHEDULE_TYPE_LABEL,
  SCOPE_LABEL,
  WEEKDAY_SHORT,
  addDaysYmd,
  fmtMin,
  shortDate,
  todayYmd,
} from './format';
import type {
  AssignmentScope,
  Schedule,
  ScheduleAssignment,
  ScheduleConflicts,
  ScheduleDay,
  ScheduleType,
  WeekPreview,
} from './types';

type View = 'MODELS' | 'ASSIGNMENTS' | 'CONFLICTS';

interface DayForm {
  weekday: number;
  isWorkday: boolean;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  breakPaid: boolean;
  flexStartFrom: string;
  flexStartTo: string;
}

const DEFAULT_DAY = (weekday: number): DayForm => ({
  weekday,
  isWorkday: weekday >= 1 && weekday <= 5,
  startTime: '08:00',
  endTime: '17:00',
  breakMinutes: 60,
  breakPaid: false,
  flexStartFrom: '',
  flexStartTo: '',
});

function toForm(days: ScheduleDay[] | undefined): DayForm[] {
  return Array.from({ length: 7 }, (_, wd) => {
    const d = days?.find((x) => x.weekday === wd);
    if (!d)
      return days ? { ...DEFAULT_DAY(wd), isWorkday: false } : DEFAULT_DAY(wd);
    return {
      weekday: wd,
      isWorkday: d.isWorkday,
      startTime: d.startTime ?? '08:00',
      endTime: d.endTime ?? '17:00',
      breakMinutes: d.breakMinutes,
      breakPaid: d.breakPaid,
      flexStartFrom: d.flexStartFrom ?? '',
      flexStartTo: d.flexStartTo ?? '',
    };
  });
}

export function SchedulesTab() {
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const [view, setView] = useState<View>('MODELS');
  return (
    <div className="space-y-4">
      <PeriodPills
        label="Vista"
        options={[
          { value: 'MODELS' as View, label: 'Modelos de horário' },
          { value: 'ASSIGNMENTS' as View, label: 'Atribuições' },
          ...(isAdmin
            ? [{ value: 'CONFLICTS' as View, label: 'Conflitos' }]
            : []),
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'MODELS' && <Models canEdit={isAdmin} />}
      {view === 'ASSIGNMENTS' && <Assignments canEdit={isAdmin} />}
      {view === 'CONFLICTS' && <Conflicts />}
    </div>
  );
}

// ─── Modelos ──────────────────────────────────────────────────────────────────

function HeroPanel({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-panel border border-border bg-surface shadow-md">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] px-5 pb-10 pt-4 text-white sm:px-8 sm:pb-12 sm:pt-5">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-12 h-52 w-52 rounded-full border-[8px] border-emerald-400/60 bg-gradient-to-br from-emerald-500/30 to-transparent blur-[1px]"
        />
        <Image
          src="/images/calendario.jpeg"
          alt=""
          aria-hidden
          width={768}
          height={512}
          className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-2/5 object-cover sm:block lg:w-1/3"
          style={{
            maskImage: 'linear-gradient(to right, transparent, #000 35%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, #000 35%)',
          }}
        />
        <div className="relative min-w-0 max-w-lg">
          <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            {title}
          </h2>
          {description && (
            <p className="mt-2 font-body text-sm leading-snug text-white/90">
              {description}
            </p>
          )}
          {actions && (
            <div className="mt-3 flex flex-wrap items-center gap-4 text-white/85">
              {actions}
            </div>
          )}
        </div>
      </div>
      <div
        className="relative -mt-6 bg-surface p-4 sm:p-5"
        style={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      >
        {children}
      </div>
    </section>
  );
}

function Models({ canEdit }: { canEdit: boolean }) {
  const notify = useToast();
  const [archived, setArchived] = useState(false);
  const list = useTa<Schedule[]>('/schedules', {
    includeArchived: archived || undefined,
  });
  const [editing, setEditing] = useState<Schedule | 'NEW' | null>(null);
  const dup = useTaMutation<string>(
    'post',
    (id) => `/schedules/${id}/duplicate`,
  );
  const arch = useTaMutation<{ id: string; archive: boolean }>(
    'post',
    (v) => `/schedules/${v.id}/${v.archive ? 'archive' : 'unarchive'}`,
    () => undefined,
  );
  return (
    <section className="overflow-hidden rounded-panel border border-border bg-surface shadow-md">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] px-5 pb-10 pt-4 text-white sm:px-8 sm:pb-12 sm:pt-5">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-10 -top-12 h-52 w-52 rounded-full border-[8px] border-emerald-400/60 bg-gradient-to-br from-emerald-500/30 to-transparent blur-[1px]"
        />
        <Image
          src="/images/calendario.jpeg"
          alt=""
          aria-hidden
          width={768}
          height={512}
          className="pointer-events-none absolute inset-y-0 right-0 hidden h-full w-2/5 object-cover sm:block lg:w-1/3"
          style={{
            maskImage: 'linear-gradient(to right, transparent, #000 35%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent, #000 35%)',
          }}
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="min-w-0 max-w-lg">
            <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
              Modelos de horário
            </h2>
            <p className="mt-2 font-body text-sm leading-snug text-white/90">
              Horas em minutos, com tolerâncias, arredondamentos e regras de
              desconto de intervalo.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-1.5 font-body text-sm text-white/85">
                <Checkbox
                  checked={archived}
                  onChange={(e) => setArchived(e.target.checked)}
                />{' '}
                Ver arquivados
              </label>
              {canEdit && (
                <Button
                  intent="onDark"
                  className="rounded-pill"
                  onClick={() => setEditing('NEW')}
                >
                  <Plus size={14} aria-hidden /> Novo horário
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
      <div
        className="relative -mt-6 bg-surface p-4 sm:p-5"
        style={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      >
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar os horários"
        >
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                title="Ainda não há horários"
                description="Crie o horário da empresa para começar a apurar a assiduidade."
              />
            ) : (
              <ul className="divide-y divide-border font-body">
                {rows.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:gap-6"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <strong className="text-xl font-extrabold text-brand">
                          {s.name}
                        </strong>
                        <span className="rounded-pill bg-blue-700 px-3 py-0.5 text-sm font-semibold text-white">
                          {SCHEDULE_TYPE_LABEL[s.type]}
                        </span>
                        {s.archived && (
                          <span className="rounded-pill bg-surface-sunken px-3 py-0.5 text-sm font-semibold text-ink-muted">
                            Arquivado
                          </span>
                        )}
                      </div>
                      <div className="max-w-4xl">
                        <ul className="mt-2.5 grid grid-cols-7 gap-2 text-center sm:gap-3">
                          {Array.from({ length: 7 }, (_, wd) => {
                            const d = s.days.find((x) => x.weekday === wd);
                            return (
                              <li
                                key={wd}
                                className={
                                  d?.isWorkday
                                    ? 'rounded-panel bg-gradient-to-b from-[#0a2a6b] to-[#04163f] px-1 py-1.5 text-white shadow-sm'
                                    : 'rounded-panel bg-slate-200 px-1 py-1.5 text-slate-600'
                                }
                              >
                                <div className="text-xs font-semibold sm:text-sm">
                                  {WEEKDAY_SHORT[wd]}
                                </div>
                                <div className="text-xs font-bold sm:text-sm">
                                  {d?.isWorkday
                                    ? fmtMin(d.expectedMinutes)
                                    : '—'}
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                        {canEdit && (
                          <div className="mt-3 grid gap-2 sm:grid-cols-[1.25fr_1fr_1fr] sm:gap-3">
                            <Button
                              intent="primary"
                              className="h-9 rounded-pill bg-blue-700 text-sm shadow-md hover:bg-blue-800"
                              onClick={() => setEditing(s)}
                            >
                              <Pencil size={16} aria-hidden /> Editar
                            </Button>
                            <Button
                              intent="ghost"
                              className="h-9 rounded-pill border border-slate-200 bg-slate-100 text-sm text-brand shadow-sm hover:bg-slate-200 hover:text-brand"
                              onClick={() =>
                                dup.mutate(s.id, {
                                  onSuccess: () =>
                                    notify({
                                      title: 'Horário duplicado',
                                      intent: 'success',
                                    }),
                                })
                              }
                            >
                              <Copy size={16} aria-hidden /> Duplicar
                            </Button>
                            <Button
                              intent="ghost"
                              className="h-9 rounded-pill border border-slate-200 bg-slate-100 text-sm text-brand shadow-sm hover:bg-slate-200 hover:text-brand"
                              onClick={() =>
                                arch.mutate(
                                  { id: s.id, archive: !s.archived },
                                  {
                                    onSuccess: () =>
                                      notify({
                                        title: s.archived
                                          ? 'Horário reposto'
                                          : 'Horário arquivado',
                                        intent: 'success',
                                      }),
                                  },
                                )
                              }
                            >
                              {s.archived ? (
                                <ArchiveRestore size={16} aria-hidden />
                              ) : (
                                <Archive size={16} aria-hidden />
                              )}{' '}
                              {s.archived ? 'Repor' : 'Arquivar'}
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 rounded-panel border-2 border-dashed border-brand/40 bg-brand-soft px-5 py-3 text-center lg:w-56">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-ink-muted">
                        Vigência
                      </p>
                      <p className="mt-0.5 text-lg font-extrabold text-brand">
                        {shortDate(s.validFrom.slice(0, 10))}
                        {s.validTo
                          ? ` → ${shortDate(s.validTo.slice(0, 10))}`
                          : ' → sem fim'}
                      </p>
                      <p className="mt-1 border-t border-brand/20 pt-1 text-sm font-semibold text-ink">
                        {s.assignmentCount ?? 0} atribuições
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
        {editing && (
          <ScheduleModal
            schedule={editing === 'NEW' ? null : editing}
            onClose={() => setEditing(null)}
          />
        )}
      </div>
    </section>
  );
}

function ScheduleModal({
  schedule,
  onClose,
}: {
  schedule: Schedule | null;
  onClose: () => void;
}) {
  const notify = useToast();
  const [name, setName] = useState(schedule?.name ?? '');
  const [description, setDescription] = useState(schedule?.description ?? '');
  const [type, setType] = useState<ScheduleType>(schedule?.type ?? 'FIXED');
  const [validFrom, setValidFrom] = useState(
    schedule?.validFrom.slice(0, 10) ?? todayYmd(),
  );
  const [validTo, setValidTo] = useState(schedule?.validTo?.slice(0, 10) ?? '');
  const [tolerance, setTolerance] = useState(
    String(schedule?.toleranceMinutes ?? ''),
  );
  const [rounding, setRounding] = useState(
    String(schedule?.roundingMinutes ?? ''),
  );
  const [deduction, setDeduction] = useState(
    schedule?.breakDeductionMode ?? 'NONE',
  );
  const [minDaily, setMinDaily] = useState(
    String(schedule?.minDailyMinutes ?? ''),
  );
  const [days, setDays] = useState<DayForm[]>(toForm(schedule?.days));
  const save = useTaMutation<{ id?: string; body: Record<string, unknown> }>(
    schedule ? 'put' : 'post',
    (v) => (v.id ? `/schedules/${v.id}` : '/schedules'),
    (v) => v.body,
  );
  const setDay = (wd: number, patch: Partial<DayForm>) =>
    setDays((ds) => ds.map((d) => (d.weekday === wd ? { ...d, ...patch } : d)));
  const num = (v: string): number | undefined =>
    v.trim() === '' ? undefined : Number(v);
  const valid =
    name.trim().length > 1 &&
    days.some((d) => d.isWorkday || type === 'EXEMPT');

  return (
    <TaModal
      open
      wide
      onClose={onClose}
      title={schedule ? 'Editar horário' : 'Novo horário'}
      description="Os minutos previstos de cada dia são calculados pelo servidor (período menos intervalo não pago)."
      submitLabel="Guardar"
      disabled={!valid}
      loading={save.isPending}
      onSubmit={() =>
        save.mutate(
          {
            id: schedule?.id,
            body: {
              name: name.trim(),
              description: description.trim() || undefined,
              type,
              validFrom,
              validTo: validTo || undefined,
              toleranceMinutes: num(tolerance),
              roundingMinutes: num(rounding),
              breakDeductionMode: deduction,
              minDailyMinutes: num(minDaily),
              days: days.map((d) =>
                d.isWorkday
                  ? {
                      weekday: d.weekday,
                      isWorkday: true,
                      startTime: d.startTime,
                      endTime: d.endTime,
                      breakMinutes: d.breakMinutes,
                      breakPaid: d.breakPaid,
                      flexStartFrom:
                        type === 'FLEXIBLE' && d.flexStartFrom
                          ? d.flexStartFrom
                          : undefined,
                      flexStartTo:
                        type === 'FLEXIBLE' && d.flexStartTo
                          ? d.flexStartTo
                          : undefined,
                    }
                  : { weekday: d.weekday, isWorkday: false },
              ),
            },
          },
          {
            onSuccess: () => {
              notify({ title: 'Horário guardado', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Nome" htmlFor="ta-sch-name">
          <Input
            id="ta-sch-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </FormField>
        <FormField label="Tipo" htmlFor="ta-sch-type">
          <NativeSelect
            id="ta-sch-type"
            value={type}
            onChange={(e) => setType(e.target.value as ScheduleType)}
          >
            {(Object.keys(SCHEDULE_TYPE_LABEL) as ScheduleType[]).map((t) => (
              <option key={t} value={t}>
                {SCHEDULE_TYPE_LABEL[t]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Início da vigência" htmlFor="ta-sch-from">
          <Input
            id="ta-sch-from"
            type="date"
            value={validFrom}
            onChange={(e) => setValidFrom(e.target.value)}
          />
        </FormField>
        <FormField label="Fim da vigência (opcional)" htmlFor="ta-sch-to">
          <Input
            id="ta-sch-to"
            type="date"
            value={validTo}
            onChange={(e) => setValidTo(e.target.value)}
          />
        </FormField>
        <FormField
          label="Tolerância de entrada (min)"
          htmlFor="ta-sch-tol"
          hint="Vazio = a das definições"
        >
          <Input
            id="ta-sch-tol"
            type="number"
            min={0}
            value={tolerance}
            onChange={(e) => setTolerance(e.target.value)}
          />
        </FormField>
        <FormField label="Arredondamento (min)" htmlFor="ta-sch-round">
          <Input
            id="ta-sch-round"
            type="number"
            min={0}
            value={rounding}
            onChange={(e) => setRounding(e.target.value)}
          />
        </FormField>
        <FormField label="Desconto de intervalo" htmlFor="ta-sch-ded">
          <NativeSelect
            id="ta-sch-ded"
            value={deduction}
            onChange={(e) => setDeduction(e.target.value)}
          >
            <option value="NONE">Só o intervalo registado</option>
            <option value="AUTO_DEDUCT">
              Descontar o intervalo previsto se não houver marcações
            </option>
          </NativeSelect>
        </FormField>
        {type === 'FLEXIBLE' && (
          <FormField label="Horas mínimas por dia (min)" htmlFor="ta-sch-min">
            <Input
              id="ta-sch-min"
              type="number"
              min={0}
              value={minDaily}
              onChange={(e) => setMinDaily(e.target.value)}
            />
          </FormField>
        )}
      </div>
      <FormField label="Descrição" htmlFor="ta-sch-desc">
        <Textarea
          id="ta-sch-desc"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </FormField>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] font-body text-sm">
          <thead className="text-left text-xs text-ink-muted">
            <tr>
              <th className="px-2 py-1">Dia</th>
              <th className="px-2 py-1">Trabalha</th>
              <th className="px-2 py-1">Entrada</th>
              <th className="px-2 py-1">Saída</th>
              <th className="px-2 py-1">Intervalo (min)</th>
              <th className="px-2 py-1">Pago</th>
              {type === 'FLEXIBLE' && (
                <th className="px-2 py-1">Janela de entrada</th>
              )}
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.weekday} className={d.isWorkday ? '' : 'opacity-60'}>
                <td className="px-2 py-1 font-semibold">
                  {WEEKDAY_SHORT[d.weekday]}
                </td>
                <td className="px-2 py-1">
                  <Checkbox
                    aria-label={`${WEEKDAY_SHORT[d.weekday]} é dia de trabalho`}
                    checked={d.isWorkday}
                    onChange={(e) =>
                      setDay(d.weekday, { isWorkday: e.target.checked })
                    }
                  />
                </td>
                <td className="px-2 py-1">
                  <Input
                    aria-label="Entrada"
                    type="time"
                    disabled={!d.isWorkday}
                    value={d.startTime}
                    onChange={(e) =>
                      setDay(d.weekday, { startTime: e.target.value })
                    }
                  />
                </td>
                <td className="px-2 py-1">
                  <Input
                    aria-label="Saída"
                    type="time"
                    disabled={!d.isWorkday}
                    value={d.endTime}
                    onChange={(e) =>
                      setDay(d.weekday, { endTime: e.target.value })
                    }
                  />
                </td>
                <td className="px-2 py-1">
                  <Input
                    aria-label="Intervalo"
                    type="number"
                    min={0}
                    disabled={!d.isWorkday}
                    value={d.breakMinutes}
                    onChange={(e) =>
                      setDay(d.weekday, {
                        breakMinutes: Number(e.target.value),
                      })
                    }
                  />
                </td>
                <td className="px-2 py-1">
                  <Checkbox
                    aria-label="Intervalo pago"
                    disabled={!d.isWorkday}
                    checked={d.breakPaid}
                    onChange={(e) =>
                      setDay(d.weekday, { breakPaid: e.target.checked })
                    }
                  />
                </td>
                {type === 'FLEXIBLE' && (
                  <td className="px-2 py-1">
                    <div className="flex gap-1">
                      <Input
                        aria-label="Janela de entrada: de"
                        type="time"
                        disabled={!d.isWorkday}
                        value={d.flexStartFrom}
                        onChange={(e) =>
                          setDay(d.weekday, { flexStartFrom: e.target.value })
                        }
                      />
                      <Input
                        aria-label="Janela de entrada: até"
                        type="time"
                        disabled={!d.isWorkday}
                        value={d.flexStartTo}
                        onChange={(e) =>
                          setDay(d.weekday, { flexStartTo: e.target.value })
                        }
                      />
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </TaModal>
  );
}

// ─── Atribuições ──────────────────────────────────────────────────────────────

/** Atribuições de departamento ficam à frente das restantes, seja qual for o título; cada grupo mantém a sua ordem. */
function departmentsFirst(rows: ScheduleAssignment[]): ScheduleAssignment[] {
  return [
    ...rows.filter((r) => r.scope === 'DEPARTMENT'),
    ...rows.filter((r) => r.scope !== 'DEPARTMENT'),
  ];
}

function Assignments({ canEdit }: { canEdit: boolean }) {
  const notify = useToast();
  const [activeOnly, setActiveOnly] = useState(true);
  const [assigning, setAssigning] = useState(false);
  const list = useTa<ScheduleAssignment[]>('/schedules/assignments', {
    activeOnly: activeOnly || undefined,
  });
  const end = useTaMutation<{ id: string; endDate: string }>(
    'patch',
    (v) => `/schedules/assignments/${v.id}/end`,
    ({ endDate }) => ({ endDate }),
  );
  const [previewUser, setPreviewUser] = useState<number | undefined>();
  const models = useTa<Schedule[]>('/schedules', { includeArchived: true });
  const daysBySchedule = new Map(
    (models.data ?? []).map((m) => [m.id, m.days] as const),
  );

  return (
    <div className="space-y-4">
      <HeroPanel
        title="Quem tem que horário"
        description="Prioridade: individual › equipa › cargo › local › departamento › empresa. O histórico nunca é sobrescrito."
        actions={
          <>
            <label className="flex items-center gap-1.5 font-body text-sm text-white/85">
              <Checkbox
                checked={activeOnly}
                onChange={(e) => setActiveOnly(e.target.checked)}
              />{' '}
              Só em vigor
            </label>
            {canEdit && (
              <Button
                intent="onDark"
                className="rounded-pill"
                onClick={() => setAssigning(true)}
              >
                <UserPlus size={14} aria-hidden /> Atribuir horário
              </Button>
            )}
          </>
        }
      >
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar as atribuições"
        >
          {(fetched) => {
            const rows = departmentsFirst(fetched);
            return rows.length === 0 ? (
              <EmptyState variant="inline" title="Sem atribuições" />
            ) : (
              <ul className="divide-y divide-border font-body">
                {rows.map((a) => (
                  <li
                    key={a.id}
                    className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 lg:flex-row lg:items-center lg:gap-6"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <strong className="text-xl font-extrabold text-brand">
                          {a.targetName}
                        </strong>
                        <span className="rounded-pill bg-blue-700 px-3 py-0.5 text-sm font-semibold text-white">
                          {SCOPE_LABEL[a.scope]}
                        </span>
                      </div>
                      <div className="max-w-4xl">
                        {daysBySchedule.has(a.scheduleId) && (
                          <ul className="mt-2.5 grid grid-cols-7 gap-2 text-center sm:gap-3">
                            {Array.from({ length: 7 }, (_, wd) => {
                              const d = daysBySchedule
                                .get(a.scheduleId)
                                ?.find((x) => x.weekday === wd);
                              return (
                                <li
                                  key={wd}
                                  className={
                                    d?.isWorkday
                                      ? 'rounded-panel bg-gradient-to-b from-[#0a2a6b] to-[#04163f] px-1 py-1.5 text-white shadow-sm'
                                      : 'rounded-panel bg-slate-200 px-1 py-1.5 text-slate-600'
                                  }
                                >
                                  <div className="text-xs font-semibold sm:text-sm">
                                    {WEEKDAY_SHORT[wd]}
                                  </div>
                                  <div className="text-xs font-bold sm:text-sm">
                                    {d?.isWorkday
                                      ? fmtMin(d.expectedMinutes)
                                      : '—'}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                        <p className="mt-2 text-sm text-ink-muted">
                          <span className="font-semibold text-ink">
                            Motivo:
                          </span>{' '}
                          {a.reason ?? '—'}
                        </p>
                        {((a.scope === 'USER' && a.scopeRefId) ||
                          (canEdit && !a.endDate)) && (
                          <div className="mt-3 grid gap-2 sm:grid-cols-2 sm:gap-3">
                            {a.scope === 'USER' && a.scopeRefId && (
                              <Button
                                intent="primary"
                                className="h-9 rounded-pill bg-blue-700 text-sm shadow-md hover:bg-blue-800"
                                onClick={() =>
                                  setPreviewUser(a.scopeRefId ?? undefined)
                                }
                              >
                                Ver semana
                              </Button>
                            )}
                            {canEdit && !a.endDate && (
                              <Button
                                intent="ghost"
                                className="h-9 rounded-pill border border-slate-200 bg-slate-100 text-sm text-brand shadow-sm hover:bg-slate-200 hover:text-brand"
                                onClick={() =>
                                  end.mutate(
                                    { id: a.id, endDate: todayYmd() },
                                    {
                                      onSuccess: () =>
                                        notify({
                                          title: 'Atribuição terminada',
                                          intent: 'success',
                                        }),
                                    },
                                  )
                                }
                              >
                                Terminar
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 rounded-panel border-2 border-dashed border-brand/40 bg-brand-soft px-5 py-3 text-center lg:w-56">
                      <p className="mb-1.5 border-b border-brand/20 pb-1.5 text-base font-extrabold text-brand">
                        {a.schedule.name}
                      </p>
                      <p className="text-[11px] font-bold uppercase tracking-widest text-ink-muted">
                        Período
                      </p>
                      <p className="mt-0.5 text-lg font-extrabold text-brand">
                        {shortDate(a.startDate.slice(0, 10))}
                        {a.endDate
                          ? ` → ${shortDate(a.endDate.slice(0, 10))}`
                          : ' → sem fim'}
                      </p>
                      <p className="mt-1 border-t border-brand/20 pt-1 text-sm font-semibold text-ink">
                        {a.endDate ? 'Terminada' : 'Em vigor'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            );
          }}
        </QueryBoundary>
      </HeroPanel>
      <WeekPreviewPanel userId={previewUser} />
      {assigning && <AssignModal onClose={() => setAssigning(false)} />}
    </div>
  );
}

function WeekPreviewPanel({ userId }: { userId?: number }) {
  const [from, setFrom] = useState(todayYmd());
  const preview = useTa<WeekPreview>('/schedules/preview', {
    userId,
    from,
    days: 7,
  });
  return (
    <HeroPanel
      title="Pré-visualizar a semana"
      description={
        userId ? undefined : 'O seu horário efectivo nos próximos 7 dias.'
      }
    >
      <div className="mb-3 flex items-end gap-2">
        <FormField label="A partir de" htmlFor="ta-prev-from">
          <Input
            id="ta-prev-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value || todayYmd())}
          />
        </FormField>
        {from > todayYmd() && (
          <Button
            intent="ghost"
            className="h-9 rounded-pill border border-slate-200 bg-slate-100 text-sm text-brand shadow-sm hover:bg-slate-200 hover:text-brand"
            onClick={() => {
              const prev = addDaysYmd(from, -7);
              setFrom(prev < todayYmd() ? todayYmd() : prev);
            }}
          >
            Semana anterior
          </Button>
        )}
        <Button
          intent="ghost"
          className="h-9 rounded-pill border border-slate-200 bg-slate-100 text-sm text-brand shadow-sm hover:bg-slate-200 hover:text-brand"
          onClick={() => setFrom(addDaysYmd(from, 7))}
        >
          Semana seguinte
        </Button>
      </div>
      <QueryBoundary
        query={preview}
        errorTitle="Não foi possível pré-visualizar"
      >
        {(p) => (
          <div>
            <p className="mb-2 font-body text-sm font-semibold text-ink">
              {p.user.fullName}
            </p>
            <ul className="grid grid-cols-7 gap-2 text-center font-body sm:gap-3">
              {p.days.map((d) => (
                <li
                  key={d.date}
                  className={
                    d.holiday
                      ? 'rounded-panel bg-warning-subtle px-1 py-2 text-warning-ink'
                      : d.schedule?.isWorkday || !d.schedule
                        ? 'rounded-panel bg-gradient-to-b from-[#0a2a6b] to-[#04163f] px-1 py-2 text-white shadow-sm'
                        : 'rounded-panel bg-slate-200 px-1 py-2 text-slate-600'
                  }
                >
                  <div className="text-xs font-semibold sm:text-sm">
                    {shortDate(d.date)}
                  </div>
                  {d.holiday ? (
                    <div className="text-xs font-bold sm:text-sm">
                      {d.holiday}
                    </div>
                  ) : d.schedule?.isWorkday ? (
                    <div className="text-xs font-bold sm:text-sm">
                      {d.schedule.startTime}–{d.schedule.endTime}
                      <div className="font-semibold text-white/80">
                        {fmtMin(d.schedule.expectedMinutes)}
                      </div>
                    </div>
                  ) : (
                    <div className="break-words text-xs font-bold leading-tight sm:text-sm">
                      {d.schedule ? 'Folga' : 'Sem horário'}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </QueryBoundary>
    </HeroPanel>
  );
}

function AssignModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const schedules = useTa<Schedule[]>('/schedules');
  const positions = usePositionOptions();
  const units = useUnitOptions();
  const [scheduleId, setScheduleId] = useState('');
  const [scope, setScope] = useState<AssignmentScope>('DEPARTMENT');
  const [refId, setRefId] = useState<number | undefined>();
  const [startDate, setStartDate] = useState(todayYmd());
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const send = useTaMutation<Record<string, unknown>>(
    'post',
    '/schedules/assignments',
  );
  const needsRef = scope !== 'COMPANY';
  const valid =
    !!scheduleId &&
    (!needsRef || refId) &&
    (scope !== 'USER' || reason.trim().length > 2);
  return (
    <TaModal
      open
      onClose={onClose}
      title="Atribuir horário"
      description="A atribuição anterior do mesmo destino é terminada na véspera (não é apagada)."
      submitLabel="Atribuir"
      disabled={!valid}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            scheduleId,
            targets: [{ scope, scopeRefId: needsRef ? refId : undefined }],
            startDate,
            endDate: endDate || undefined,
            reason: reason.trim() || undefined,
          },
          {
            onSuccess: () => {
              notify({ title: 'Horário atribuído', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Horário" htmlFor="ta-as-sch">
        <NativeSelect
          id="ta-as-sch"
          value={scheduleId}
          onChange={(e) => setScheduleId(e.target.value)}
        >
          <option value="">Escolher…</option>
          {(schedules.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Atribuir a" htmlFor="ta-as-scope">
        <NativeSelect
          id="ta-as-scope"
          value={scope}
          onChange={(e) => {
            setScope(e.target.value as AssignmentScope);
            setRefId(undefined);
          }}
        >
          {(Object.keys(SCOPE_LABEL) as AssignmentScope[]).map((s) => (
            <option key={s} value={s}>
              {SCOPE_LABEL[s]}
              {s === 'TEAM' ? ' (equipa de um gestor)' : ''}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {scope === 'DEPARTMENT' && (
        <FormField label="Departamento" htmlFor="ta-as-dep">
          <DepartmentSelect id="ta-as-dep" value={refId} onChange={setRefId} />
        </FormField>
      )}
      {(scope === 'USER' || scope === 'TEAM') && (
        <FormField
          label={scope === 'USER' ? 'Colaborador' : 'Gestor da equipa'}
          htmlFor="ta-as-user"
        >
          <EmployeePicker id="ta-as-user" value={refId} onChange={setRefId} />
        </FormField>
      )}
      {scope === 'POSITION' && (
        <FormField label="Cargo" htmlFor="ta-as-pos">
          <NativeSelect
            id="ta-as-pos"
            value={refId ?? ''}
            onChange={(e) =>
              setRefId(e.target.value ? Number(e.target.value) : undefined)
            }
          >
            <option value="">Escolher…</option>
            {positions.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      )}
      {scope === 'LOCATION' && (
        <FormField label="Local de trabalho (unidade)" htmlFor="ta-as-loc">
          <NativeSelect
            id="ta-as-loc"
            value={refId ?? ''}
            onChange={(e) =>
              setRefId(e.target.value ? Number(e.target.value) : undefined)
            }
          >
            <option value="">Escolher…</option>
            {units.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Início" htmlFor="ta-as-from">
          <Input
            id="ta-as-from"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </FormField>
        <FormField label="Fim (opcional)" htmlFor="ta-as-to">
          <Input
            id="ta-as-to"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </FormField>
      </div>
      <FormField
        label={
          scope === 'USER'
            ? 'Motivo da excepção (obrigatório)'
            : 'Motivo (opcional)'
        }
        htmlFor="ta-as-reason"
      >
        <Input
          id="ta-as-reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}

// ─── Conflitos ────────────────────────────────────────────────────────────────

function Conflicts() {
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const conflicts = useTa<ScheduleConflicts>('/schedules/conflicts', {
    departmentId,
  });
  const [assignUser, setAssignUser] = useState<{
    id: number;
    fullName: string;
    firstDay: string;
  } | null>(null);
  const [fixing, setFixing] = useState<
    ScheduleConflicts['overlaps'][number] | null
  >(null);
  return (
    <Section
      title="Conflitos e lacunas"
      hint="Atribuições sobrepostas e colaboradores sem horário nos próximos 30 dias."
      titleClassName="text-2xl font-extrabold leading-tight sm:text-3xl"
    >
      <div className="mb-3 w-64">
        <DepartmentSelect
          variant="underline"
          value={departmentId}
          onChange={setDepartmentId}
        />
      </div>
      <QueryBoundary
        query={conflicts}
        errorTitle="Não foi possível verificar os conflitos"
      >
        {(c) => (
          <div className="space-y-3 font-body text-sm text-ink">
            {(c.overlaps.length > 0 || c.unassignedTotal > 0) && (
              <AlertCard
                variant="warning"
                title={
                  c.unassignedTotal > 0
                    ? `${c.unassignedTotal} ${c.unassignedTotal === 1 ? 'colaborador sem horário' : 'colaboradores sem horário'}`
                    : `${c.overlaps.length} ${c.overlaps.length === 1 ? 'atribuição sobreposta' : 'atribuições sobrepostas'}`
                }
                message={`Atribuições sobrepostas: ${c.overlaps.length} · Colaboradores sem horário: ${c.unassignedTotal}. Atribua um horário para evitar faltas indevidas.`}
              />
            )}
            {c.overlaps.length === 0 && c.unassignedTotal === 0 && (
              <EmptyState
                variant="inline"
                title="Sem conflitos"
                description="Todos os colaboradores têm um horário atribuído."
              />
            )}
            {c.overlaps.length > 0 && (
              <ul className="grid gap-1 sm:grid-cols-2">
                {c.overlaps.map((o) => (
                  <li key={`${o.scope}:${o.scopeRefId ?? ''}`}>
                    <button
                      type="button"
                      onClick={() => setFixing(o)}
                      className="flex w-full justify-between rounded bg-danger-subtle px-3 py-1.5 text-left text-danger-ink hover:brightness-95"
                    >
                      <span className="font-semibold">
                        {SCOPE_LABEL[o.scope]}
                        {o.scopeRefId ? ` #${o.scopeRefId}` : ''}
                      </span>
                      <span className="text-xs">
                        {o.assignments.length} sobrepostas · corrigir
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {c.unassigned.length > 0 && (
              <ul className="grid gap-1 sm:grid-cols-2">
                {c.unassigned.slice(0, 40).map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => setAssignUser(u)}
                      title="Atribuir horário"
                      className="flex w-full items-center justify-between gap-3 rounded px-2 py-1.5 text-left text-[#0F1F3D] hover:bg-slate-100"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Avatar
                          name={u.fullName}
                          url={u.avatarUrl ?? undefined}
                          className="h-8 w-8 shrink-0 text-xs"
                        />
                        <span className="truncate font-semibold hover:underline">
                          {u.fullName}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs">
                        sem horário desde {shortDate(u.firstDay)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </QueryBoundary>
      {assignUser && (
        <QuickAssignModal
          user={assignUser}
          onClose={() => setAssignUser(null)}
        />
      )}
      {fixing && (
        <FixOverlapModal overlap={fixing} onClose={() => setFixing(null)} />
      )}
    </Section>
  );
}

/** Modal pequeno: atribui um horário individual a um colaborador sem horário. */
function QuickAssignModal({
  user,
  onClose,
}: {
  user: { id: number; fullName: string; firstDay: string };
  onClose: () => void;
}) {
  const notify = useToast();
  const schedules = useTa<Schedule[]>('/schedules');
  const [scheduleId, setScheduleId] = useState('');
  const [startDate, setStartDate] = useState(user.firstDay);
  const send = useTaMutation<Record<string, unknown>>(
    'post',
    '/schedules/assignments',
  );
  return (
    <TaModal
      open
      onClose={onClose}
      title="Atribuir horário"
      description={user.fullName}
      submitLabel="Atribuir"
      disabled={!scheduleId || !startDate}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            scheduleId,
            targets: [{ scope: 'USER', scopeRefId: user.id }],
            startDate,
            reason: 'Atribuição a partir dos conflitos (sem horário)',
          },
          {
            onSuccess: () => {
              notify({ title: 'Horário atribuído', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Horário" htmlFor="ta-qa-sch">
        <NativeSelect
          id="ta-qa-sch"
          value={scheduleId}
          onChange={(e) => setScheduleId(e.target.value)}
        >
          <option value="">Escolher…</option>
          {(schedules.data ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label="Início" htmlFor="ta-qa-from">
        <Input
          id="ta-qa-from"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}

/** Modal pequeno: termina as atribuições anteriores na véspera da seguinte. */
function FixOverlapModal({
  overlap,
  onClose,
}: {
  overlap: ScheduleConflicts['overlaps'][number];
  onClose: () => void;
}) {
  const notify = useToast();
  const list = useTa<ScheduleAssignment[]>('/schedules/assignments');
  const end = useTaMutation<{ id: string; endDate: string }>(
    'patch',
    (v) => `/schedules/assignments/${v.id}/end`,
    ({ endDate }) => ({ endDate }),
  );
  const rows = (list.data ?? [])
    .filter((a) => overlap.assignments.includes(a.id))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const endFor = (i: number): string => {
    const own = rows[i].startDate.slice(0, 10);
    const dayBefore = addDaysYmd(rows[i + 1].startDate.slice(0, 10), -1);
    return dayBefore < own ? own : dayBefore;
  };
  return (
    <TaModal
      open
      onClose={onClose}
      title="Corrigir sobreposição"
      description="Termine a atribuição anterior na véspera da seguinte. O histórico não é apagado."
      submitLabel="Corrigir"
      disabled={rows.length < 2}
      loading={end.isPending}
      onSubmit={async () => {
        try {
          for (let i = 0; i < rows.length - 1; i++) {
            await end.mutateAsync({ id: rows[i].id, endDate: endFor(i) });
          }
          notify({ title: 'Sobreposição corrigida', intent: 'success' });
          onClose();
        } catch {
          /* o erro é mostrado pelo handler global */
        }
      }}
    >
      <QueryBoundary query={list} errorTitle="Não foi possível carregar">
        {() => (
          <ul className="space-y-1.5 font-body text-sm">
            {rows.map((a, i) => (
              <li key={a.id} className="rounded bg-slate-100 px-3 py-2 text-ink">
                <strong>{a.schedule.name}</strong> ·{' '}
                {shortDate(a.startDate.slice(0, 10))}
                {a.endDate
                  ? ` → ${shortDate(a.endDate.slice(0, 10))}`
                  : ' → sem fim'}
                <span className="block text-xs text-ink-muted">
                  {i < rows.length - 1
                    ? `Passa a terminar em ${shortDate(endFor(i))}`
                    : 'Mantém-se em vigor'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </QueryBoundary>
    </TaModal>
  );
}
