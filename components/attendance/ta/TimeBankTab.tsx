// components/attendance/ta/TimeBankTab.tsx
// Aba 8.10 — Banco de horas: saldo, extracto de movimentos (livro imutável), pedidos de compensação,
// ajustes manuais do RH (com motivo e auditoria), expiração e transição de ano.

'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';
import { Plus, Scale, SlidersHorizontal, TrendingDown } from 'lucide-react';
import { useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { FormField } from '@/components/ui/FormField';
import { KpiCard } from '@/components/ui/KpiCard';
import { HoursStat } from '@/components/ui/HoursStat';
import { PeriodPills, actionPillClass } from '@/components/ui/Pills';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import { KpiGrid, SimpleTable, TD, TaModal, balanceClass } from './shared';
import { TA_ADMIN_ROLES, TA_MANAGER_ROLES, TA_READ_ROLES } from './constants';
import {
  REQUEST_STATUS_BADGE,
  addDaysYmd,
  fmtHours,
  fmtMin,
  shortDate,
  todayYmd,
} from './format';
import type {
  BalanceRow,
  Compensation,
  Ledger,
  Paginated,
  TimeBankKpis,
  TimeBankSummary,
} from './types';

type View = 'MINE' | 'COMPENSATIONS' | 'TEAM';

const LEDGER_TYPE: Record<
  string,
  { label: string; intent: 'success' | 'danger' | 'info' | 'warning' }
> = {
  CREDIT: { label: 'Crédito', intent: 'success' },
  DEBIT: { label: 'Débito', intent: 'danger' },
  ADJUSTMENT: { label: 'Ajuste', intent: 'info' },
  EXPIRATION: { label: 'Expiração', intent: 'warning' },
};

const SOURCE_LABEL: Record<string, string> = {
  OVERTIME: 'Horas extra',
  REST_DAY_WORK: 'Trabalho em descanso/feriado',
  LATENESS: 'Atraso compensado',
  COMPENSATION_LEAVE: 'Folga de compensação',
  MANUAL: 'Ajuste manual',
  EXPIRY: 'Expiração',
  YEAR_TRANSITION: 'Transição de ano',
};

export function TimeBankTab() {
  const isReader = useHasRole(TA_READ_ROLES);
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const [view, setView] = useState<View>('MINE');
  return (
    <div className="space-y-4">
      {isReader && <TeamKpis />}
      <PeriodPills
        label="Vista"
        options={[
          { value: 'MINE' as View, label: 'O meu saldo' },
          { value: 'COMPENSATIONS' as View, label: 'Compensações' },
          ...(isReader
            ? [{ value: 'TEAM' as View, label: 'Saldos da equipa' }]
            : []),
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'MINE' && <MyBalance />}
      {view === 'COMPENSATIONS' && <Compensations />}
      {view === 'TEAM' && <TeamBalances canAdjust={isAdmin} />}
    </div>
  );
}

interface HeroSectionProps {
  title: string;
  description?: string;
  /** Conteúdo extra no cabeçalho (filtros, botões). */
  extra?: ReactNode;
  children: ReactNode;
}

/** Card com cabeçalho azul-marinho (igual ao dos Modelos de horário). */
function HeroSection({
  title,
  description,
  extra,
  children,
}: HeroSectionProps) {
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
          {extra}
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

function TeamKpis() {
  const kpis = useTa<TimeBankKpis>('/time-bank/kpis');
  return (
    <QueryBoundary
      query={kpis}
      errorTitle="Não foi possível carregar os indicadores do banco de horas"
    >
      {(k) => (
        <KpiGrid>
          <HoursStat
            label="Saldo total da empresa"
            value={fmtHours(k.totalMinutes)}
          />
          <KpiCard
            label="Saldos acima do máximo"
            value={k.aboveMax}
            icon={Scale}
            intent="warning"
          />
          <KpiCard
            label="Saldos negativos"
            value={k.negative}
            icon={TrendingDown}
            intent="danger"
          />
          <HoursStat
            label="Horas a expirar"
            value={fmtHours(k.expiringSoonMinutes)}
            sub={`próximos ${k.expiringWindowDays} dias`}
          />
        </KpiGrid>
      )}
    </QueryBoundary>
  );
}

function MyBalance() {
  const me = useCurrentUser();
  const [userId, setUserId] = useState<number | undefined>();
  const isReader = useHasRole(TA_READ_ROLES);
  const target = userId ?? me.data?.id;
  const summary = useTa<TimeBankSummary>(
    '/time-bank/summary',
    { userId },
    { enabled: !!me.data },
  );
  const [from, setFrom] = useState(addDaysYmd(todayYmd(), -180));
  const ledger = useTa<Ledger>(
    '/time-bank/ledger',
    { userId, from, to: todayYmd() },
    { enabled: !!target },
  );
  return (
    <div className="space-y-4">
      {isReader && (
        <div className="max-w-md">
          <FormField
            label="Ver o saldo de outro colaborador"
            htmlFor="ta-tb-user"
          >
            <EmployeePicker
              id="ta-tb-user"
              variant="underline"
              value={userId}
              onChange={setUserId}
              placeholder="Escreva o nome (vazio = o meu saldo)"
            />
          </FormField>
        </div>
      )}
      <QueryBoundary
        query={summary}
        errorTitle="Não foi possível carregar o saldo"
      >
        {(s) =>
          !s.enabled ? (
            <EmptyState
              title="Banco de horas desactivado"
              description="A empresa ainda não activou o banco de horas nas definições."
            />
          ) : (
            <KpiGrid>
              <HoursStat
                label="Saldo actual"
                value={fmtMin(s.balanceMinutes)}
              />
              <HoursStat
                label="Limite máximo"
                value={fmtHours(s.maxBalanceMinutes)}
              />
              <HoursStat
                label="A expirar"
                value={fmtHours(s.expiringMinutes)}
                sub={
                  s.expiringBefore
                    ? `até ${shortDate(s.expiringBefore)}`
                    : undefined
                }
              />
              <KpiCard
                label="Compensações pendentes"
                value={s.pendingCompensations}
                icon={SlidersHorizontal}
                intent="primary"
              />
            </KpiGrid>
          )
        }
      </QueryBoundary>
      <HeroSection
        title="Extracto de movimentos"
        description="O livro é imutável: nada se edita nem se apaga; os ajustes entram como novos movimentos."
        extra={
          <div className="mt-3 w-44 rounded-md bg-surface text-ink">
            <Input
              aria-label="Desde"
              type="date"
              value={from}
              max={todayYmd()}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
        }
      >
        <QueryBoundary
          query={ledger}
          errorTitle="Não foi possível carregar o extracto"
        >
          {(l) =>
            l.entries.length === 0 ? (
              <EmptyState
                variant="inline"
                title="Sem movimentos neste período"
              />
            ) : (
              <SimpleTable
                caption="Extracto do banco de horas"
                columns={[
                  'Data',
                  'Tipo',
                  'Origem',
                  'Movimento',
                  'Saldo',
                  'Expira',
                  'Nota',
                ]}
              >
                <tr className="bg-surface-sunken text-xs text-ink-muted">
                  <td className={TD} colSpan={4}>
                    Saldo de abertura
                  </td>
                  <td className={`${TD} tabular-nums`}>
                    {fmtMin(l.openingBalance)}
                  </td>
                  <td colSpan={2} />
                </tr>
                {l.entries.map((e) => (
                  <tr key={e.id}>
                    <td className={TD}>{shortDate(e.date)}</td>
                    <td className={TD}>
                      <Badge intent={LEDGER_TYPE[e.type].intent}>
                        {LEDGER_TYPE[e.type].label}
                      </Badge>
                    </td>
                    <td className={TD}>{SOURCE_LABEL[e.source] ?? e.source}</td>
                    <td
                      className={`${TD} tabular-nums ${balanceClass(e.minutes)}`}
                    >
                      {e.minutes > 0 ? '+' : ''}
                      {fmtMin(e.minutes)}
                    </td>
                    <td className={`${TD} tabular-nums`}>
                      {fmtMin(e.balanceAfter)}
                    </td>
                    <td className={TD}>
                      {e.expiresAt ? shortDate(e.expiresAt) : '—'}
                    </td>
                    <td className={`${TD} text-xs text-ink-muted`}>
                      {e.note ?? '—'}
                    </td>
                  </tr>
                ))}
              </SimpleTable>
            )
          }
        </QueryBoundary>
      </HeroSection>
    </div>
  );
}

function Compensations() {
  const notify = useToast();
  const canDecide = useHasRole(TA_MANAGER_ROLES);
  const me = useCurrentUser();
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const list = useTa<Paginated<Compensation>>('/time-bank/compensations', {
    page,
    limit: 15,
  });
  const decide = useTaMutation<{ id: string; approve: boolean }>(
    'post',
    (v) => `/time-bank/compensations/${v.id}/decide`,
    ({ approve }) => ({ approve }),
  );
  const cancel = useTaMutation<string>(
    'post',
    (id) => `/time-bank/compensations/${id}/cancel`,
  );
  return (
    <HeroSection
      title="Pedidos de compensação"
      description="Folga ou saída antecipada paga com o saldo. Aprovar debita o banco e aparece no calendário."
      extra={
        <Button
          intent="onDark"
          className="mt-3 rounded-pill"
          onClick={() => setCreating(true)}
        >
          <Plus size={14} aria-hidden /> Pedir compensação
        </Button>
      }
    >
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os pedidos"
      >
        {(l) =>
          l.data.length === 0 ? (
            <EmptyState variant="inline" title="Sem pedidos de compensação" />
          ) : (
            <>
              <ul className="space-y-2">
                {l.data.map((c) => (
                  <li
                    key={c.id}
                    className="flex flex-wrap items-center gap-2 rounded-card border border-border p-3 font-body text-sm"
                  >
                    <strong className="text-ink">{c.userName}</strong>
                    <span className="text-ink-muted">{shortDate(c.date)}</span>
                    <strong className="tabular-nums">
                      {fmtMin(c.minutes)}
                    </strong>
                    {c.startTime && (
                      <span className="text-xs text-ink-muted">
                        {c.startTime}–{c.endTime}
                      </span>
                    )}
                    <StatusBadge
                      value={c.status}
                      map={REQUEST_STATUS_BADGE}
                      variant="pill"
                    />
                    {c.reason && (
                      <span className="text-xs text-ink-muted">{c.reason}</span>
                    )}
                    <div className="ml-auto flex gap-2">
                      {c.status === 'PENDING' &&
                        canDecide &&
                        c.userId !== me.data?.id && (
                          <>
                            <Button
                              size="xs"
                              onClick={() =>
                                decide.mutate(
                                  { id: c.id, approve: true },
                                  {
                                    onSuccess: () =>
                                      notify({
                                        title: 'Compensação aprovada',
                                        intent: 'success',
                                      }),
                                  },
                                )
                              }
                            >
                              Aprovar
                            </Button>
                            <Button
                              size="xs"
                              intent="danger"
                              onClick={() =>
                                decide.mutate({ id: c.id, approve: false })
                              }
                            >
                              Rejeitar
                            </Button>
                          </>
                        )}
                      {c.status === 'PENDING' && c.userId === me.data?.id && (
                        <Button
                          size="xs"
                          intent="ghost"
                          onClick={() => cancel.mutate(c.id)}
                        >
                          Cancelar
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <Pagination
                page={l.meta.page}
                totalPages={l.meta.totalPages}
                onPageChange={setPage}
                compact
              />
            </>
          )
        }
      </QueryBoundary>
      {creating && <CompensationModal onClose={() => setCreating(false)} />}
    </HeroSection>
  );
}

function CompensationModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const [date, setDate] = useState(addDaysYmd(todayYmd(), 1));
  const [hours, setHours] = useState('2');
  const [start, setStart] = useState('');
  const [reason, setReason] = useState('');
  const send = useTaMutation<Record<string, unknown>>(
    'post',
    '/time-bank/compensations',
  );
  const minutes = Math.round(Number(hours.replace(',', '.')) * 60);
  return (
    <TaModal
      open
      onClose={onClose}
      title="Pedir compensação de horas"
      submitLabel="Enviar pedido"
      disabled={!(minutes >= 15)}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            date,
            minutes,
            startTime: start || undefined,
            reason: reason.trim() || undefined,
          },
          {
            onSuccess: () => {
              notify({
                title: 'Pedido enviado',
                description: 'O gestor foi notificado.',
                intent: 'success',
              });
              onClose();
            },
          },
        )
      }
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <FormField label="Dia" htmlFor="ta-cp-date">
          <Input
            id="ta-cp-date"
            type="date"
            value={date}
            min={todayYmd()}
            onChange={(e) => setDate(e.target.value)}
          />
        </FormField>
        <FormField label="Horas a compensar" htmlFor="ta-cp-hours">
          <Input
            id="ta-cp-hours"
            inputMode="decimal"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
        </FormField>
        <FormField label="A partir das (opcional)" htmlFor="ta-cp-start">
          <Input
            id="ta-cp-start"
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Motivo (opcional)" htmlFor="ta-cp-reason">
        <Textarea
          id="ta-cp-reason"
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}

function TeamBalances({ canAdjust }: { canAdjust: boolean }) {
  const notify = useToast();
  const [page, setPage] = useState(1);
  const [adjusting, setAdjusting] = useState(false);
  const list = useTa<Paginated<BalanceRow>>('/time-bank/balances', {
    page,
    limit: 25,
  });
  const expire = useTaMutation<void, { users: number; minutes: number }>(
    'post',
    '/time-bank/expire',
  );
  const [year, setYear] = useState(new Date().getFullYear() - 1);
  const transition = useTaMutation<{ year: number }, { adjustedUsers: number }>(
    'post',
    '/time-bank/year-transition',
  );
  return (
    <HeroSection
      title="Saldos por colaborador"
      extra={
        canAdjust && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              intent="secondary"
              onClick={() => setAdjusting(true)}
            >
              <SlidersHorizontal size={14} aria-hidden /> Ajuste manual
            </Button>
            <Button
              size="sm"
              intent="secondary"
              loading={expire.isPending}
              onClick={() =>
                expire.mutate(undefined, {
                  onSuccess: (r) =>
                    notify({
                      title: `${r.users} colaboradores com horas expiradas`,
                      intent: 'success',
                    }),
                })
              }
            >
              Expirar horas vencidas
            </Button>
          </div>
        )
      }
    >
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os saldos"
      >
        {(l) =>
          l.data.length === 0 ? (
            <EmptyState variant="inline" title="Sem saldos" />
          ) : (
            <>
              <SimpleTable
                caption="Saldos do banco de horas"
                columns={['Colaborador', 'Saldo']}
              >
                {l.data.map((r) => (
                  <tr key={r.userId}>
                    <td className={`${TD} font-semibold`}>{r.fullName}</td>
                    <td
                      className={`${TD} tabular-nums ${balanceClass(r.balanceMinutes)}`}
                    >
                      {fmtMin(r.balanceMinutes)}
                    </td>
                  </tr>
                ))}
              </SimpleTable>
              <Pagination
                page={l.meta.page}
                totalPages={l.meta.totalPages}
                onPageChange={setPage}
                compact
              />
            </>
          )
        }
      </QueryBoundary>
      {canAdjust && (
        <div className="mt-4 border-t border-border pt-3">
          <div className="flex items-end gap-2">
            <FormField label="Transição de ano" htmlFor="ta-tb-year">
              <Input
                id="ta-tb-year"
                type="number"
                value={year}
                onChange={(e) => setYear(Number(e.target.value))}
              />
            </FormField>
            <button
              type="button"
              className={actionPillClass}
              disabled={transition.isPending}
              onClick={() =>
                transition.mutate(
                  { year },
                  {
                    onSuccess: (r) =>
                      notify({
                        title: `Transição de ${year}: ${r.adjustedUsers} colaboradores ajustados`,
                        intent: 'success',
                      }),
                  },
                )
              }
            >
              {transition.isPending ? 'A fechar…' : 'Fechar ano'}
            </button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Expira o excesso sobre o máximo (perda ou pagamento, conforme a
            política).
          </p>
        </div>
      )}
      {adjusting && <AdjustModal onClose={() => setAdjusting(false)} />}
    </HeroSection>
  );
}

function AdjustModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const [userId, setUserId] = useState<number | undefined>();
  const [hours, setHours] = useState('1');
  const [reason, setReason] = useState('');
  const send = useTaMutation<Record<string, unknown>>(
    'post',
    '/time-bank/adjust',
  );
  const minutes = Math.round(Number(hours.replace(',', '.')) * 60);
  return (
    <TaModal
      open
      onClose={onClose}
      title="Ajuste manual do saldo"
      description="Valor positivo credita, negativo debita. O motivo é obrigatório e fica auditado."
      submitLabel="Registar ajuste"
      disabled={
        !userId ||
        !Number.isFinite(minutes) ||
        minutes === 0 ||
        reason.trim().length < 3
      }
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          { userId, minutes, reason: reason.trim() },
          {
            onSuccess: () => {
              notify({ title: 'Ajuste registado', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Colaborador" htmlFor="ta-adj-user">
        <EmployeePicker id="ta-adj-user" value={userId} onChange={setUserId} />
      </FormField>
      <FormField label="Horas (+/−)" htmlFor="ta-adj-hours">
        <Input
          id="ta-adj-hours"
          inputMode="decimal"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
        />
      </FormField>
      <FormField label="Motivo" htmlFor="ta-adj-reason">
        <Textarea
          id="ta-adj-reason"
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}
