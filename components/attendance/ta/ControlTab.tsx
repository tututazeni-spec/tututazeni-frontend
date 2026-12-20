// components/attendance/ta/ControlTab.tsx
// Aba 8.12 — Controlo de assiduidade: alertas de irregularidades e relatórios com gráficos.
// REGRA: os alertas SINALIZAM, NÃO SANCIONAM — nenhuma acção disciplinar ou desconto é aplicada
// automaticamente; exige decisão humana e fica registada.

'use client';

import { useState } from 'react';
import { Download, Filter, ScanSearch, ShieldAlert } from 'lucide-react';
import { downloadTaCsv, useTa, useTaMutation } from '@/hooks/useTimeAttendance';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { NativeSelect } from '@/components/ui/NativeSelect';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { FormField } from '@/components/ui/FormField';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
import { Pagination } from '@/components/ui/Pagination';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { EmptyState } from '@/components/ui/EmptyState';
import { AreaLineChart } from '@/components/ui/charts/AreaLineChart';
import { BarChart } from '@/components/ui/charts/BarChart';
import {
  DepartmentSelect,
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
      <p className="flex items-center gap-2 rounded-control bg-info-subtle px-3 py-2 font-body text-sm text-info-ink">
        <ShieldAlert size={16} aria-hidden />
        Os alertas sinalizam situações para análise — nenhuma sanção ou desconto
        é aplicada automaticamente.
      </p>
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

// ─── Alertas ──────────────────────────────────────────────────────────────────

function Alerts() {
  const notify = useToast();
  const isAdmin = useHasRole(TA_ADMIN_ROLES);
  const canAct = useHasRole(TA_MANAGER_ROLES);
  const [status, setStatus] = useState<AlertStatus>('NEW');
  const [kind, setKind] = useState<AlertKind | ''>('');
  const [page, setPage] = useState(1);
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
    <Section
      title="Alertas de irregularidades"
      hint="Regras configuráveis nas definições (limites de atrasos, faltas consecutivas, banco de horas…)."
      actions={
        isAdmin && (
          <Button
            size="sm"
            intent="secondary"
            loading={scan.isPending}
            onClick={() =>
              scan.mutate(undefined, {
                onSuccess: (r) =>
                  notify({
                    title: `${r.created} novos alertas`,
                    intent: 'success',
                  }),
              })
            }
          >
            <ScanSearch size={14} aria-hidden /> Verificar agora
          </Button>
        )
      }
    >
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <PeriodPills
          label="Estado"
          options={(Object.keys(STATUS_LABEL) as AlertStatus[]).map((s) => ({
            value: s,
            label: `${STATUS_LABEL[s]}${list.data?.counts[s] ? ` (${list.data.counts[s]})` : ''}`,
          }))}
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        />
        <Select
          variant="underline"
          icon={Filter}
          items={[
            { value: 'ALL', label: 'Todos os tipos' },
            ...(Object.keys(ALERT_KIND_LABEL) as AlertKind[]).map((k) => ({
              value: k,
              label: ALERT_KIND_LABEL[k],
            })),
          ]}
          value={kind || 'ALL'}
          onValueChange={(v) => {
            setKind(v === 'ALL' ? '' : (v as AlertKind));
            setPage(1);
          }}
        />
      </div>
      <QueryBoundary
        query={list}
        errorTitle="Não foi possível carregar os alertas"
      >
        {(l) =>
          l.data.length === 0 ? (
            <EmptyState variant="inline" title="Sem alertas neste estado" />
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
                        (a.status === 'NEW' || a.status === 'IN_REVIEW') && (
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
      {acting && <AlertModal alert={acting} onClose={() => setActing(null)} />}
    </Section>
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
      <Section title="Período">
        <div className="flex flex-wrap items-end gap-3">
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
        </div>
      </Section>
      <QueryBoundary
        query={data}
        errorTitle="Não foi possível carregar os gráficos"
      >
        {(r) => (
          <>
            <KpiGrid>
              <KpiCard
                label="Taxa de presença"
                value={`${r.kpis.presenceRate}%`}
                intent="success"
              />
              <KpiCard
                label="Absentismo"
                value={`${r.kpis.absenteeismRate}%`}
                intent="warning"
              />
              <KpiCard
                label="Cumprimento de horário"
                value={`${r.kpis.scheduleCompliance}%`}
                intent="info"
              />
              <KpiCard
                label="Cobertura das escalas"
                value={
                  r.kpis.coverageRate === null ? '—' : `${r.kpis.coverageRate}%`
                }
                intent="primary"
              />
            </KpiGrid>
            <div className="grid gap-4 lg:grid-cols-2">
              <Section title="Tendência de presença (%)">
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
              </Section>
              <Section title="Absentismo por departamento (%)">
                {r.absenteeismByDepartment.length === 0 ? (
                  <EmptyState variant="inline" title="Sem dados no período" />
                ) : (
                  <BarChart
                    orientation="horizontal"
                    categories={r.absenteeismByDepartment
                      .slice(0, 8)
                      .map((d) => d.name)}
                    series={[
                      {
                        label: 'Absentismo',
                        values: r.absenteeismByDepartment
                          .slice(0, 8)
                          .map((d) => d.absenteeismRate),
                      },
                    ]}
                    yFormat={(v) => `${v}%`}
                  />
                )}
              </Section>
              <Section title="Atrasos por dia da semana">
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
              </Section>
              <Section title="Horas extra por mês (h)">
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
              </Section>
              <Section title="Evolução do banco de horas (h)">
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
              </Section>
              <Section title="Ranking de assiduidade por departamento">
                <ol className="space-y-1 font-body text-sm">
                  {r.ranking.slice(0, 8).map((d, i) => (
                    <li key={d.name} className="flex justify-between">
                      <span className="text-ink">
                        {i + 1}. {d.name}
                      </span>
                      <span className="tabular-nums text-ink-muted">
                        {d.presenceRate}%
                      </span>
                    </li>
                  ))}
                </ol>
              </Section>
            </div>
            <Section title="Mapa de calor de ausências (dia da semana × departamento)">
              {r.heatmap.rows.length === 0 ? (
                <EmptyState variant="inline" title="Sem ausências no período" />
              ) : (
                <Heatmap weekdays={r.heatmap.weekdays} rows={r.heatmap.rows} />
              )}
            </Section>
            {r.absenceReasons.length > 0 && (
              <Section title="Motivos de ausência">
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
              </Section>
            )}
          </>
        )}
      </QueryBoundary>
    </div>
  );
}

function Heatmap({
  weekdays,
  rows,
}: {
  weekdays: string[];
  rows: Array<{ department: string; counts: number[] }>;
}) {
  const max = Math.max(1, ...rows.flatMap((r) => r.counts));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-separate border-spacing-1 font-body text-xs">
        <thead>
          <tr>
            <th scope="col" className="text-left text-ink-muted">
              Departamento
            </th>
            {weekdays.map((w) => (
              <th
                key={w}
                scope="col"
                className="text-center font-semibold text-ink-muted"
              >
                {w.slice(0, 3)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.department}>
              <th scope="row" className="pr-2 text-left font-semibold text-ink">
                {r.department}
              </th>
              {r.counts.map((c, i) => (
                <td
                  key={i}
                  className="rounded text-center tabular-nums"
                  style={{
                    background: `rgba(15,31,61,${(0.08 + (c / max) * 0.8).toFixed(2)})`,
                    color: c / max > 0.45 ? '#fff' : '#0F1F3D',
                  }}
                  title={`${r.department} · ${weekdays[i]}: ${c}`}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
    <Section
      title="Relatórios"
      hint="Filtre por período e departamento; exporte em CSV (abre no Excel) ou imprima/guarde em PDF."
      actions={
        <>
          <Button
            size="sm"
            intent="secondary"
            onClick={() =>
              void downloadTaCsv('/control/reports/export', params)
            }
          >
            <Download size={14} aria-hidden /> CSV / Excel
          </Button>
          <Button size="sm" intent="secondary" onClick={() => window.print()}>
            PDF
          </Button>
        </>
      }
    >
      <PeriodPills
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
        className="mb-3"
      />
      <div className="mb-3 flex flex-wrap items-end gap-3">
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
      </div>
      <QueryBoundary
        query={table}
        errorTitle="Não foi possível gerar o relatório"
      >
        {(t) =>
          t.rows.length === 0 ? (
            <EmptyState variant="inline" title="Sem dados para estes filtros" />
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
    </Section>
  );
}
