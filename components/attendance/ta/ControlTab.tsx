// components/attendance/ta/ControlTab.tsx
// Aba 8.12 — Controlo de assiduidade: alertas de irregularidades e relatórios com gráficos.
// REGRA: os alertas SINALIZAM, NÃO SANCIONAM — nenhuma acção disciplinar ou desconto é aplicada
// automaticamente; exige decisão humana e fica registada.

'use client';

import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { Bell, Filter, Printer, RefreshCw } from 'lucide-react';
import { useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { exportTable } from '@/lib/tableExport';
import { useHasRole } from '@/hooks/useCurrentRole';
import { cn } from '@/lib/cn';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormField } from '@/components/ui/FormField';
import { PeriodPills } from '@/components/ui/Pills';
import { CountUp } from '@/components/ui/CountUp';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { EmptyState } from '@/components/ui/EmptyState';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import { AreaLineChart } from '@/components/ui/charts/AreaLineChart';
import { BarChart } from '@/components/ui/charts/BarChart';
import {
  ChartPanel,
  DepartmentSelect,
  HeroSection,
  KpiGrid,
  Section,
  SimpleTable,
  TD,
  TaModal,
} from './shared';
import { TA_ADMIN_ROLES, TA_MANAGER_ROLES } from './constants';
import { ALERT_KIND_LABEL, monthRange, shortDate, todayYmd } from './format';
import type {
  AlertKind,
  AlertsResponse,
  AlertStatus,
  AttAlert,
  ReportsOverview,
  ReportTable,
  ReportType,
} from './types';

type View = 'ALERTS' | 'REPORTS' | 'TABLES';

const SEVERITY: Record<
  AttAlert['severity'],
  { label: string; intent: 'info' | 'warning' | 'danger' }
> = {
  INFO: { label: 'Informação', intent: 'info' },
  WARNING: { label: 'Atenção', intent: 'warning' },
  CRITICAL: { label: 'Crítico', intent: 'danger' },
};

const STATUS_LABEL: Record<AlertStatus, string> = {
  NEW: 'Novos',
  IN_REVIEW: 'Em análise',
  RESOLVED: 'Resolvidos',
  IGNORED: 'Ignorados',
};

export function ControlTab() {
  const [view, setView] = useState<View>('ALERTS');
  return (
    <div className="space-y-4">
      <AlertCard
        variant="info"
        compact
        title="Alertas para análise"
        message="Os alertas sinalizam situações para análise — nenhuma sanção ou desconto é aplicada automaticamente."
      />
      <PeriodPills
        label="Vista"
        options={[
          { value: 'ALERTS' as View, label: 'Alertas' },
          { value: 'REPORTS' as View, label: 'Gráficos' },
          { value: 'TABLES' as View, label: 'Relatórios' },
        ]}
        value={view}
        onChange={setView}
      />
      {view === 'ALERTS' && <Alerts />}
      {view === 'REPORTS' && <Reports />}
      {view === 'TABLES' && <Tables />}
    </div>
  );
}

/** Banner azul-marinho do Controlo (desenho de alertas.jpeg): imagem à esquerda, título, controlos e acções à direita. */
function ControlBanner({
  image,
  title,
  description,
  aside,
  children,
}: {
  /** Ilustração à esquerda; sem ela o texto ocupa toda a largura. */
  image?: string;
  title: string;
  description: string;
  /** Acções no canto superior direito (botões brancos). */
  aside?: ReactNode;
  /** Controlos por baixo da descrição. */
  children?: ReactNode;
}) {
  return (
    <div className="relative flex flex-wrap items-stretch gap-x-6 gap-y-4 overflow-hidden bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] p-4 text-white sm:pr-6">
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-96 rounded-full bg-blue-500/30 blur-2xl"
      />
      {image && (
        <div
          aria-hidden
          className="relative hidden w-52 shrink-0 self-stretch bg-cover bg-center sm:block"
          style={{
            backgroundImage: `url('${image}')`,
            maskImage: 'linear-gradient(to right, #000 70%, transparent)',
            WebkitMaskImage: 'linear-gradient(to right, #000 70%, transparent)',
          }}
        />
      )}
      <div
        className={cn(
          'relative min-w-0 flex-1',
          image && 'border-white/30 sm:border-l sm:pl-6',
        )}
      >
        <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
          {title}
        </h2>
        <p className="mt-2 max-w-xl font-body text-sm leading-snug text-white/90">
          {description}
        </p>
        {children && <div className="mt-4 space-y-3">{children}</div>}
      </div>
      {aside && (
        <div className="relative ml-auto flex flex-wrap items-start justify-end gap-2">
          {aside}
        </div>
      )}
    </div>
  );
}

/** Pílulas sobre fundo escuro: translúcidas; a seleccionada e o hover ficam brancas com letra navy. */
function DarkPills<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-pill border-[1.5px] px-4 py-1.5 font-body text-sm font-semibold transition-colors',
              active
                ? 'border-white bg-white text-brand'
                : 'border-white/40 bg-white/10 text-white hover:border-white hover:bg-white hover:text-brand',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Faixa branca com os filtros (datas, departamento) dentro do banner escuro. */
function BannerFilters({
  children,
  dark,
}: {
  children: ReactNode;
  /** Sem faixa branca: filtros directamente sobre o azul, em branco. */
  dark?: boolean;
}) {
  return (
    <div
      style={dark ? BANNER_DARK_VARS : undefined}
      className={cn(
        'flex flex-wrap items-end gap-3',
        dark
          ? 'text-white [color-scheme:dark] [&_button]:text-white [&_input]:text-white [&_input]:opacity-100 [&_label]:text-white [&_select]:text-white [&_span]:text-white'
          : 'rounded-control bg-white px-4 py-3 text-ink shadow-sm',
      )}
    >
      {children}
    </div>
  );
}

/** Tokens de cor para campos legíveis (texto branco) sobre o azul do banner. */
const BANNER_DARK_VARS = {
  '--color-border': 'rgba(255,255,255,0.55)',
  '--color-ink': '#ffffff',
  '--color-ink-muted': 'rgba(255,255,255,0.85)',
  '--color-ink-faint': 'rgba(255,255,255,0.85)',
  '--color-surface': '#0b2a66',
  '--color-surface-sunken': 'rgba(255,255,255,0.1)',
} as CSSProperties;

// ─── Alertas ──────────────────────────────────────────────────────────────────

function Alerts() {
  const notify = useToast();
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const canAct = useHasRole(TA_MANAGER_ROLES);
  const [status, setStatus] = useState<AlertStatus>('NEW');
  const [kind, setKind] = useState<AlertKind | ''>('');
  const [page, setPage] = useState(1);
  // A lista só aparece depois de o utilizador clicar num estado ou filtrar, e só se houver resultados.
  const [touched, setTouched] = useState(false);
  const [acting, setActing] = useState<AttAlert | null>(null);
  const list = useTa<AlertsResponse>('/control/alerts', {
    status,
    kind: kind || undefined,
    page,
    limit: 15,
  });
  const scan = useTaMutation<void, { created: number }>(
    'post',
    '/control/alerts/scan',
  );
  return (
    <section className="overflow-hidden rounded-panel border border-border bg-surface shadow-md">
      <div className="relative flex flex-wrap items-stretch gap-x-6 gap-y-4 overflow-hidden bg-gradient-to-br from-[#04163f] via-[#0a2260] to-[#0e3180] p-4 text-white sm:pr-6">
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-96 rounded-full bg-blue-500/30 blur-2xl"
        />
        <div
          aria-hidden
          className="relative hidden w-52 shrink-0 self-stretch bg-cover bg-center sm:block"
          style={{
            backgroundImage: "url('/images/alertas-sirene.jpeg')",
            maskImage: 'linear-gradient(to right, #000 70%, transparent)',
            WebkitMaskImage: 'linear-gradient(to right, #000 70%, transparent)',
          }}
        />
        <div className="relative min-w-0 flex-1 border-white/30 sm:border-l sm:pl-6">
          <h2 className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            Alertas de irregularidades
          </h2>
          <p className="mt-2 max-w-xl font-body text-sm leading-snug text-white/90">
            Regras configuráveis nas definições (limites de atrasos, faltas
            consecutivas, banco de horas…)
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div
              role="tablist"
              aria-label="Estado"
              className="flex flex-wrap gap-2"
            >
              {(Object.keys(STATUS_LABEL) as AlertStatus[]).map((st) => {
                const active = st === status;
                const count = list.data?.counts[st];
                return (
                  <button
                    key={st}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setTouched(true);
                      setStatus(st);
                      setPage(1);
                    }}
                    className={cn(
                      'rounded-pill border-[1.5px] px-4 py-1.5 font-body text-sm font-semibold transition-colors',
                      active
                        ? 'border-white bg-white text-brand'
                        : 'border-white/40 bg-white/10 text-white hover:border-white hover:bg-white hover:text-brand',
                    )}
                  >
                    {STATUS_LABEL[st]}
                    {count ? ` (${count})` : ''}
                  </button>
                );
              })}
            </div>
            <span
              aria-hidden
              className="hidden h-8 w-px bg-white/40 sm:block"
            />
            <label className="flex items-center gap-2 rounded-control bg-white px-3 py-1.5 font-body text-sm font-semibold text-brand shadow-sm">
              <Filter size={18} aria-hidden />
              <select
                aria-label="Tipo de alerta"
                value={kind || 'ALL'}
                onChange={(e) => {
                  setTouched(true);
                  setKind(
                    e.target.value === 'ALL'
                      ? ''
                      : (e.target.value as AlertKind),
                  );
                  setPage(1);
                }}
                className="cursor-pointer rounded-control border-0 bg-transparent py-0.5 pr-1 font-body text-sm font-semibold text-brand focus:outline-none focus:ring-2 focus:ring-brand/40"
              >
                <option value="ALL" className="text-ink">
                  Todos os tipos
                </option>
                {(Object.keys(ALERT_KIND_LABEL) as AlertKind[]).map((k) => (
                  <option key={k} value={k} className="text-ink">
                    {ALERT_KIND_LABEL[k]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        <div className="relative ml-auto flex min-w-[220px] flex-col items-end justify-between gap-4">
          {isAdmin && (
            <button
              type="button"
              disabled={scan.isPending}
              onClick={() =>
                scan.mutate(undefined, {
                  onSuccess: (r) =>
                    notify({
                      title: `${r.created} novos alertas`,
                      intent: 'success',
                    }),
                })
              }
              className="inline-flex items-center gap-2 rounded-control bg-white px-4 py-2 font-body text-sm font-semibold text-brand shadow-sm transition-colors hover:bg-surface-sunken disabled:pointer-events-none disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                aria-hidden
                className={scan.isPending ? 'animate-spin' : undefined}
              />
              Verificar agora
            </button>
          )}
          {list.data && list.data.data.length === 0 && (
            <div className="flex w-full flex-col items-center gap-1 text-center font-body text-base font-semibold">
              <div className="flex w-full items-center gap-3 text-sky-300">
                <span
                  aria-hidden
                  className="h-px flex-1 bg-current opacity-60"
                />
                <Bell size={34} aria-hidden strokeWidth={1.5} />
                <span
                  aria-hidden
                  className="h-px flex-1 bg-current opacity-60"
                />
              </div>
              Sem alertas neste estado
            </div>
          )}
        </div>
      </div>
      {touched && !(list.data && list.data.data.length === 0) && (
        <div className="p-4 sm:p-5">
          <QueryBoundary
            query={list}
            errorTitle="Não foi possível carregar os alertas"
          >
            {(l) =>
              l.data.length === 0 ? (
                <p className="sr-only">Sem alertas neste estado</p>
              ) : (
                <>
                  <ul className="space-y-2">
                    {l.data.map((a) => (
                      <li
                        key={a.id}
                        className="rounded-card border border-border p-3 font-body text-sm"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge intent={SEVERITY[a.severity].intent}>
                            {SEVERITY[a.severity].label}
                          </Badge>
                          <strong className="text-ink">
                            {ALERT_KIND_LABEL[a.kind]}
                          </strong>
                          {a.userName && (
                            <span className="text-ink">{a.userName}</span>
                          )}
                          <span className="text-xs text-ink-muted">
                            {shortDate(a.date.slice(0, 10))}
                          </span>
                          {canAct &&
                            (a.status === 'NEW' ||
                              a.status === 'IN_REVIEW') && (
                              <Button
                                size="xs"
                                className="ml-auto"
                                intent="secondary"
                                onClick={() => setActing(a)}
                              >
                                Tratar
                              </Button>
                            )}
                        </div>
                        <p className="mt-1 text-ink-muted">{a.message}</p>
                        {a.resolutionNote && (
                          <p className="mt-1 text-xs italic text-ink-muted">
                            Decisão: {a.resolutionNote}
                          </p>
                        )}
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
        </div>
      )}
      {acting && <AlertModal alert={acting} onClose={() => setActing(null)} />}
    </section>
  );
}

function AlertModal({
  alert,
  onClose,
}: {
  alert: AttAlert;
  onClose: () => void;
}) {
  const notify = useToast();
  const [status, setStatus] = useState<'IN_REVIEW' | 'RESOLVED' | 'IGNORED'>(
    'IN_REVIEW',
  );
  const [note, setNote] = useState('');
  const send = useTaMutation<{ status: string; note?: string }>(
    'patch',
    `/control/alerts/${alert.id}`,
  );
  return (
    <TaModal
      open
      onClose={onClose}
      title="Tratar alerta"
      description={`${ALERT_KIND_LABEL[alert.kind]}${alert.userName ? ` — ${alert.userName}` : ''}`}
      submitLabel="Guardar decisão"
      disabled={status !== 'IN_REVIEW' && note.trim().length < 3}
      loading={send.isPending}
      onSubmit={() =>
        send.mutate(
          { status, note: note.trim() || undefined },
          {
            onSuccess: () => {
              notify({ title: 'Decisão registada', intent: 'success' });
              onClose();
            },
          },
        )
      }
    >
      <p className="font-body text-sm text-ink-muted">{alert.message}</p>
      <FormField label="Estado" htmlFor="ta-al-status">
        <NativeSelect
          id="ta-al-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
        >
          <option value="IN_REVIEW">Em análise</option>
          <option value="RESOLVED">Resolvido</option>
          <option value="IGNORED">Ignorado (com motivo)</option>
        </NativeSelect>
      </FormField>
      <FormField
        label={
          status === 'IN_REVIEW'
            ? 'Nota (opcional)'
            : 'Motivo / como foi resolvido'
        }
        htmlFor="ta-al-note"
      >
        <Textarea
          id="ta-al-note"
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </FormField>
    </TaModal>
  );
}

// ─── Gráficos ─────────────────────────────────────────────────────────────────

function Reports() {
  const m = monthRange(todayYmd());
  const [from, setFrom] = useState(m.from);
  const [to, setTo] = useState(m.to);
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const data = useTa<ReportsOverview>('/control/reports/overview', {
    from,
    to,
    departmentId,
  });
  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-panel border border-border bg-surface shadow-md">
        <ControlBanner
          title="Gráficos"
          description="Indicadores de assiduidade por período e departamento: presença, absentismo, atrasos, horas extra e banco de horas."
        >
          <BannerFilters dark>
            <FormField label="De" htmlFor="ta-rp-from">
              <Input
                id="ta-rp-from"
                variant="underline"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </FormField>
            <FormField label="Até" htmlFor="ta-rp-to">
              <Input
                id="ta-rp-to"
                variant="underline"
                type="date"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </FormField>
            <DepartmentSelect
              variant="underline"
              value={departmentId}
              onChange={setDepartmentId}
            />
          </BannerFilters>
        </ControlBanner>
      </section>
      <QueryBoundary
        query={data}
        errorTitle="Não foi possível carregar os gráficos"
      >
        {(r) => (
          <>
            <KpiGrid>
              <DonutStatCard
                label="Taxa de presença"
                value={r.kpis.presenceRate}
              />
              <DonutStatCard
                label="Absentismo"
                value={r.kpis.absenteeismRate}
              />
              <DonutStatCard
                label="Cumprimento de horário"
                value={r.kpis.scheduleCompliance}
              />
              <DonutStatCard
                label="Cobertura das escalas"
                value={r.kpis.coverageRate ?? 0}
                sub={r.kpis.coverageRate === null ? 'Sem escalas' : undefined}
              />
            </KpiGrid>
            <div className="grid gap-4 lg:grid-cols-2">
              <ChartPanel title="Tendência de presença (%)">
                {r.presenceTrend.length === 0 ? (
                  <EmptyState variant="inline" title="Sem dados no período" />
                ) : (
                  <AreaLineChart
                    series={[
                      {
                        label: 'Presença',
                        points: r.presenceTrend.map((p, i) => ({
                          x: i,
                          y: p.presenceRate,
                          xLabel: shortDate(p.date),
                        })),
                      },
                    ]}
                    yFormat={(v) => `${Math.round(v)}%`}
                  />
                )}
              </ChartPanel>
              <ChartPanel title="Absentismo por departamento (%)">
                {r.absenteeismByDepartment.length === 0 ? (
                  <EmptyState variant="inline" title="Sem dados no período" />
                ) : (
                  <BarChart
                    orientation="horizontal"
                    labelWidth={210}
                    categories={r.absenteeismByDepartment.map((d) => d.name)}
                    series={[
                      {
                        label: 'Absentismo',
                        values: r.absenteeismByDepartment.map(
                          (d) => d.absenteeismRate,
                        ),
                      },
                    ]}
                    yFormat={(v) => `${v}%`}
                  />
                )}
              </ChartPanel>
              <ChartPanel title="Atrasos por dia da semana">
                <BarChart
                  categories={r.latenessByWeekday.map((d) =>
                    d.label.slice(0, 3),
                  )}
                  series={[
                    {
                      label: 'Atrasos',
                      values: r.latenessByWeekday.map((d) => d.count),
                    },
                  ]}
                />
              </ChartPanel>
              <ChartPanel title="Horas extra por mês (h)">
                {r.overtimeByMonth.length === 0 ? (
                  <EmptyState
                    variant="inline"
                    title="Sem horas extra aprovadas"
                  />
                ) : (
                  <BarChart
                    categories={r.overtimeByMonth.map((o) => o.month.slice(2))}
                    series={[
                      {
                        label: 'Horas extra',
                        values: r.overtimeByMonth.map((o) => o.hours),
                      },
                    ]}
                  />
                )}
              </ChartPanel>
              <ChartPanel title="Evolução do banco de horas (h)">
                {r.timeBankEvolution.length === 0 ? (
                  <EmptyState variant="inline" title="Sem movimentos" />
                ) : (
                  <AreaLineChart
                    series={[
                      {
                        label: 'Saldo',
                        points: r.timeBankEvolution.map((t, i) => ({
                          x: i,
                          y: t.balanceHours,
                          xLabel: t.month,
                        })),
                      },
                    ]}
                  />
                )}
              </ChartPanel>
              <ChartPanel title="Ranking de assiduidade por departamento">
                <ol className="space-y-3 font-body text-sm">
                  {r.ranking.map((d, i) => (
                    <RankingRow
                      key={d.name}
                      index={i}
                      name={d.name}
                      rate={d.presenceRate}
                      hasData={d.expected > 0}
                    />
                  ))}
                </ol>
              </ChartPanel>
            </div>
            <HeroSection
              compact
              hideDecor
              title="Mapa de calor de ausências (dia da semana × departamento)"
            >
              <div className="space-y-3">
                {r.heatmap.rows.length === 0 ? (
                  <Card>
                    <EmptyState
                      variant="inline"
                      title="Sem ausências no período"
                    />
                  </Card>
                ) : (
                  <Heatmap
                    weekdays={r.heatmap.weekdays}
                    rows={r.heatmap.rows}
                  />
                )}
              </div>
            </HeroSection>
            {r.absenceReasons.length > 0 && (
              <ChartPanel title="Motivos de ausência">
                <ul className="grid gap-1 sm:grid-cols-2 font-body text-sm">
                  {r.absenceReasons.map((x) => (
                    <li
                      key={x.reason}
                      className="flex justify-between rounded bg-surface-sunken px-3 py-1.5"
                    >
                      <span className="text-ink">{x.reason}</span>
                      <strong className="tabular-nums">{x.count}</strong>
                    </li>
                  ))}
                </ul>
              </ChartPanel>
            )}
          </>
        )}
      </QueryBoundary>
    </div>
  );
}

/** Linha do ranking: entra em cascata e a barra enche (e o % conta) sempre que aparece no ecrã. */
function RankingRow({
  index,
  name,
  rate,
  hasData,
}: {
  index: number;
  name: string;
  rate: number;
  hasData: boolean;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const show = reduce || inView;
  const delay = reduce ? 0 : Math.min(index, 12) * 0.07;
  const pct = hasData ? Math.min(100, Math.max(0, rate)) : 0;
  return (
    <motion.li
      ref={ref}
      initial={reduce ? false : { opacity: 0, x: -12 }}
      animate={show ? { opacity: 1, x: 0 } : { opacity: 0, x: -12 }}
      transition={{ duration: reduce ? 0 : 0.4, delay }}
    >
      <div className="mb-1 flex justify-between gap-3">
        <span className="text-ink">
          {index + 1}. {name}
        </span>
        <span className="shrink-0 tabular-nums text-ink-muted">
          {hasData ? <CountUp value={`${rate}%`} /> : 'Sem registos'}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-pill bg-surface-sunken"
      >
        <motion.div
          className="h-full rounded-pill bg-accent"
          initial={reduce ? false : { width: 0 }}
          animate={{ width: show ? `${pct}%` : 0 }}
          transition={{
            duration: reduce ? 0 : 0.9,
            delay: reduce ? 0 : delay + 0.15,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      </div>
    </motion.li>
  );
}

// Legenda do mapa de calor de ausências — mesmas cores de absenceCellClass.
const ABSENCE_LEGEND = [
  { color: '#DC2626', text: 'Mais ausências — maior impacto' },
  { color: '#D97706', text: 'Ausências acima da média' },
  { color: '#4D9F2F', text: 'Ausências abaixo da média' },
  { color: '#15803D', text: 'Menos ausências' },
  { color: '#6B7A90', text: 'Sem ausências' },
];

/** Cores cheias com letra branca; escala relativa à linha (departamento): mais ausências = mais vermelho. */
function absenceCellClass(count: number, min: number, max: number): string {
  if (count === 0) return 'bg-[#6B7A90] text-white';
  const t = max > min ? (count - min) / (max - min) : 1;
  if (t >= 0.75) return 'bg-[#DC2626] text-white';
  if (t >= 0.5) return 'bg-[#D97706] text-white';
  if (t >= 0.25) return 'bg-[#4D9F2F] text-white';
  return 'bg-[#15803D] text-white';
}

function Heatmap({
  weekdays,
  rows,
}: {
  weekdays: string[];
  rows: Array<{ department: string; counts: number[] }>;
}) {
  return (
    <>
      <Card className="overflow-x-auto">
        <table className="min-w-full font-body text-xs">
          <thead>
            <tr>
              <th
                scope="col"
                className="bg-brand-dark px-4 py-2 text-left font-medium text-white"
              >
                Departamento
              </th>
              {weekdays.map((w) => (
                <th
                  key={w}
                  scope="col"
                  className="whitespace-nowrap bg-brand-dark px-3 py-2 text-center font-medium text-white"
                >
                  {w.slice(0, 3)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => {
              const min = Math.min(...r.counts.filter((c) => c > 0), Infinity);
              const max = Math.max(0, ...r.counts);
              return (
                <tr key={r.department}>
                  <th
                    scope="row"
                    className="px-4 py-2 text-left font-medium text-ink"
                  >
                    {r.department}
                  </th>
                  {r.counts.map((c, i) => (
                    <td
                      key={i}
                      className={`px-3 py-2 text-center font-semibold tabular-nums ${absenceCellClass(c, min, max)}`}
                      title={`${r.department} · ${weekdays[i]}: ${c}`}
                    >
                      {c}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <div>
        <p className="font-body text-xs font-bold text-black">
          O que significa cada cor
        </p>
        <ul className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
          {ABSENCE_LEGEND.map((l) => (
            <li
              key={l.color}
              className="flex items-center gap-2 font-body text-xs text-black"
            >
              <span
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 rounded-sm"
                style={{ backgroundColor: l.color }}
              />
              {l.text}
            </li>
          ))}
        </ul>
        <p className="mt-2 font-body text-xs text-black">
          A cor compara os dias da semana de cada departamento; o número é a
          quantidade de ausências no período.
        </p>
      </div>
    </>
  );
}

// ─── Relatórios tabulares ─────────────────────────────────────────────────────

const TYPES: Array<{ value: ReportType; label: string }> = [
  { value: 'ABSENTEEISM', label: 'Absentismo' },
  { value: 'LATENESS', label: 'Atrasos e saídas' },
  { value: 'OVERTIME', label: 'Horas extra e custos' },
  { value: 'TIMEBANK', label: 'Banco de horas' },
];

function Tables() {
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const m = monthRange(todayYmd());
  const [type, setType] = useState<ReportType>('ABSENTEEISM');
  const [from, setFrom] = useState(m.from);
  const [to, setTo] = useState(m.to);
  const [departmentId, setDepartmentId] = useState<number | undefined>();
  const [closeId, setCloseId] = useState('');
  const closes = useTa<
    Array<{ id: string; startDate: string; endDate: string }>
  >('/records/closes', undefined, { enabled: isAdmin });
  const params = {
    type,
    from,
    to,
    departmentId,
    closeId: type === 'PAYROLL_CLOSE' ? closeId : undefined,
  };
  const table = useTa<ReportTable>('/control/reports/table', params, {
    enabled: type !== 'PAYROLL_CLOSE' || !!closeId,
  });
  return (
    <section className="overflow-hidden rounded-panel border border-border bg-surface shadow-md">
      <ControlBanner
        title="Relatórios"
        description="Filtre por período e departamento; exporte em CSV ou Excel, ou imprima/guarde em PDF."
        aside={
          <>
            <ExportMenu
              intent="onDark"
              label="Exportar"
              disabled={!table.data || table.data.rows.length === 0}
              onExport={(fmt) => {
                const t = table.data;
                if (!t) return;
                void exportTable(fmt, {
                  title: t.title,
                  headers: t.columns.map((c) => c.label),
                  rows: t.rows.map((r) => t.columns.map((c) => r[c.key])),
                });
              }}
            />
            <Button
              size="sm"
              intent="onDark"
              aria-label="Imprimir ou guardar em PDF"
              title="Imprimir / guardar em PDF"
              onClick={() => window.print()}
            >
              <Printer size={14} aria-hidden />
            </Button>
          </>
        }
      >
        <DarkPills
          label="Tipo de relatório"
          options={[
            ...TYPES,
            ...(isAdmin
              ? [
                  {
                    value: 'PAYROLL_CLOSE' as ReportType,
                    label: 'Fecho da folha',
                  },
                ]
              : []),
          ]}
          value={type}
          onChange={setType}
        />
        <BannerFilters dark>
          {type === 'PAYROLL_CLOSE' ? (
            <FormField label="Período fechado" htmlFor="ta-tb-close">
              <Select
                variant="underline"
                icon={Filter}
                placeholder="Escolher…"
                items={(closes.data ?? []).map((c) => ({
                  value: String(c.id),
                  label: `${shortDate(c.startDate.slice(0, 10))} → ${shortDate(c.endDate.slice(0, 10))}`,
                }))}
                value={closeId || undefined}
                onValueChange={setCloseId}
              />
            </FormField>
          ) : (
            <>
              <FormField label="De" htmlFor="ta-tb-from">
                <Input
                  id="ta-tb-from"
                  variant="underline"
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </FormField>
              <FormField label="Até" htmlFor="ta-tb-to">
                <Input
                  id="ta-tb-to"
                  variant="underline"
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </FormField>
              <DepartmentSelect
                variant="underline"
                value={departmentId}
                onChange={setDepartmentId}
              />
            </>
          )}
        </BannerFilters>
      </ControlBanner>
      <div className="p-4 sm:p-5">
        <QueryBoundary
          query={table}
          errorTitle="Não foi possível gerar o relatório"
        >
          {(t) =>
            t.rows.length === 0 ? (
              <EmptyState
                variant="inline"
                title="Sem dados para estes filtros"
              />
            ) : (
              <SimpleTable
                caption={t.title}
                columns={t.columns.map((c) => c.label)}
              >
                {t.rows.map((r, i) => (
                  <tr key={i}>
                    {t.columns.map((c) => (
                      <td key={c.key} className={TD}>
                        {r[c.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </SimpleTable>
            )
          }
        </QueryBoundary>
      </div>
    </section>
  );
}
