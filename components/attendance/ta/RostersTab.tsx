// components/attendance/ta/RostersTab.tsx
// Aba 8.11 — Gestão de escalas: regras de cobertura, planeamento por posto (arrastar e largar),
// sugestão automática com equidade, indicadores verde/amarelo/vermelho, vagas de turno e versões.

'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, FileClock, Plus, Send, User } from 'lucide-react';
import { useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { KpiCard } from '@/components/ui/KpiCard';
import { HoursStat } from '@/components/ui/HoursStat';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import { PeriodPills, actionPillClass } from '@/components/ui/Pills';
import { cn } from '@/lib/cn';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  usePositionOptions,
  useRoleOptions,
} from '@/components/users/createUserData';
import { roleLabel } from '@/lib/roles';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import {
  DepartmentSelect,
  HeroSection,
  KpiGrid,
  Section,
  SimpleTable,
  TD,
  TaModal,
} from './shared';
import { TA_ADMIN_ROLES, TA_MANAGER_ROLES, TA_READ_ROLES } from './constants';
import {
  WEEKDAY_SHORT,
  addDaysYmd,
  eachDayYmd,
  fmtHours,
  shortDate,
  todayYmd,
  weekdayOfYmd,
} from './format';
import type {
  Availability,
  CoverageRule,
  CoverageState,
  OpenSlot,
  Proposal,
  RosterDetail,
  RosterKpis,
  RosterListItem,
  RosterSlot,
  ShiftGrid,
} from './types';

type View = 'ROSTERS' | 'RULES' | 'OPEN' | 'AVAILABILITY';

const STATE_STYLE: Record<CoverageState, { cls: string; label: string }> = {
  GREEN: {
    cls: 'bg-success text-white',
    label: 'Coberto',
  },
  YELLOW: {
    cls: 'bg-warning text-white',
    label: 'Abaixo do ideal',
  },
  RED: {
    cls: 'bg-danger text-white',
    label: 'Descoberto',
  },
  OVER: {
    cls: 'bg-info text-white',
    label: 'Acima do máximo',
  },
};

/** Legenda da regra de cores da cobertura (verde / amarelo / vermelho). */
const COVERAGE_LEGEND = [
  { dot: 'bg-green-500', label: 'Verde: coberto' },
  { dot: 'bg-amber-400', label: 'Amarelo: abaixo do ideal' },
  { dot: 'bg-red-500', label: 'Vermelho: descoberto' },
] as const;

export function RostersTab() {
  const isReader = useHasRole(TA_READ_ROLES);
  const [view, setView] = useState<View>(isReader ? 'ROSTERS' : 'OPEN');
  const options = [
    ...(isReader
      ? [
          { value: 'ROSTERS' as View, label: 'Escalas' },
          { value: 'RULES' as View, label: 'Regras de cobertura' },
        ]
      : []),
    { value: 'OPEN' as View, label: 'Vagas de turno' },
    { value: 'AVAILABILITY' as View, label: 'A minha disponibilidade' },
  ];
  return (
    <div className="space-y-4">
      <PeriodPills
        label="Vista"
        options={options}
        value={view}
        onChange={setView}
      />
      {view === 'ROSTERS' && <RosterList />}
      {view === 'RULES' && <Rules />}
      {view === 'OPEN' && <OpenSlots />}
      {view === 'AVAILABILITY' && <MyAvailability />}
    </div>
  );
}

// ─── Lista e detalhe ──────────────────────────────────────────────────────────

function RosterList() {
  const canWrite = useHasRole(TA_MANAGER_ROLES);
  const [openId, setOpenId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const list = useTa<RosterListItem[]>('/rosters');
  const still = !!useReducedMotion();
  if (openId) return <RosterView id={openId} onBack={() => setOpenId(null)} />;
  return (
    <section className="relative overflow-hidden rounded-[20px] border border-brand-line bg-white shadow-[0_6px_20px_rgba(15,31,61,0.12)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -right-6 -top-10 hidden h-28 w-56 sm:block"
      >
        <div className="absolute right-16 top-0 h-full w-14 -skew-x-[35deg] bg-gradient-to-b from-[#2f63c7] to-[#0a2260]" />
        <div className="absolute right-6 top-0 h-full w-14 -skew-x-[35deg] bg-gradient-to-b from-[#0e3180] to-[#12946B]" />
        <div className="absolute right-[-10px] top-0 h-full w-14 -skew-x-[35deg] bg-[#12946B]" />
      </div>
      <header className="relative flex items-center gap-4 px-5 pb-3 pt-4 sm:px-6">
        <PanelIcon still={still} />
        <span aria-hidden className="h-12 w-px shrink-0 bg-[#0a2260]/40" />
        <div className="min-w-0 sm:max-w-[70%]">
          <h2 className="font-display text-lg font-bold leading-tight text-[#0a2260]">
            Escalas de trabalho
          </h2>
          <p className="mt-0.5 font-body text-xs text-[#0a2260]/85 sm:text-sm">
            Planeamento por período: quantas pessoas, em que posto e a que
            horas.
          </p>
        </div>
      </header>
      <div className="relative border-t border-brand-line/60 px-5 pb-4 pt-3 sm:px-6">
        {canWrite && (
          <div className="mb-3 flex justify-end">
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus size={14} aria-hidden /> Nova escala
            </Button>
          </div>
        )}
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar as escalas"
        >
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                title="Ainda não há escalas"
                description="Crie uma escala e defina primeiro as regras de cobertura."
              />
            ) : (
              <ul className="grid gap-3 md:grid-cols-2">
                {rows.map((r) => (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setOpenId(r.id)}
                      className="relative block w-full overflow-hidden rounded-[20px] bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] px-5 py-4 text-left font-body text-sm text-white shadow-md transition-shadow hover:shadow-[0_10px_24px_rgba(21,47,89,0.3)]"
                    >
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full border-[6px] border-emerald-400/60 bg-gradient-to-br from-emerald-500/30 to-transparent blur-[1px]"
                      />
                      <span className="relative block">
                        <span className="flex flex-wrap items-center gap-2">
                          <strong className="font-display text-xl font-extrabold leading-tight">
                            {r.name}
                          </strong>
                          <span className="rounded-pill bg-blue-700 px-3 py-0.5 text-xs font-semibold text-white">
                            {r.status === 'PUBLISHED'
                              ? 'Publicada'
                              : 'Rascunho'}
                          </span>
                          <span className="text-xs text-white/80">
                            v{r.version}
                          </span>
                        </span>
                        <span className="mt-1.5 block text-xs text-white/90">
                          {shortDate(r.startDate.slice(0, 10))} →{' '}
                          {shortDate(r.endDate.slice(0, 10))} · {r.slotCount}{' '}
                          postos-turno
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
        {creating && (
          <CreateRosterModal
            onClose={() => setCreating(false)}
            onCreated={setOpenId}
          />
        )}
      </div>
    </section>
  );
}

/** Ícone do cabeçalho: halo a pulsar (parado se o utilizador reduz o movimento). */
function PanelIcon({ still }: { still: boolean }) {
  return (
    <span className="relative flex h-16 w-16 shrink-0 items-center justify-center">
      {!still && (
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full bg-[#2f63c7]/30"
          animate={{ scale: [1, 1.25], opacity: [0.7, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <span className="absolute inset-0 rounded-full bg-[#DCE8FA] ring-4 ring-[#EEF3FC]" />
      <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-[#04163f] to-[#0e3180] text-white">
        <CalendarDays size={24} aria-hidden />
      </span>
    </span>
  );
}

function CreateRosterModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const notify = useToast();
  const [name, setName] = useState('');
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [start, setStart] = useState(addDaysYmd(todayYmd(), 1));
  const [end, setEnd] = useState(addDaysYmd(todayYmd(), 28));
  const send = useTaMutation<Record<string, unknown>, { id: string }>(
    'post',
    '/rosters',
  );
  return (
    <TaModal
      open
      onClose={onClose}
      title="Nova escala"
      submitLabel="Criar"
      disabled={name.trim().length < 2}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          { name: name.trim(), departmentId, startDate: start, endDate: end },
          {
            onSuccess: (r) => {
              notify({ title: 'Escala criada', intent: 'success' });
              onClose();
              onCreated(r.id);
            },
          },
        )
      }
    >
      <FormField label="Nome" htmlFor="ta-ro-name">
        <Input
          id="ta-ro-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <FormField label="Departamento" htmlFor="ta-ro-dep">
        <DepartmentSelect
          id="ta-ro-dep"
          value={departmentId}
          onChange={setDepartmentId}
        />
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="De" htmlFor="ta-ro-from">
          <Input
            id="ta-ro-from"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </FormField>
        <FormField label="Até" htmlFor="ta-ro-to">
          <Input
            id="ta-ro-to"
            type="date"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </FormField>
      </div>
    </TaModal>
  );
}

function RosterView({ id, onBack }: { id: string; onBack: () => void }) {
  const notify = useToast();
  const canWrite = useHasRole(TA_MANAGER_ROLES);
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const detail = useTa<RosterDetail>(`/rosters/${id}`);
  const kpis = useTa<RosterKpis>(`/rosters/${id}/kpis`);
  const rules = useTa<CoverageRule[]>('/rosters/rules');
  const [proposals, setProposals] = useState<Proposal[] | null>(null);
  const [slot, setSlot] = useState<RosterSlot | null>(null);
  const [force, setForce] = useState(false);
  const suggest = useTaMutation<
    { apply: boolean },
    { proposals: Proposal[]; filled: number; unfilled: number }
  >('post', `/rosters/${id}/suggest`);
  const publish = useTaMutation<{ force?: boolean }, { warnings: string[] }>(
    'post',
    `/rosters/${id}/publish`,
  );
  const revise = useTaMutation<void>('post', `/rosters/${id}/revise`);
  const addSlots = useTaMutation<
    { slots: Array<Record<string, unknown>> },
    { created: number }
  >('post', `/rosters/${id}/slots`);

  const r = detail.data?.roster;
  const draft = r?.status === 'DRAFT';
  const gridRange = r
    ? { from: r.startDate.slice(0, 10), to: r.endDate.slice(0, 10) }
    : null;
  const people = useTa<ShiftGrid>(
    '/shifts/grid',
    {
      from: gridRange?.from,
      to: gridRange ? addDaysYmd(gridRange.from, 0) : undefined,
      departmentId: r?.departmentId ?? undefined,
    },
    { enabled: !!gridRange && canWrite },
  );

  function createFromRules() {
    if (!r || !rules.data) return;
    const out: Array<Record<string, unknown>> = [];
    for (const rule of rules.data.filter(
      (x) =>
        x.active &&
        (!r.departmentId ||
          !x.departmentId ||
          x.departmentId === r.departmentId),
    )) {
      for (const d of eachDayYmd(
        r.startDate.slice(0, 10),
        r.endDate.slice(0, 10),
      )) {
        if (!rule.weekdays.includes(weekdayOfYmd(d))) continue;
        for (let i = 0; i < rule.minPeople; i++) {
          out.push({
            date: d,
            postName: rule.postName,
            startTime: rule.startTime,
            endTime: rule.endTime,
          });
        }
      }
    }
    if (out.length === 0) {
      notify({
        title: 'Sem regras aplicáveis',
        description: 'Crie primeiro as regras de cobertura.',
        intent: 'info',
      });
      return;
    }
    // O servidor aceita até 300 postos por pedido.
    void (async () => {
      for (let i = 0; i < out.length; i += 300)
        await addSlots.mutateAsync({ slots: out.slice(i, i + 300) });
      notify({
        title: `${out.length} postos criados`,
        description:
          'Estão em aberto: arraste colaboradores para os preencher.',
        intent: 'success',
      });
    })();
  }

  function onDrop(slotRow: RosterSlot, userId: number) {
    void fetchAssign(slotRow.id, userId);
  }
  const assign = useTaMutation<
    { slotId: string; userId: number | null; force?: boolean },
    { warnings: Array<{ message: string }> }
  >(
    'patch',
    (v) => `/rosters/slots/${v.slotId}`,
    ({ userId, force: f }) => ({ userId, force: f || undefined }),
  );
  async function fetchAssign(slotId: string, userId: number | null) {
    try {
      const res = await assign.mutateAsync({
        slotId,
        userId,
        force: isAdmin && force,
      });
      if (res.warnings.length)
        notify({
          title: 'Atribuído com avisos',
          description: res.warnings.map((w) => w.message).join(' '),
          intent: 'info',
        });
    } catch {
      /* o erro (regras de descanso, ausência…) já é mostrado pelo tratador global */
    }
  }

  return (
    <div className="space-y-4">
      <Button size="sm" intent="ghost" onClick={onBack}>
        ← Todas as escalas
      </Button>
      <QueryBoundary
        query={detail}
        errorTitle="Não foi possível carregar a escala"
      >
        {(d) => (
          <>
            <HeroSection
              title={d.roster.name}
              description={`${shortDate(d.roster.startDate.slice(0, 10))} → ${shortDate(d.roster.endDate.slice(0, 10))} · versão ${d.roster.version}`}
              actions={
                canWrite && (
                  <>
                    {draft ? (
                      <>
                        <Button
                          size="sm"
                          intent="onDarkGhost"
                          onClick={createFromRules}
                          loading={addSlots.isPending}
                        >
                          Criar postos das regras
                        </Button>
                        <Button
                          size="sm"
                          intent="onDarkGhost"
                          loading={suggest.isPending}
                          onClick={() =>
                            suggest.mutate(
                              { apply: false },
                              { onSuccess: (s) => setProposals(s.proposals) },
                            )
                          }
                        >
                          Sugerir escala
                        </Button>
                        <Button
                          size="sm"
                          intent="onDark"
                          loading={publish.isPending}
                          onClick={() =>
                            publish.mutate(
                              { force: force || undefined },
                              {
                                onSuccess: () =>
                                  notify({
                                    title: 'Escala publicada',
                                    description:
                                      'Os turnos foram criados e os colaboradores notificados.',
                                    intent: 'success',
                                  }),
                              },
                            )
                          }
                        >
                          <Send size={14} aria-hidden /> Publicar
                        </Button>
                      </>
                    ) : (
                      <Button
                        size="sm"
                        intent="onDark"
                        loading={revise.isPending}
                        onClick={() =>
                          revise.mutate(undefined, {
                            onSuccess: () =>
                              notify({
                                title: 'Nova versão em rascunho',
                                intent: 'success',
                              }),
                          })
                        }
                      >
                        <FileClock size={14} aria-hidden /> Rever (nova versão)
                      </Button>
                    )}
                  </>
                )
              }
            >
              {isAdmin && draft && (
                <label className="mb-2 flex items-center gap-1.5 font-body text-xs text-ink-muted">
                  <Checkbox
                    checked={force}
                    onChange={(e) => setForce(e.target.checked)}
                  />{' '}
                  Ignorar violações e descobertos ao atribuir/publicar (RH)
                </label>
              )}
              <QueryBoundary
                query={kpis}
                errorTitle="Não foi possível carregar os indicadores"
              >
                {(k) => (
                  <KpiGrid>
                    <DonutStatCard
                      label="Taxa de cobertura"
                      value={k.coverageRate}
                    />
                    <KpiCard
                      label="Turnos descobertos"
                      value={k.uncovered}
                      icon={FileClock}
                      intent="danger"
                    />
                    <HoursStat
                      label="Horas extra por falta de cobertura"
                      value={fmtHours(k.overtimeMinutes)}
                    />
                    <DonutStatCard
                      label="Equidade entre colaboradores"
                      value={k.equityIndex}
                    />
                  </KpiGrid>
                )}
              </QueryBoundary>
            </HeroSection>

            {d.violations.length > 0 && (
              <p className="rounded-control bg-danger-subtle px-3 py-2 font-body text-sm text-danger-ink">
                {d.violations.length} violação(ões):{' '}
                {d.violations
                  .slice(0, 3)
                  .map(
                    (v) =>
                      `${v.fullName} (${shortDate(v.date)}) — ${v.message}`,
                  )
                  .join(' · ')}
              </p>
            )}

            <section className="relative overflow-hidden rounded-panel bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] p-4 text-white shadow-md sm:p-6">
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-16 -right-10 h-48 w-72 rounded-full border-[8px] border-emerald-400/60"
              />
              <header className="relative mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                <h2 className="border-r border-white/30 pr-6 font-display text-3xl font-extrabold leading-tight">
                  Cobertura
                </h2>
                <ul
                  className="space-y-1 font-body text-sm text-white/90"
                  aria-label="Legenda"
                >
                  {COVERAGE_LEGEND.map((l) => (
                    <li key={l.label} className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className={`h-2.5 w-2.5 rounded-full ${l.dot}`}
                      />
                      {l.label}
                    </li>
                  ))}
                </ul>
              </header>
              <div className="relative rounded-panel bg-white/95 p-3 text-ink shadow-sm">
                {d.coverage.length === 0 ? (
                  <EmptyState
                    variant="inline"
                    title="Sem regras de cobertura aplicáveis"
                    description="Defina as regras na vista «Regras de cobertura»."
                  />
                ) : (
                  <ul className="grid gap-x-4 gap-y-2 md:grid-cols-2">
                    {d.coverage.slice(0, 120).map((c) => (
                      <li
                        key={`${c.ruleId}-${c.date}`}
                        className="flex items-center gap-3 rounded-control bg-white px-2 py-1.5 shadow-sm"
                        title={STATE_STYLE[c.state].label}
                      >
                        <span className="rounded-control bg-brand px-2.5 py-1.5 font-display text-sm font-bold tabular-nums text-white">
                          {shortDate(c.date)}
                        </span>
                        <div className="min-w-0 font-body text-xs leading-tight">
                          <div className="truncate font-semibold text-ink">
                            {c.postName} {c.startTime}–{c.endTime}
                          </div>
                          <div className="text-ink-muted">
                            {c.assigned}/{c.required}
                            {c.ideal ? ` (ideal ${c.ideal})` : ''}
                            {c.open > 0 ? ` - ${c.open} em aberto` : ''}
                          </div>
                        </div>
                        <span
                          className={`ml-auto shrink-0 rounded-pill px-2 py-0.5 font-body text-[11px] font-semibold ${STATE_STYLE[c.state].cls}`}
                        >
                          {STATE_STYLE[c.state].label}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            <section className="relative overflow-hidden rounded-panel bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] p-4 text-white shadow-md sm:p-6">
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-16 -right-10 h-48 w-72 rounded-full border-[8px] border-emerald-400/60"
              />
              <header className="relative mb-4 flex flex-wrap items-center gap-x-6 gap-y-2">
                <h2 className="border-r border-white/30 pr-6 font-display text-3xl font-extrabold leading-tight">
                  Postos e turnos
                </h2>
                <p className="max-w-md font-body text-sm text-white/90">
                  {draft && canWrite
                    ? 'Arraste um colaborador para um posto, ou clique no posto para escolher.'
                    : 'Escala publicada: use «Rever» para alterar.'}
                </p>
              </header>
              <div className="relative grid gap-4 rounded-panel bg-white/95 p-3 text-ink shadow-sm lg:grid-cols-[260px_minmax(0,1fr)]">
                {canWrite && draft && (
                  <ul
                    className="max-h-[70vh] overflow-y-auto rounded-control"
                    aria-label="Colaboradores"
                  >
                    {(people.data?.rows ?? []).map((u) => (
                      <li
                        key={u.userId}
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData('text/plain', String(u.userId))
                        }
                        className="flex cursor-grab items-center gap-3 px-3 py-1.5 font-body text-sm text-brand odd:bg-[#eef2fb] even:bg-white active:cursor-grabbing"
                      >
                        <User
                          size={18}
                          fill="currentColor"
                          aria-hidden
                          className="shrink-0 text-brand"
                        />
                        <span className="truncate">{u.fullName}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="min-w-0">
                  {d.slots.length === 0 ? (
                    <EmptyState
                      variant="inline"
                      title="Sem postos"
                      description="Use «Criar postos das regras» para os gerar."
                    />
                  ) : (
                    <SimpleTable
                      caption="Postos e turnos"
                      columns={['Dia', 'Posto', 'Horário', 'Colaborador']}
                    >
                      {d.slots.slice(0, 400).map((s) => (
                        <tr
                          key={s.id}
                          onDragOver={(e) =>
                            draft && canWrite && e.preventDefault()
                          }
                          onDrop={(e) => {
                            e.preventDefault();
                            const uid = Number(
                              e.dataTransfer.getData('text/plain'),
                            );
                            if (uid) onDrop(s, uid);
                          }}
                        >
                          <td className={TD}>
                            {WEEKDAY_SHORT[weekdayOfYmd(s.date)]}{' '}
                            {shortDate(s.date)}
                          </td>
                          <td className={TD}>{s.postName}</td>
                          <td className={`${TD} tabular-nums`}>
                            {s.startTime}–{s.endTime}
                          </td>
                          <td className={TD}>
                            {s.fullName ? (
                              draft && canWrite ? (
                                <button
                                  type="button"
                                  className="text-left underline-offset-2 hover:underline"
                                  onClick={() => setSlot(s)}
                                >
                                  {s.fullName}
                                </button>
                              ) : (
                                s.fullName
                              )
                            ) : (
                              <div className="flex items-center justify-between gap-3">
                                <span className="rounded-pill bg-warning px-2.5 py-0.5 font-body text-xs font-semibold text-white">
                                  Vaga em aberto
                                </span>
                                {draft && canWrite && (
                                  <button
                                    type="button"
                                    className={cn(
                                      actionPillClass,
                                      'px-3 py-0.5 text-xs',
                                    )}
                                    onClick={() => setSlot(s)}
                                  >
                                    Atribuir
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </SimpleTable>
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </QueryBoundary>

      {proposals && (
        <TaModal
          open
          wide
          onClose={() => setProposals(null)}
          title="Escala sugerida"
          description="Cumpre a cobertura mínima respeitando descanso, ausências, indisponibilidades e equidade."
          submitLabel="Aplicar sugestão"
          disabled={proposals.every((p) => !p.userId)}
          loading={suggest.isPending}
          onSubmit={() =>
            suggest.mutate(
              { apply: true },
              {
                onSuccess: () => {
                  notify({
                    title: 'Sugestão aplicada ao rascunho',
                    intent: 'success',
                  });
                  setProposals(null);
                },
              },
            )
          }
        >
          {proposals.length === 0 ? (
            <p className="font-body text-sm text-ink-muted">
              Não há lacunas para preencher.
            </p>
          ) : (
            <ul className="max-h-72 space-y-1 overflow-y-auto font-body text-sm">
              {proposals.map((p, i) => (
                <li
                  key={`${p.date}-${p.postName}-${i}`}
                  className="flex justify-between gap-3"
                >
                  <span className="text-ink">
                    {shortDate(p.date)} · {p.postName} {p.startTime}–{p.endTime}
                  </span>
                  <span
                    className={
                      p.userId ? 'text-success-ink' : 'text-danger-ink'
                    }
                  >
                    {p.fullName ?? 'Sem candidato elegível'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </TaModal>
      )}
      {slot && (
        <SlotModal
          slot={slot}
          onClose={() => setSlot(null)}
          onAssign={(uid) =>
            void fetchAssign(slot.id, uid).then(() => setSlot(null))
          }
        />
      )}
    </div>
  );
}

function SlotModal({
  slot,
  onClose,
  onAssign,
}: {
  slot: RosterSlot;
  onClose: () => void;
  onAssign: (userId: number | null) => void;
}) {
  const subs = useTa<
    Array<{ userId: number; fullName: string; preferred: boolean }>
  >(`/rosters/slots/${slot.id}/substitutes`);
  const [userId, setUserId] = useState<number | undefined>();
  return (
    <TaModal
      open
      onClose={onClose}
      title={`${slot.postName} · ${shortDate(slot.date)}`}
      description={`${slot.startTime}–${slot.endTime}`}
    >
      <p className="font-body text-xs font-semibold uppercase text-ink-muted">
        Disponíveis e elegíveis
      </p>
      <QueryBoundary
        query={subs}
        errorTitle="Não foi possível carregar os substitutos"
      >
        {(rows) =>
          rows.length === 0 ? (
            <p className="font-body text-sm text-ink-muted">
              Ninguém elegível neste momento.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {rows.map((u) => (
                <li key={u.userId}>
                  <Button
                    size="xs"
                    intent="secondary"
                    onClick={() => onAssign(u.userId)}
                  >
                    {u.fullName}
                    {u.preferred && ' ★'}
                  </Button>
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
      <FormField label="Ou escolher outro colaborador" htmlFor="ta-slot-user">
        <EmployeePicker id="ta-slot-user" value={userId} onChange={setUserId} />
      </FormField>
      <div className="flex justify-between gap-2">
        {slot.userId ? (
          <Button size="sm" intent="ghostDanger" onClick={() => onAssign(null)}>
            Libertar (abrir vaga)
          </Button>
        ) : (
          <span />
        )}
        <Button
          size="sm"
          disabled={!userId}
          onClick={() => userId && onAssign(userId)}
        >
          Atribuir
        </Button>
      </div>
    </TaModal>
  );
}

// ─── Regras de cobertura ──────────────────────────────────────────────────────

function Rules() {
  const notify = useToast();
  const canWrite = useHasRole(TA_MANAGER_ROLES);
  const rules = useTa<CoverageRule[]>('/rosters/rules');
  const [creating, setCreating] = useState(false);
  const off = useTaMutation<string>('delete', (id) => `/rosters/rules/${id}`);
  return (
    <HeroSection
      title="Regras de cobertura"
      description="Por departamento, posto, dia e faixa horária: mínimo, ideal e máximo de pessoas."
      actions={
        canWrite && (
          <Button
            intent="onDark"
            className="rounded-pill"
            onClick={() => setCreating(true)}
          >
            <Plus size={14} aria-hidden /> Nova regra
          </Button>
        )
      }
    >
      <QueryBoundary
        query={rules}
        errorTitle="Não foi possível carregar as regras"
      >
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState variant="inline" title="Sem regras de cobertura" />
          ) : (
            <SimpleTable
              caption="Regras de cobertura"
              columns={[
                'Posto',
                'Dias',
                'Horário',
                'Mín.',
                'Ideal',
                'Máx.',
                'Estado',
                '',
              ]}
            >
              {rows.map((r) => (
                <tr key={r.id} className={r.active ? '' : 'opacity-50'}>
                  <td className={`${TD} font-semibold`}>{r.postName}</td>
                  <td className={TD}>
                    {r.weekdays.map((w) => WEEKDAY_SHORT[w]).join(', ')}
                  </td>
                  <td className={`${TD} tabular-nums`}>
                    {r.startTime}–{r.endTime}
                  </td>
                  <td className={TD}>{r.minPeople}</td>
                  <td className={TD}>{r.idealPeople ?? '—'}</td>
                  <td className={TD}>{r.maxPeople ?? '—'}</td>
                  <td className={TD}>{r.active ? 'Activa' : 'Inactiva'}</td>
                  <td className={TD}>
                    {canWrite && r.active && (
                      <Button
                        size="xs"
                        intent="ghost"
                        onClick={() =>
                          off.mutate(r.id, {
                            onSuccess: () =>
                              notify({
                                title: 'Regra desactivada',
                                intent: 'success',
                              }),
                          })
                        }
                      >
                        Desactivar
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </SimpleTable>
          )
        }
      </QueryBoundary>
      {creating && <RuleModal onClose={() => setCreating(false)} />}
    </HeroSection>
  );
}

function RuleModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const positions = usePositionOptions();
  const roles = useRoleOptions();
  const [post, setPost] = useState('');
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [weekdays, setWeekdays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('16:00');
  const [min, setMin] = useState(1);
  const [ideal, setIdeal] = useState('');
  const [max, setMax] = useState('');
  const send = useTaMutation<Record<string, unknown>>('post', '/rosters/rules');
  return (
    <TaModal
      open
      onClose={onClose}
      title="Nova regra de cobertura"
      submitLabel="Criar"
      disabled={post.trim().length < 2 || weekdays.length === 0}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            postName: post.trim(),
            departmentId,
            weekdays,
            startTime: start,
            endTime: end,
            minPeople: min,
            idealPeople: ideal ? Number(ideal) : undefined,
            maxPeople: max ? Number(max) : undefined,
          },
          {
            onSuccess: () => {
              notify({ title: 'Regra criada', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Posto / função" htmlFor="ta-rl-post">
        <NativeSelect
          id="ta-rl-post"
          value={post}
          onChange={(e) => setPost(e.target.value)}
        >
          <option value="">Seleccione um cargo ou função…</option>
          {positions.options.length > 0 && (
            <optgroup label="Cargos">
              {positions.options.map((o) => (
                <option key={`p-${o.value}`} value={o.label}>
                  {o.label}
                </option>
              ))}
            </optgroup>
          )}
          {roles.options.length > 0 && (
            <optgroup label="Funções">
              {roles.options.map((o) => (
                <option key={`r-${o.value}`} value={roleLabel(o.label)}>
                  {roleLabel(o.label)}
                </option>
              ))}
            </optgroup>
          )}
        </NativeSelect>
      </FormField>
      <FormField label="Departamento" htmlFor="ta-rl-dep">
        <DepartmentSelect
          id="ta-rl-dep"
          value={departmentId}
          onChange={setDepartmentId}
        />
      </FormField>
      <fieldset>
        <legend className="mb-1 font-body text-sm font-medium text-ink">
          Dias da semana
        </legend>
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4, 5, 6, 0].map((w) => (
            <label
              key={w}
              className="flex items-center gap-1 font-body text-sm text-ink"
            >
              <Checkbox
                checked={weekdays.includes(w)}
                onChange={(e) =>
                  setWeekdays((cur) =>
                    e.target.checked ? [...cur, w] : cur.filter((x) => x !== w),
                  )
                }
              />
              {WEEKDAY_SHORT[w]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Início" htmlFor="ta-rl-start">
          <Input
            id="ta-rl-start"
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </FormField>
        <FormField label="Fim" htmlFor="ta-rl-end">
          <Input
            id="ta-rl-end"
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </FormField>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField label="Mínimo" htmlFor="ta-rl-min">
          <Input
            id="ta-rl-min"
            type="number"
            min={1}
            value={min}
            onChange={(e) => setMin(Number(e.target.value))}
          />
        </FormField>
        <FormField label="Ideal" htmlFor="ta-rl-ideal">
          <Input
            id="ta-rl-ideal"
            type="number"
            min={1}
            value={ideal}
            onChange={(e) => setIdeal(e.target.value)}
          />
        </FormField>
        <FormField label="Máximo" htmlFor="ta-rl-max">
          <Input
            id="ta-rl-max"
            type="number"
            min={1}
            value={max}
            onChange={(e) => setMax(e.target.value)}
          />
        </FormField>
      </div>
    </TaModal>
  );
}

// ─── Vagas e disponibilidade ──────────────────────────────────────────────────

function OpenSlots() {
  const notify = useToast();
  const slots = useTa<OpenSlot[]>('/rosters/open-slots');
  const claim = useTaMutation<string>(
    'post',
    (id) => `/rosters/slots/${id}/claim`,
  );
  return (
    <HeroSection
      title="Vagas de turno em aberto"
      description="Pode aceitar as vagas para as quais é elegível (descanso mínimo, ausências e disponibilidade)."
    >
      <QueryBoundary
        query={slots}
        errorTitle="Não foi possível carregar as vagas"
      >
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState variant="inline" title="Sem vagas em aberto" />
          ) : (
            <ul className="space-y-2">
              {rows.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center gap-3 rounded-card border border-border p-3 font-body text-sm"
                >
                  <strong className="text-ink">
                    {shortDate(s.date)} · {s.postName}
                  </strong>
                  <span className="tabular-nums text-ink-muted">
                    {s.startTime}–{s.endTime}
                  </span>
                  <span className="text-xs text-ink-muted">{s.rosterName}</span>
                  {s.eligible ? (
                    <Button
                      size="sm"
                      className="ml-auto"
                      onClick={() =>
                        claim.mutate(s.id, {
                          onSuccess: () =>
                            notify({
                              title: 'Vaga aceite',
                              description: 'O gestor foi notificado.',
                              intent: 'success',
                            }),
                        })
                      }
                    >
                      Aceitar vaga
                    </Button>
                  ) : (
                    <span className="ml-auto text-xs text-warning-ink">
                      {s.reasons[0] ?? 'Não elegível'}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
    </HeroSection>
  );
}

function MyAvailability() {
  const notify = useToast();
  const from = todayYmd();
  const to = addDaysYmd(from, 29);
  const list = useTa<Availability[]>('/rosters/availability', { from, to });
  const save = useTaMutation<{ items: Array<{ date: string; kind: string }> }>(
    'put',
    '/rosters/availability',
  );
  const kindOf = (d: string) =>
    list.data?.find((a) => a.date.slice(0, 10) === d)?.kind ?? 'AVAILABLE';
  return (
    <HeroSection
      title="A minha disponibilidade"
      description="Marque os dias em que não pode ou prefere trabalhar. A sugestão de escalas respeita-os."
    >
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar a disponibilidade"
      >
        {() => (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {eachDayYmd(from, to).map((d) => (
              <li
                key={d}
                className="flex items-center justify-between gap-2 rounded border border-border px-3 py-1.5 font-body text-sm"
              >
                <span className="text-ink">
                  {WEEKDAY_SHORT[weekdayOfYmd(d)]} {shortDate(d)}
                </span>
                <NativeSelect
                  aria-label={`Disponibilidade em ${shortDate(d)}`}
                  density="sm"
                  value={kindOf(d)}
                  onChange={(e) =>
                    save.mutate(
                      { items: [{ date: d, kind: e.target.value }] },
                      {
                        onSuccess: () =>
                          notify({
                            title: 'Disponibilidade guardada',
                            intent: 'success',
                          }),
                      },
                    )
                  }
                >
                  <option value="AVAILABLE">Disponível</option>
                  <option value="PREFERRED">Prefiro trabalhar</option>
                  <option value="UNAVAILABLE">Indisponível</option>
                </NativeSelect>
              </li>
            ))}
          </ul>
        )}
      </QueryBoundary>
    </HeroSection>
  );
}
