// components/attendance/ta/ShiftsTab.tsx
// Aba 8.4 — Gestão de turnos: grelha por equipa (cores por turno), «Os meus turnos», trocas com
// aprovação, modelos de turno (incluindo turnos que atravessam a meia-noite) e rotações automáticas.

'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Info,
  Megaphone,
  Plus,
  Repeat,
  Wand2,
} from 'lucide-react';
import { useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { FormField } from '@/components/ui/FormField';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmptyState } from '@/components/ui/EmptyState';
import { EmployeePicker } from '@/components/recruitment/EmployeePicker';
import { DepartmentSelect, SimpleTable, TD, TaModal } from './shared';
import { TA_ADMIN_ROLES, TA_MANAGER_ROLES, TA_READ_ROLES } from './constants';
import {
  SHIFT_KIND_LABEL,
  SWAP_STATUS_BADGE,
  WEEKDAY_SHORT,
  addDaysYmd,
  mondayOf,
  shortDate,
  todayYmd,
  weekdayOfYmd,
} from './format';
import type {
  MyShift,
  Rotation,
  ShiftCell,
  ShiftGrid,
  ShiftKind,
  ShiftSwap,
  ShiftTemplate,
} from './types';

type View = 'GRID' | 'MINE' | 'SWAPS' | 'TEMPLATES' | 'ROTATIONS';

export function ShiftsTab() {
  const isReader = useHasRole(TA_READ_ROLES);
  const [view, setView] = useState<View>(isReader ? 'GRID' : 'MINE');
  const options = [
    ...(isReader ? [{ value: 'GRID' as View, label: 'Grelha da equipa' }] : []),
    { value: 'MINE' as View, label: 'Os meus turnos' },
    { value: 'SWAPS' as View, label: 'Trocas' },
    ...(isReader
      ? [
          { value: 'TEMPLATES' as View, label: 'Modelos de turno' },
          { value: 'ROTATIONS' as View, label: 'Rotações' },
        ]
      : []),
  ];
  return (
    <div className="space-y-4">
      <PeriodPills
        label="Vista"
        options={options}
        value={view}
        onChange={setView}
      />
      {view === 'GRID' && <GridView />}
      {view === 'MINE' && <MyShifts />}
      {view === 'SWAPS' && <Swaps />}
      {view === 'TEMPLATES' && <Templates />}
      {view === 'ROTATIONS' && <Rotations />}
    </div>
  );
}

// ─── Cartão de vidro (desenho escala.jpeg) ───────────────────────────────────

/** Fundo: fotografia de escritório desfocada + painel de vidro por cima. */
function GlassShell({ children }: { children: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] border border-white/60 bg-gradient-to-br from-[#8FA9CF] via-[#C3D3EA] to-[#7F9CC8] p-3 shadow-[0_12px_32px_rgba(15,31,61,0.25)] sm:p-5">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <Image
          src="/images/login-bg.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 900px, 100vw"
          className="scale-110 object-cover blur-[14px]"
        />
        <span className="absolute inset-0 bg-gradient-to-br from-[#5F82B8]/55 via-[#9DB5DA]/45 to-[#4F74AE]/55" />
      </div>
      <div className="space-y-4 rounded-[24px] border border-white/60 bg-white/25 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),inset_0_0_30px_rgba(255,255,255,0.25),0_8px_30px_rgba(15,31,61,0.18)] backdrop-blur-xl backdrop-saturate-150 sm:p-5">
        {children}
      </div>
    </section>
  );
}

/** Secção com o mesmo cabeçalho do cartão da grelha; o conteúdo fica num painel claro legível. */
function GlassSection({
  title,
  hint,
  actions,
  children,
}: {
  title: string;
  hint?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <GlassShell>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-extrabold leading-tight text-[#0F1F3D] sm:text-3xl">
            {title}
          </h2>
          {hint && <p className="font-body text-sm text-white">{hint}</p>}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </header>
      <div className="rounded-[20px] border border-white/60 bg-white/70 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] sm:p-4">
        {children}
      </div>
    </GlassShell>
  );
}

// ─── Grelha ───────────────────────────────────────────────────────────────────

function GridView() {
  const notify = useToast();
  const canWrite = useHasRole(TA_MANAGER_ROLES);
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const [from, setFrom] = useState(mondayOf(todayYmd()));
  const [span, setSpan] = useState<7 | 28>(7);
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const to = addDaysYmd(from, span - 1);
  // Só carrega (e mostra nomes) depois de escolher um departamento.
  const grid = useTa<ShiftGrid>(
    '/shifts/grid',
    { from, to, departmentId },
    { enabled: departmentId !== undefined },
  );
  const [cell, setCell] = useState<{
    userId: number;
    name: string;
    date: string;
    current?: ShiftCell;
  } | null>(null);
  const publish = useTaMutation<{
    from: string;
    to: string;
    departmentId?: number;
    force?: boolean;
  }>('post', '/shifts/publish');
  const [force, setForce] = useState(false);

  return (
    <GlassShell>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-extrabold leading-tight text-[#0F1F3D] sm:text-3xl">
              Escala da Equipa
            </h2>
            <p className="font-body text-sm text-white">
              Linhas = colaboradores, colunas = dias, cores por turno. As
              violações das regras de descanso aparecem a vermelho.
            </p>
          </div>
        </div>
        {canWrite && (
          <Button
            intent="secondary"
            className="rounded-pill border border-white/80 bg-white/85 font-bold text-[#0F3A85] shadow-[0_4px_14px_rgba(15,31,61,0.2)] backdrop-blur-md"
            loading={publish.isPending}
            onClick={() =>
              publish.mutate(
                { from, to, departmentId, force: force || undefined },
                {
                  onSuccess: (r) => {
                    const res = r as { published: number };
                    notify({
                      title: `${res.published} turnos publicados`,
                      description: 'Os colaboradores foram notificados.',
                      intent: 'success',
                    });
                  },
                },
              )
            }
          >
            <Megaphone size={16} aria-hidden /> Publicar escala
          </Button>
        )}
      </header>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <div className="flex items-center gap-1">
          <Button
            size="compact"
            intent="secondary"
            aria-label="Período anterior"
            onClick={() => setFrom(addDaysYmd(from, -span))}
          >
            <ArrowLeft size={14} aria-hidden />
          </Button>
          <span className="min-w-[150px] text-center font-body text-sm font-semibold text-ink">
            {shortDate(from)} → {shortDate(to)}
          </span>
          <Button
            size="compact"
            intent="secondary"
            aria-label="Período seguinte"
            onClick={() => setFrom(addDaysYmd(from, span))}
          >
            <ArrowRight size={14} aria-hidden />
          </Button>
        </div>
        <PeriodPills
          label="Intervalo"
          options={[
            { value: 7 as const, label: 'Semana' },
            { value: 28 as const, label: '4 semanas' },
          ]}
          value={span}
          onChange={setSpan}
        />
        <DepartmentSelect
          variant="dark"
          className="rounded-pill border-[1.5px] border-brand bg-brand font-semibold hover:bg-brand focus-visible:bg-brand"
          value={departmentId}
          onChange={setDepartmentId}
        />
        {isAdmin && (
          <label className="flex items-center gap-1.5 font-body text-xs text-[#0F1F3D]">
            <Checkbox
              checked={force}
              onChange={(e) => setForce(e.target.checked)}
            />{' '}
            Publicar mesmo com violações (RH)
          </label>
        )}
      </div>
      {departmentId === undefined ? (
        <EmptyState
          variant="inline"
          title="Escolha um departamento"
          description="Seleccione um departamento no filtro acima para ver a escala da equipa."
        />
      ) : (
        <QueryBoundary
          query={grid}
          errorTitle="Não foi possível carregar a escala"
        >
          {(g) => (
            <>
              {g.violationCount > 0 && (
                <p className="mb-3 flex items-center gap-2 rounded-control bg-danger-subtle px-3 py-2 font-body text-sm text-danger-ink">
                  <AlertTriangle size={16} aria-hidden /> {g.violationCount}{' '}
                  violação(ões) das regras de descanso/horas neste intervalo.
                </p>
              )}
              {g.rows.length === 0 ? (
                <EmptyState title="Sem colaboradores neste âmbito" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-separate border-spacing-1.5 font-body text-xs">
                    <thead>
                      <tr>
                        <th
                          scope="col"
                          className="sticky left-0 z-10 min-w-[170px] rounded-xl border border-white/20 bg-gradient-to-b from-[#1A3F85]/90 to-[#0A1F4D]/90 px-4 py-3 text-left text-base font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_10px_rgba(10,31,77,0.35)]"
                        >
                          Colaborador
                        </th>
                        {g.days.map((d) => (
                          <th
                            key={d.date}
                            scope="col"
                            className="min-w-[78px] rounded-xl border border-white/20 bg-gradient-to-b from-[#1A3F85]/90 to-[#0A1F4D]/90 px-1 py-2 text-center font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_10px_rgba(10,31,77,0.35)]"
                            title={d.holiday ?? undefined}
                          >
                            <div className="text-base">
                              {WEEKDAY_SHORT[weekdayOfYmd(d.date)]}
                            </div>
                            <div className="text-sm font-semibold">
                              {shortDate(d.date)}
                            </div>
                            {d.holiday && (
                              <div className="text-[10px] text-amber-200">
                                Feriado
                              </div>
                            )}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {g.rows.map((r) => {
                        const bad = new Set(r.violations.map((v) => v.date));
                        return (
                          <tr key={r.userId}>
                            <th
                              scope="row"
                              className="sticky left-0 z-10 border-b border-white/50 bg-[#E6EDF8]/70 px-4 py-2 text-left text-sm font-bold text-[#0F1F3D]"
                            >
                              {r.fullName}
                              {r.violations.length > 0 && (
                                <span
                                  title={r.violations
                                    .map((v) => v.message)
                                    .join('\n')}
                                  className="ml-1 text-danger-ink"
                                >
                                  <AlertTriangle
                                    size={12}
                                    className="inline"
                                    aria-label="Violações"
                                  />
                                </span>
                              )}
                            </th>
                            {g.days.map((d) => {
                              const c = r.cells[d.date];
                              const abs = r.absences[d.date];
                              const glass = abs || !c;
                              return (
                                <td key={d.date} className="p-0 text-center">
                                  <button
                                    type="button"
                                    disabled={!canWrite}
                                    onClick={() =>
                                      setCell({
                                        userId: r.userId,
                                        name: r.fullName,
                                        date: d.date,
                                        current: c,
                                      })
                                    }
                                    className={`h-10 w-full rounded-xl px-1 text-xs font-semibold transition-opacity disabled:cursor-default ${glass ? 'border border-white/80 bg-gradient-to-b from-white/75 to-[#C9DAF4]/60 text-[#0F3A85] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_3px_8px_rgba(15,31,61,0.12)]' : 'text-white'} ${bad.has(d.date) ? 'ring-2 ring-danger' : ''} ${c?.status === 'DRAFT' ? 'opacity-70' : ''}`}
                                    style={
                                      glass
                                        ? undefined
                                        : { background: c?.color }
                                    }
                                    aria-label={`${r.fullName}, ${shortDate(d.date)}: ${abs ? `ausente (${abs})` : (c?.name ?? 'sem turno')}`}
                                  >
                                    {abs ? (
                                      'Ausente'
                                    ) : c ? (
                                      c.name
                                    ) : (
                                      <span className="text-[#0F3A85]/50">
                                        ·
                                      </span>
                                    )}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <ul className="mt-3 flex flex-wrap items-center gap-3 font-body text-sm font-medium text-[#1E3A6B]">
                {g.templates.map((t) => (
                  <li key={t.id} className="flex items-center gap-1.5">
                    <span
                      className="inline-block h-3 w-3 rounded"
                      style={{ background: t.color }}
                      aria-hidden
                    />
                    {t.name} ({t.startTime}–{t.endTime})
                  </li>
                ))}
                <li className="flex items-center gap-2 text-white">
                  <Info
                    size={22}
                    className="fill-[#0F3A85] text-white"
                    aria-hidden
                  />
                  Turnos em rascunho aparecem mais claros: {g.draftCount}
                </li>
              </ul>
            </>
          )}
        </QueryBoundary>
      )}
      {cell && (
        <AssignCellModal
          cell={cell}
          templates={grid.data?.templates ?? []}
          onClose={() => setCell(null)}
        />
      )}
    </GlassShell>
  );
}

function AssignCellModal({
  cell,
  templates,
  onClose,
}: {
  cell: { userId: number; name: string; date: string; current?: ShiftCell };
  templates: ShiftTemplate[];
  onClose: () => void;
}) {
  const notify = useToast();
  const [templateId, setTemplateId] = useState(cell.current?.templateId ?? '');
  const assign = useTaMutation<
    { userId: number; date: string; templateId: string | null },
    { warnings: Array<{ message: string }> }
  >('post', '/shifts/assignments');
  const cancel = useTaMutation<string>(
    'delete',
    (id) => `/shifts/assignments/${id}`,
  );
  return (
    <TaModal
      open
      onClose={onClose}
      title={`${cell.name} · ${shortDate(cell.date)}`}
      description="O turno fica em rascunho até a escala ser publicada."
      submitLabel="Atribuir"
      loading={assign.isPending}
      onSubmit={() =>
        assign.mutate(
          {
            userId: cell.userId,
            date: cell.date,
            templateId: templateId || null,
          },
          {
            onSuccess: (r) => {
              notify({
                title: 'Turno atribuído',
                description: r.warnings.length
                  ? r.warnings.map((w) => w.message).join(' ')
                  : undefined,
                intent: r.warnings.length ? 'info' : 'success',
              });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Turno" htmlFor="ta-cell-tpl">
        <NativeSelect
          id="ta-cell-tpl"
          value={templateId}
          onChange={(e) => setTemplateId(e.target.value)}
        >
          <option value="">Folga</option>
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.startTime}–{t.endTime})
            </option>
          ))}
        </NativeSelect>
      </FormField>
      {cell.current && (
        <Button
          size="sm"
          intent="ghostDanger"
          onClick={() =>
            cancel.mutate(cell.current?.id ?? '', {
              onSuccess: () => {
                notify({ title: 'Turno cancelado', intent: 'success' });
                onClose();
              },
            })
          }
        >
          Cancelar este turno
        </Button>
      )}
    </TaModal>
  );
}

// ─── Os meus turnos ───────────────────────────────────────────────────────────

function MyShifts() {
  const from = todayYmd();
  const shifts = useTa<MyShift[]>('/shifts/my', {
    from,
    to: addDaysYmd(from, 30),
  });
  return (
    <GlassSection
      title="Os meus turnos"
      hint="Próximos 30 dias (só turnos publicados)."
    >
      <QueryBoundary
        query={shifts}
        errorTitle="Não foi possível carregar os seus turnos"
      >
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState variant="inline" title="Sem turnos publicados" />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center gap-3 rounded-card border border-border p-3 font-body text-sm"
                >
                  <span
                    className="h-10 w-1.5 rounded"
                    style={{ background: s.color }}
                    aria-hidden
                  />
                  <div>
                    <div className="font-semibold text-ink">
                      {WEEKDAY_SHORT[weekdayOfYmd(s.date)]} {shortDate(s.date)}{' '}
                      · {s.name}
                    </div>
                    <div className="text-xs text-ink-muted">
                      {s.start
                        ? `${s.start}–${s.end}${s.crossesMidnight ? ' (+1 dia)' : ''}`
                        : 'Dia de folga'}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
    </GlassSection>
  );
}

// ─── Trocas ───────────────────────────────────────────────────────────────────

function Swaps() {
  const notify = useToast();
  const me = useCurrentUser();
  const canDecide = useHasRole(TA_MANAGER_ROLES);
  const swaps = useTa<ShiftSwap[]>('/shifts/swaps');
  const [proposing, setProposing] = useState(false);
  const peer = useTaMutation<{ id: string; accept: boolean }>(
    'post',
    (v) => `/shifts/swaps/${v.id}/peer`,
    ({ accept }) => ({ accept }),
  );
  const decide = useTaMutation<{ id: string; approve: boolean }>(
    'post',
    (v) => `/shifts/swaps/${v.id}/decide`,
    ({ approve }) => ({ approve }),
  );
  const cancel = useTaMutation<string>(
    'post',
    (id) => `/shifts/swaps/${id}/cancel`,
  );
  return (
    <GlassSection
      title="Trocas de turno"
      hint="O colega aceita, o gestor aprova; o descanso mínimo é validado automaticamente."
      actions={
        <Button size="sm" onClick={() => setProposing(true)}>
          <Repeat size={14} aria-hidden /> Propor troca
        </Button>
      }
    >
      <QueryBoundary
        query={swaps}
        errorTitle="Não foi possível carregar as trocas"
      >
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState variant="inline" title="Sem pedidos de troca" />
          ) : (
            <ul className="space-y-2">
              {rows.map((s) => (
                <li
                  key={s.id}
                  className="flex flex-wrap items-center gap-2 rounded-card border border-border p-3 font-body text-sm"
                >
                  <span className="text-ink">
                    <strong>{s.requesterName}</strong> (
                    {shortDate(s.requesterDate)}) ⇄{' '}
                    <strong>{s.peerName}</strong> ({shortDate(s.peerDate)})
                  </span>
                  <StatusBadge
                    value={s.status}
                    map={SWAP_STATUS_BADGE}
                    variant="pill"
                  />
                  {s.note && (
                    <span className="text-xs text-ink-muted">«{s.note}»</span>
                  )}
                  <div className="ml-auto flex gap-2">
                    {s.status === 'PENDING_PEER' &&
                      s.peerId === me.data?.id && (
                        <>
                          <Button
                            size="xs"
                            onClick={() =>
                              peer.mutate(
                                { id: s.id, accept: true },
                                {
                                  onSuccess: () =>
                                    notify({
                                      title: 'Troca aceite',
                                      intent: 'success',
                                    }),
                                },
                              )
                            }
                          >
                            Aceitar
                          </Button>
                          <Button
                            size="xs"
                            intent="danger"
                            onClick={() =>
                              peer.mutate({ id: s.id, accept: false })
                            }
                          >
                            Recusar
                          </Button>
                        </>
                      )}
                    {s.status === 'PENDING_MANAGER' &&
                      canDecide &&
                      s.requesterId !== me.data?.id &&
                      s.peerId !== me.data?.id && (
                        <>
                          <Button
                            size="xs"
                            onClick={() =>
                              decide.mutate(
                                { id: s.id, approve: true },
                                {
                                  onSuccess: () =>
                                    notify({
                                      title: 'Troca aprovada',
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
                              decide.mutate({ id: s.id, approve: false })
                            }
                          >
                            Rejeitar
                          </Button>
                        </>
                      )}
                    {['PENDING_PEER', 'PENDING_MANAGER'].includes(s.status) &&
                      s.requesterId === me.data?.id && (
                        <Button
                          size="xs"
                          intent="ghost"
                          onClick={() => cancel.mutate(s.id)}
                        >
                          Cancelar
                        </Button>
                      )}
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
      {proposing && <ProposeSwapModal onClose={() => setProposing(false)} />}
    </GlassSection>
  );
}

function ProposeSwapModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const mine = useTa<MyShift[]>('/shifts/my', {
    from: todayYmd(),
    to: addDaysYmd(todayYmd(), 60),
  });
  const [requesterDate, setRequesterDate] = useState('');
  const [peerId, setPeerId] = useState<number | undefined>();
  const [peerDate, setPeerDate] = useState('');
  const [note, setNote] = useState('');
  const send = useTaMutation<Record<string, unknown>>('post', '/shifts/swaps');
  return (
    <TaModal
      open
      onClose={onClose}
      title="Propor troca de turno"
      submitLabel="Enviar proposta"
      disabled={!requesterDate || !peerId || !peerDate}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          { peerId, requesterDate, peerDate, note: note.trim() || undefined },
          {
            onSuccess: () => {
              notify({
                title: 'Proposta enviada',
                description: 'O colega foi notificado.',
                intent: 'success',
              });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="O meu turno a ceder" htmlFor="ta-sw-mine">
        <NativeSelect
          id="ta-sw-mine"
          value={requesterDate}
          onChange={(e) => setRequesterDate(e.target.value)}
        >
          <option value="">Escolher…</option>
          {(mine.data ?? [])
            .filter((s) => s.start)
            .map((s) => (
              <option key={s.id} value={s.date}>
                {shortDate(s.date)} · {s.name} ({s.start}–{s.end})
              </option>
            ))}
        </NativeSelect>
      </FormField>
      <FormField label="Colega" htmlFor="ta-sw-peer">
        <EmployeePicker id="ta-sw-peer" value={peerId} onChange={setPeerId} />
      </FormField>
      <FormField label="Dia do colega a receber" htmlFor="ta-sw-pdate">
        <Input
          id="ta-sw-pdate"
          type="date"
          value={peerDate}
          min={todayYmd()}
          onChange={(e) => setPeerDate(e.target.value)}
        />
      </FormField>
      <FormField label="Nota (opcional)" htmlFor="ta-sw-note">
        <Input
          id="ta-sw-note"
          value={note}
          maxLength={300}
          onChange={(e) => setNote(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}

// ─── Modelos de turno ─────────────────────────────────────────────────────────

function Templates() {
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const list = useTa<ShiftTemplate[]>('/shifts/templates');
  const [creating, setCreating] = useState(false);
  const toggle = useTaMutation<{ id: string; active: boolean }>(
    'patch',
    (v) => `/shifts/templates/${v.id}`,
    ({ active }) => ({ active }),
  );
  return (
    <GlassSection
      title="Modelos de turno"
      hint="Nome, cor, horário (aceita fim antes do início: atravessa a meia-noite) e intervalo."
      actions={
        isAdmin && (
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} aria-hidden /> Novo modelo
          </Button>
        )
      }
    >
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os modelos"
      >
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState variant="inline" title="Ainda sem modelos de turno" />
          ) : (
            <SimpleTable
              caption="Modelos de turno"
              columns={['Turno', 'Tipo', 'Horário', 'Intervalo', '']}
            >
              {rows.map((t) => (
                <tr key={t.id}>
                  <td className={TD}>
                    <span
                      className="mr-2 inline-block h-3 w-3 rounded align-middle"
                      style={{ background: t.color }}
                      aria-hidden
                    />
                    <strong>{t.name}</strong>
                  </td>
                  <td className={TD}>{SHIFT_KIND_LABEL[t.kind]}</td>
                  <td className={TD}>
                    {t.startTime}–{t.endTime}
                    {t.crossesMidnight && (
                      <Badge intent="info" dot={false} className="ml-2">
                        +1 dia
                      </Badge>
                    )}
                  </td>
                  <td className={TD}>{t.breakMinutes} min</td>
                  <td className={TD}>
                    {isAdmin && (
                      <Button
                        size="xs"
                        intent="ghost"
                        onClick={() =>
                          toggle.mutate({ id: t.id, active: false })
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
      {creating && <TemplateModal onClose={() => setCreating(false)} />}
    </GlassSection>
  );
}

function TemplateModal({ onClose }: { onClose: () => void }) {
  const notify = useToast();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<ShiftKind>('MORNING');
  const [color, setColor] = useState('#0F1F3D');
  const [start, setStart] = useState('06:00');
  const [end, setEnd] = useState('14:00');
  const [brk, setBrk] = useState(30);
  const send = useTaMutation<Record<string, unknown>>(
    'post',
    '/shifts/templates',
  );
  return (
    <TaModal
      open
      onClose={onClose}
      title="Novo modelo de turno"
      submitLabel="Criar"
      disabled={name.trim().length < 2}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          {
            name: name.trim(),
            kind,
            color,
            startTime: start,
            endTime: end,
            breakMinutes: brk,
          },
          {
            onSuccess: () => {
              notify({ title: 'Modelo criado', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Nome" htmlFor="ta-tpl-name">
        <Input
          id="ta-tpl-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Tipo" htmlFor="ta-tpl-kind">
          <NativeSelect
            id="ta-tpl-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value as ShiftKind)}
          >
            {(Object.keys(SHIFT_KIND_LABEL) as ShiftKind[]).map((k) => (
              <option key={k} value={k}>
                {SHIFT_KIND_LABEL[k]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Cor" htmlFor="ta-tpl-color">
          <Input
            id="ta-tpl-color"
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
        </FormField>
        <FormField label="Início" htmlFor="ta-tpl-start">
          <Input
            id="ta-tpl-start"
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </FormField>
        <FormField label="Fim" htmlFor="ta-tpl-end">
          <Input
            id="ta-tpl-end"
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </FormField>
        <FormField label="Intervalo (min)" htmlFor="ta-tpl-brk">
          <Input
            id="ta-tpl-brk"
            type="number"
            min={0}
            value={brk}
            onChange={(e) => setBrk(Number(e.target.value))}
          />
        </FormField>
      </div>
    </TaModal>
  );
}

// ─── Rotações ─────────────────────────────────────────────────────────────────

function Rotations() {
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const canWrite = useHasRole(TA_MANAGER_ROLES);
  const rotations = useTa<Rotation[]>('/shifts/rotations');
  const templates = useTa<ShiftTemplate[]>('/shifts/templates');
  const [creating, setCreating] = useState(false);
  const [generating, setGenerating] = useState<Rotation | null>(null);
  const [adding, setAdding] = useState<Rotation | null>(null);
  const tplName = (id: string | null) =>
    id
      ? ((templates.data ?? []).find((t) => t.id === id)?.name ?? '?')
      : 'Folga';
  const removeMember = useTaMutation<string>(
    'delete',
    (id) => `/shifts/rotations/members/${id}`,
  );
  return (
    <GlassSection
      title="Rotações de turnos"
      hint="Ciclos de N dias com turnos e folgas, aplicados a cada colaborador a partir da sua data de início."
      actions={
        isAdmin && (
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus size={14} aria-hidden /> Nova rotação
          </Button>
        )
      }
    >
      <QueryBoundary
        query={rotations}
        errorTitle="Não foi possível carregar as rotações"
      >
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState variant="inline" title="Sem rotações" />
          ) : (
            <ul className="space-y-3">
              {rows.map((r) => (
                <li
                  key={r.id}
                  className="rounded-card border border-border p-3 font-body text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <strong className="font-display text-base text-[#0F1F3D]">
                      {r.name}
                    </strong>
                    {canWrite && (
                      <div className="ml-auto flex gap-2">
                        <Button
                          size="xs"
                          intent="secondary"
                          className="rounded-pill border-[1.5px] border-brand px-3.5 font-semibold text-brand"
                          onClick={() => setAdding(r)}
                        >
                          Adicionar colaborador
                        </Button>
                        <Button
                          size="xs"
                          className="rounded-pill border-[1.5px] border-brand bg-brand px-3.5 font-semibold text-white"
                          onClick={() => setGenerating(r)}
                        >
                          <Wand2 size={12} aria-hidden /> Gerar turnos
                        </Button>
                      </div>
                    )}
                  </div>
                  <dl className="mt-2">
                    {[
                      {
                        label: 'Duração do ciclo',
                        value: `${r.cycleLength} dias`,
                      },
                      {
                        label: 'Colaboradores',
                        value: String(r.members.length),
                      },
                    ].map((k) => (
                      <div
                        key={k.label}
                        className="flex items-baseline justify-between border-b border-[#0F1F3D]/15 py-2"
                      >
                        <dt className="text-ink-muted">{k.label}</dt>
                        <dd className="text-base font-semibold tabular-nums text-[#0F1F3D]">
                          {k.value}
                        </dd>
                      </div>
                    ))}
                    <div className="flex items-baseline justify-between gap-4 border-b border-[#0F1F3D]/15 py-2">
                      <dt className="shrink-0 text-ink-muted">Sequência</dt>
                      <dd className="text-right font-semibold text-[#0F1F3D]">
                        {r.pattern.map((p) => tplName(p)).join(' → ')}
                      </dd>
                    </div>
                  </dl>
                  {r.members.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {r.members.map((m) => (
                        <li
                          key={m.id}
                          className="flex items-center gap-1 py-1 text-xs font-semibold text-[#0F1F3D]"
                        >
                          {m.fullName} · desde{' '}
                          {shortDate(m.startDate.slice(0, 10))}
                          {canWrite && (
                            <button
                              type="button"
                              aria-label={`Retirar ${m.fullName}`}
                              className="text-[#0F1F3D]/60 hover:text-danger-ink"
                              onClick={() => removeMember.mutate(m.id)}
                            >
                              ×
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )
        }
      </QueryBoundary>
      {creating && (
        <RotationModal
          templates={templates.data ?? []}
          onClose={() => setCreating(false)}
        />
      )}
      {generating && (
        <GenerateModal
          rotation={generating}
          onClose={() => setGenerating(null)}
        />
      )}
      {adding && (
        <AddMemberModal rotation={adding} onClose={() => setAdding(null)} />
      )}
    </GlassSection>
  );
}

function RotationModal({
  templates,
  onClose,
}: {
  templates: ShiftTemplate[];
  onClose: () => void;
}) {
  const notify = useToast();
  const [name, setName] = useState('');
  const [pattern, setPattern] = useState<Array<string | null>>([
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const send = useTaMutation<Record<string, unknown>>(
    'post',
    '/shifts/rotations',
  );
  return (
    <TaModal
      open
      wide
      onClose={onClose}
      title="Nova rotação"
      description="Escolha o turno de cada dia do ciclo (ou Folga). O ciclo repete-se."
      submitLabel="Criar"
      disabled={name.trim().length < 2 || pattern.every((p) => p === null)}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          { name: name.trim(), pattern },
          {
            onSuccess: () => {
              notify({ title: 'Rotação criada', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Nome" htmlFor="ta-rot-name">
        <Input
          id="ta-rot-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </FormField>
      <div className="flex items-center gap-2">
        <Button
          size="xs"
          intent="secondary"
          onClick={() => setPattern((p) => [...p, null])}
        >
          + dia
        </Button>
        <Button
          size="xs"
          intent="ghost"
          disabled={pattern.length <= 1}
          onClick={() => setPattern((p) => p.slice(0, -1))}
        >
          − dia
        </Button>
        <span className="font-body text-xs text-ink-muted">
          {pattern.length} dias no ciclo
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-4">
        {pattern.map((p, i) => (
          <NativeSelect
            key={i}
            aria-label={`Dia ${i + 1} do ciclo`}
            value={p ?? ''}
            onChange={(e) =>
              setPattern((cur) =>
                cur.map((x, j) => (j === i ? e.target.value || null : x)),
              )
            }
          >
            <option value="">Dia {i + 1}: Folga</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                Dia {i + 1}: {t.name}
              </option>
            ))}
          </NativeSelect>
        ))}
      </div>
    </TaModal>
  );
}

function GenerateModal({
  rotation,
  onClose,
}: {
  rotation: Rotation;
  onClose: () => void;
}) {
  const notify = useToast();
  const [from, setFrom] = useState(addDaysYmd(todayYmd(), 1));
  const [to, setTo] = useState(addDaysYmd(todayYmd(), 28));
  const [overwrite, setOverwrite] = useState(false);
  const send = useTaMutation<
    { from: string; to: string; overwriteDrafts: boolean },
    { created: number; skipped: number }
  >('post', `/shifts/rotations/${rotation.id}/generate`);
  return (
    <TaModal
      open
      onClose={onClose}
      title={`Gerar turnos — ${rotation.name}`}
      description="Cria turnos em rascunho para todos os colaboradores da rotação; publique-os na grelha."
      submitLabel="Gerar"
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          { from, to, overwriteDrafts: overwrite },
          {
            onSuccess: (r) => {
              notify({
                title: `${r.created} turnos gerados`,
                description: r.skipped
                  ? `${r.skipped} dias já tinham turno.`
                  : undefined,
                intent: 'success',
              });
              onClose();
            },
          },
        )
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="De" htmlFor="ta-gen-from">
          <Input
            id="ta-gen-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </FormField>
        <FormField label="Até" htmlFor="ta-gen-to">
          <Input
            id="ta-gen-to"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </FormField>
      </div>
      <label className="flex items-center gap-2 font-body text-sm text-ink-muted">
        <Checkbox
          checked={overwrite}
          onChange={(e) => setOverwrite(e.target.checked)}
        />{' '}
        Substituir rascunhos já existentes
      </label>
    </TaModal>
  );
}

function AddMemberModal({
  rotation,
  onClose,
}: {
  rotation: Rotation;
  onClose: () => void;
}) {
  const notify = useToast();
  const [userId, setUserId] = useState<number | undefined>();
  const [start, setStart] = useState(addDaysYmd(todayYmd(), 1));
  const [offset, setOffset] = useState(0);
  const send = useTaMutation<{
    userId: number;
    startDate: string;
    offset: number;
  }>('post', `/shifts/rotations/${rotation.id}/members`);
  return (
    <TaModal
      open
      onClose={onClose}
      title={`Adicionar à rotação — ${rotation.name}`}
      submitLabel="Adicionar"
      disabled={!userId}
      loading={send.isPending}
      onSubmit={() =>
        userId &&
        send.mutate(
          { userId, startDate: start, offset },
          {
            onSuccess: () => {
              notify({ title: 'Colaborador adicionado', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <FormField label="Colaborador" htmlFor="ta-mem-user">
        <EmployeePicker id="ta-mem-user" value={userId} onChange={setUserId} />
      </FormField>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Início" htmlFor="ta-mem-start">
          <Input
            id="ta-mem-start"
            type="date"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </FormField>
        <FormField
          label="Posição inicial no ciclo"
          htmlFor="ta-mem-off"
          hint={`0 a ${rotation.cycleLength - 1}`}
        >
          <Input
            id="ta-mem-off"
            type="number"
            min={0}
            max={rotation.cycleLength - 1}
            value={offset}
            onChange={(e) => setOffset(Number(e.target.value))}
          />
        </FormField>
      </div>
    </TaModal>
  );
}
