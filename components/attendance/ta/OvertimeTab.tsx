// components/attendance/ta/OvertimeTab.tsx
// Aba 8.8 — Trabalho extraordinário: pedidos prévios e horas detectadas no apuramento, fluxo
// gestor → RH (se exceder o limite) → aprovado / rejeitado / devolvido, limites e majorações
// configuráveis, destino em pagamento ou banco de horas.

'use client';

import { useState } from 'react';
import {
  CalendarClock,
  CalendarDays,
  Clock,
  CreditCard,
  Hourglass,
  Inbox,
  Plus,
  ScanSearch,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { motion, useReducedMotion } from 'framer-motion';
import { useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/providers/ToastProvider';
import { formatKz } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { KpiCard } from '@/components/ui/KpiCard';
import { WalletStat } from '@/components/roi-impact/WalletStat';
import { PeriodPills } from '@/components/ui/Pills';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { EmptyState } from '@/components/ui/EmptyState';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import { KpiGrid, Section, TaModal } from './shared';
import { TA_ADMIN_ROLES, TA_MANAGER_ROLES, TA_READ_ROLES } from './constants';
import {
  DAY_TYPE_LABEL,
  OVERTIME_STATUS_BADGE,
  fmtHours,
  monthRange,
  shortDate,
  todayYmd,
} from './format';
import type {
  OvertimeKpis,
  OvertimeRequest,
  OvertimeTarget,
  OvertimeUsage,
  Paginated,
} from './types';

type View = 'MINE' | 'INBOX' | 'ALL';

const TARGET_LABEL: Record<OvertimeTarget, string> = {
  PAYMENT: 'Pagamento',
  TIME_BANK: 'Banco de horas',
};

export function OvertimeTab() {
  const isReader = useHasRole(TA_READ_ROLES);
  const isManager = useHasRole(TA_MANAGER_ROLES);
  const [view, setView] = useState<View>(isManager ? 'INBOX' : 'MINE');
  const options = [
    ...(isManager ? [{ value: 'INBOX' as View, label: 'Para decidir' }] : []),
    { value: 'MINE' as View, label: 'Os meus pedidos' },
    ...(isReader ? [{ value: 'ALL' as View, label: 'Todos' }] : []),
  ];
  return (
    <div className="space-y-4">
      {isReader && <OvertimeKpisPanel />}
      <PeriodPills
        label="Vista"
        options={options}
        value={view}
        onChange={setView}
      />
      <RequestsList view={view} />
      <UsagePanel />
    </div>
  );
}

function OvertimeKpisPanel() {
  const month = monthRange(todayYmd());
  const kpis = useTa<OvertimeKpis>('/overtime/kpis', {
    from: month.from,
    to: month.to,
  });
  return (
    <QueryBoundary
      query={kpis}
      errorTitle="Não foi possível carregar os indicadores"
    >
      {(k) => (
        <>
          <KpiGrid>
            <KpiCard
              label="Horas extra no mês"
              value={fmtHours(k.approvedMinutes)}
              icon={Hourglass}
              intent="primary"
              sub="aprovadas"
            />
            <div className="flex items-center justify-center">
              <WalletStat
                zoom
                tight
                plainValue
                image="/images/carteira-vermelha.png"
                money="coins"
                tone="red"
                label="Custo estimado"
                value={
                  k.estimatedCost === null ? '—' : formatKz(k.estimatedCost)
                }
                sub={
                  k.estimatedCost === null ? 'visível ao RH' : 'com majorações'
                }
              />
            </div>
            <KpiCard
              label="Pedidos pendentes"
              value={k.pendingRequests}
              icon={Inbox}
              intent="info"
            />
            <KpiCard
              label="Colaboradores com horas"
              value={k.topEmployees.length}
              icon={Users}
              intent="success"
            />
          </KpiGrid>
          {(k.topEmployees.length > 0 || k.topDepartments.length > 0) && (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <Section title="Top colaboradores">
                <ol className="space-y-1 font-body text-sm">
                  {k.topEmployees.slice(0, 5).map((e) => (
                    <li key={e.userId} className="flex justify-between">
                      <span className="text-ink">{e.fullName}</span>
                      <span className="tabular-nums text-ink-muted">
                        {fmtHours(e.minutes)}
                      </span>
                    </li>
                  ))}
                </ol>
              </Section>
              <Section title="Top departamentos">
                <ol className="space-y-1 font-body text-sm">
                  {k.topDepartments.map((d) => (
                    <li key={d.name} className="flex justify-between">
                      <span className="text-ink">{d.name}</span>
                      <span className="tabular-nums text-ink-muted">
                        {fmtHours(d.minutes)}
                      </span>
                    </li>
                  ))}
                </ol>
              </Section>
            </div>
          )}
        </>
      )}
    </QueryBoundary>
  );
}

function RequestsList({ view }: { view: View }) {
  const notify = useToast();
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [deciding, setDeciding] = useState<OvertimeRequest | null>(null);
  const [editing, setEditing] = useState<OvertimeRequest | null>(null);
  const me = useCurrentUser();
  const params =
    view === 'INBOX'
      ? { awaitingMe: true, page, limit: 15 }
      : view === 'ALL'
        ? { page, limit: 15 }
        : { page, limit: 15, userId: me.data?.id };
  const list = useTa<
    Paginated<OvertimeRequest & { requestedById?: number | null }>
  >('/overtime', params, {
    enabled: view !== 'MINE' || !!me.data?.id,
  });
  const detect = useTaMutation<
    { from: string; to: string },
    { created: number }
  >('post', '/overtime/detect');
  const cancel = useTaMutation<string>(
    'post',
    (id) => `/overtime/${id}/cancel`,
  );

  return (
    <section className="overflow-hidden rounded-[20px] border border-brand-line bg-white shadow-[0_6px_20px_rgba(15,31,61,0.12)]">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] px-5 py-4 text-white">
        <div className="flex min-w-0 items-center gap-3">
          <CalendarClock size={34} strokeWidth={1.5} aria-hidden />
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold leading-tight">
              {view === 'INBOX'
                ? 'Pedidos por decidir'
                : view === 'ALL'
                  ? 'Todos os pedidos'
                  : 'Os meus pedidos de horas extra'}
            </h2>
            <p className="font-body text-xs text-white/80 sm:text-sm">
              Previstas (pedido prévio) ou detectadas no apuramento (ficam
              pendentes de aprovação).
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <button
              type="button"
              disabled={detect.isPending}
              className="inline-flex items-center gap-2 rounded-control border border-white/60 px-4 py-2 font-body text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-60"
              onClick={() => {
                const m = monthRange(todayYmd());
                detect.mutate(
                  { from: m.from, to: m.to },
                  {
                    onSuccess: (r) =>
                      notify({
                        title: `${r.created} pedidos detectados`,
                        intent: 'success',
                      }),
                  },
                );
              }}
            >
              <ScanSearch size={16} aria-hidden />
              Detectar do apuramento
            </button>
          )}
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-control bg-[#12946B] px-4 py-2 font-body text-sm font-semibold text-white shadow-sm transition hover:brightness-110"
            onClick={() => setCreating(true)}
          >
            <Plus size={16} aria-hidden /> Novo pedido
          </button>
        </div>
      </header>
      <div className="p-3 sm:p-4">
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar os pedidos"
        >
          {(l) =>
            l.data.length === 0 ? (
              <EmptyState variant="inline" title="Sem pedidos" />
            ) : (
              <>
                <ul className="space-y-2">
                  {l.data.map((r) => (
                    <li
                      key={r.id}
                      className="rounded-card border border-l-[3px] border-border border-l-[#2f63c7] bg-gradient-to-br from-white to-[#EEF3FC] p-3 font-body text-sm shadow-sm"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <strong className="font-display text-base text-[#0F1F3D]">
                          {r.userName}
                        </strong>
                        <span className="text-ink-muted">
                          {shortDate(r.date)}
                          {r.startTime && ` · ${r.startTime}–${r.endTime}`}
                        </span>
                        <strong className="tabular-nums text-[#0F1F3D]">
                          {fmtHours(r.minutes)}
                        </strong>
                        <span className={PILL_BLUE}>
                          <CalendarDays size={13} aria-hidden />
                          {DAY_TYPE_LABEL[r.dayType]}
                        </span>
                        <span className={PILL_BLUE}>
                          <CreditCard size={13} aria-hidden />
                          {TARGET_LABEL[r.target]}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold',
                            OVERTIME_STATUS_BADGE[r.status].cls,
                          )}
                        >
                          <Clock size={13} aria-hidden />
                          {OVERTIME_STATUS_BADGE[r.status].label}
                        </span>
                        {r.origin === 'DETECTED' && (
                          <Badge intent="warning" dot={false}>
                            Detectada
                          </Badge>
                        )}
                        {r.hrRequired && (
                          <Badge intent="danger" dot={false}>
                            Precisa do RH
                          </Badge>
                        )}
                      </div>
                      {r.departmentName && (
                        <p className="mt-0.5 text-xs font-medium uppercase text-ink-muted">
                          {r.departmentName}
                        </p>
                      )}
                      <p className="mt-1 text-ink-muted">
                        {r.reason}
                        {r.project ? ` · Projecto: ${r.project}` : ''}
                      </p>
                      {r.decisionNote && (
                        <p className="mt-1 text-xs italic text-ink-muted">
                          Decisão: {r.decisionNote}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap gap-2">
                        {['PENDING', 'PENDING_HR'].includes(r.status) &&
                          (view === 'INBOX' || view === 'ALL') && (
                            <button
                              type="button"
                              className="rounded-control bg-[#0a2260] px-4 py-1.5 font-body text-xs font-semibold text-white transition hover:bg-[#0e3180]"
                              onClick={() => setDeciding(r)}
                            >
                              Decidir
                            </button>
                          )}
                        {['PENDING', 'RETURNED'].includes(r.status) &&
                          view === 'MINE' && (
                            <>
                              <Button
                                size="xs"
                                intent="secondary"
                                onClick={() => setEditing(r)}
                              >
                                {r.status === 'RETURNED'
                                  ? 'Corrigir e reenviar'
                                  : 'Editar'}
                              </Button>
                              <Button
                                size="xs"
                                intent="ghost"
                                onClick={() => cancel.mutate(r.id)}
                              >
                                Cancelar
                              </Button>
                            </>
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
        {creating && <RequestModal onClose={() => setCreating(false)} />}
        {editing && (
          <RequestModal existing={editing} onClose={() => setEditing(null)} />
        )}
        {deciding && (
          <DecisionModal request={deciding} onClose={() => setDeciding(null)} />
        )}
      </div>
    </section>
  );
}

const PILL_BLUE =
  'inline-flex items-center gap-1 rounded-full bg-[#DCE8FA] px-2.5 py-1 text-xs font-semibold text-[#0F1F3D]';

function RequestModal({
  existing,
  onClose,
}: {
  existing?: OvertimeRequest;
  onClose: () => void;
}) {
  const notify = useToast();
  const isManager = useHasRole(TA_MANAGER_ROLES);
  const [userId, setUserId] = useState<number | undefined>();
  const [date, setDate] = useState(existing?.date ?? todayYmd());
  const [start, setStart] = useState(existing?.startTime ?? '17:00');
  const [end, setEnd] = useState(existing?.endTime ?? '19:00');
  const [reason, setReason] = useState(existing?.reason ?? '');
  const [project, setProject] = useState(existing?.project ?? '');
  const [target, setTarget] = useState<OvertimeTarget>(
    existing?.target ?? 'PAYMENT',
  );
  const create = useTaMutation<Record<string, unknown>, { warnings: string[] }>(
    'post',
    '/overtime',
  );
  const update = useTaMutation<
    { id: string; body: Record<string, unknown> },
    { warnings: string[] }
  >(
    'patch',
    (v) => `/overtime/${v.id}`,
    (v) => v.body,
  );
  const busy = create.isPending || update.isPending;
  const done = (r: { warnings: string[] }) => {
    notify({
      title: existing ? 'Pedido reenviado' : 'Pedido enviado',
      description: r.warnings.join(' ') || undefined,
      intent: r.warnings.length ? 'info' : 'success',
    });
    onClose();
  };
  return (
    <TaModal
      open
      onClose={onClose}
      title={existing ? 'Corrigir pedido de horas extra' : 'Pedir horas extra'}
      submitLabel={existing ? 'Reenviar' : 'Enviar pedido'}
      disabled={reason.trim().length < 3}
      loading={busy}
      onSubmit={() => {
        const body = {
          date,
          startTime: start,
          endTime: end,
          reason: reason.trim(),
          project: project.trim() || undefined,
          target,
        };
        if (existing)
          update.mutate({ id: existing.id, body }, { onSuccess: done });
        else create.mutate({ ...body, userId }, { onSuccess: done });
      }}
    >
      {!existing && isManager && (
        <FormField
          label="Em nome de (opcional)"
          htmlFor="ta-ot-user"
          hint="Deixe vazio para pedir para si."
        >
          <EmployeePicker id="ta-ot-user" value={userId} onChange={setUserId} />
        </FormField>
      )}
      <FormField label="Dia" htmlFor="ta-ot-date">
        <Input
          id="ta-ot-date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Início" htmlFor="ta-ot-start">
          <Input
            id="ta-ot-start"
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </FormField>
        <FormField label="Fim" htmlFor="ta-ot-end">
          <Input
            id="ta-ot-end"
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </FormField>
      </div>
      <FormField label="Motivo" htmlFor="ta-ot-reason">
        <Textarea
          id="ta-ot-reason"
          rows={2}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Projecto (opcional)" htmlFor="ta-ot-proj">
          <Input
            id="ta-ot-proj"
            value={project}
            onChange={(e) => setProject(e.target.value)}
          />
        </FormField>
        <FormField label="Compensação" htmlFor="ta-ot-target">
          <NativeSelect
            id="ta-ot-target"
            value={target}
            onChange={(e) => setTarget(e.target.value as OvertimeTarget)}
          >
            <option value="PAYMENT">Pagamento (folha)</option>
            <option value="TIME_BANK">Banco de horas</option>
          </NativeSelect>
        </FormField>
      </div>
    </TaModal>
  );
}

function DecisionModal({
  request,
  onClose,
}: {
  request: OvertimeRequest;
  onClose: () => void;
}) {
  const notify = useToast();
  const [comment, setComment] = useState('');
  const [target, setTarget] = useState<OvertimeTarget>(request.target);
  const decide = useTaMutation<{
    decision: 'APPROVE' | 'REJECT' | 'RETURN';
    comment?: string;
    target?: OvertimeTarget;
  }>('post', `/overtime/${request.id}/decision`);
  const send = (decision: 'APPROVE' | 'REJECT' | 'RETURN') =>
    decide.mutate(
      {
        decision,
        comment: comment.trim() || undefined,
        target: request.origin === 'DETECTED' ? target : undefined,
      },
      {
        onSuccess: () => {
          notify({ title: 'Decisão registada', intent: 'success' });
          onClose();
        },
      },
    );
  return (
    <TaModal
      open
      onClose={onClose}
      title={`Horas extra — ${request.userName}`}
      description={`${shortDate(request.date)} · ${fmtHours(request.minutes)} · ${DAY_TYPE_LABEL[request.dayType]}`}
    >
      <p className="font-body text-sm text-ink-muted">{request.reason}</p>
      {request.hrRequired && (
        <p className="rounded-control bg-warning-subtle px-3 py-2 font-body text-xs text-warning-ink">
          Este pedido excede o limite configurado e precisa também da aprovação
          do RH.
        </p>
      )}
      {request.origin === 'DETECTED' && (
        <FormField label="Destino da compensação" htmlFor="ta-dec-target">
          <NativeSelect
            id="ta-dec-target"
            value={target}
            onChange={(e) => setTarget(e.target.value as OvertimeTarget)}
          >
            <option value="PAYMENT">Pagamento (folha)</option>
            <option value="TIME_BANK">Banco de horas</option>
          </NativeSelect>
        </FormField>
      )}
      <FormField
        label="Comentário (obrigatório ao rejeitar ou devolver)"
        htmlFor="ta-dec-comment"
      >
        <Textarea
          id="ta-dec-comment"
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </FormField>
      {request.history && request.history.length > 0 && (
        <ul className="space-y-0.5 font-body text-xs text-ink-muted">
          {request.history.map((h, i) => (
            <li key={`${h.at}-${i}`}>
              {new Date(h.at).toLocaleString('pt-PT')} · {h.action}
              {h.comment ? ` — ${h.comment}` : ''}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button intent="secondary" onClick={onClose}>
          Fechar
        </Button>
        <Button
          intent="ghost"
          disabled={!comment.trim()}
          loading={decide.isPending}
          onClick={() => send('RETURN')}
        >
          Devolver
        </Button>
        <Button
          intent="danger"
          disabled={!comment.trim()}
          loading={decide.isPending}
          onClick={() => send('REJECT')}
        >
          Rejeitar
        </Button>
        <Button loading={decide.isPending} onClick={() => send('APPROVE')}>
          Aprovar
        </Button>
      </div>
    </TaModal>
  );
}

/** Relógio animado: halo a pulsar e ponteiros a rodar (parado se o utilizador reduz o movimento). */
function AnimatedClock({ still }: { still: boolean }) {
  const spin = (duration: number) =>
    still
      ? undefined
      : {
          rotate: 360,
          transition: { duration, repeat: Infinity, ease: 'linear' as const },
        };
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
        <svg
          viewBox="0 0 24 24"
          width="26"
          height="26"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden
        >
          <circle cx="12" cy="12" r="9" />
          <motion.line
            x1="12"
            y1="12"
            x2="12"
            y2="6.5"
            style={{ originX: '12px', originY: '12px' }}
            animate={spin(60)}
          />
          <motion.line
            x1="12"
            y1="12"
            x2="15.5"
            y2="12"
            style={{ originX: '12px', originY: '12px' }}
            animate={spin(8)}
          />
        </svg>
      </span>
    </span>
  );
}

function UsagePanel() {
  const usage = useTa<OvertimeUsage>('/overtime/usage');
  const still = !!useReducedMotion();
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
        <AnimatedClock still={still} />
        <span aria-hidden className="h-12 w-px shrink-0 bg-[#0a2260]/40" />
        <div className="min-w-0 sm:max-w-[70%]">
          <h2 className="font-display text-lg font-bold leading-tight text-[#0a2260]">
            Os meus limites de horas extra
          </h2>
          <p className="mt-0.5 font-body text-xs text-[#0a2260]/85 sm:text-sm">
            Alerta quando se aproxima do limite; ao excedê-lo, o pedido exige
            aprovação reforçada ou é bloqueado.
          </p>
        </div>
      </header>
      <div className="relative border-t border-brand-line/60 px-5 pb-4 pt-3 sm:px-6">
        <QueryBoundary
          query={usage}
          errorTitle="Não foi possível carregar os limites"
        >
          {(u) => (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0">
              {(
                Object.entries(u.limits) as Array<
                  [
                    keyof OvertimeUsage['limits'],
                    { used: number; limit: number },
                  ]
                >
              ).map(([k, v], idx) => {
                const label = {
                  daily: 'Diário',
                  weekly: 'Semanal',
                  monthly: 'Mensal',
                  annual: 'Anual',
                }[k];
                const pct =
                  v.limit > 0
                    ? Math.min(100, Math.round((v.used / v.limit) * 100))
                    : 0;
                return (
                  <li
                    key={k}
                    className={cn(
                      'font-body',
                      idx > 0 && 'lg:border-l lg:border-brand-line lg:pl-6',
                      idx < 3 && 'lg:pr-6',
                    )}
                  >
                    <p className="text-sm font-bold text-[#0a2260]">{label}</p>
                    <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums text-[#0a2260]">
                      {fmtHours(v.used)}{' '}
                      {v.limit > 0 ? `/ ${fmtHours(v.limit)}` : '(sem limite)'}
                    </p>
                    {v.limit > 0 && (
                      <div
                        role="progressbar"
                        aria-valuenow={pct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Limite ${label.toLowerCase()}`}
                        className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#E6EDF8]"
                      >
                        <motion.div
                          className={cn(
                            'h-full rounded-full',
                            v.used > v.limit
                              ? 'bg-danger'
                              : pct >= 80
                                ? 'bg-warning'
                                : 'bg-[#0a2260]',
                          )}
                          style={{ width: `${Math.max(pct, 2)}%` }}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </QueryBoundary>
      </div>
    </section>
  );
}
