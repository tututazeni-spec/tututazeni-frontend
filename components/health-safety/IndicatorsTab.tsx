// components/health-safety/IndicatorsTab.tsx
// Aba 10.9 — Indicadores de segurança: reativos (taxas de frequência/gravidade, dias perdidos, custo)
// e preventivos (quase-acidentes, inspeções, ações, conformidade), com metas e semáforo, tendência,
// pirâmide de segurança, quebras e exportações. Só dados agregados; nunca dados clínicos.
'use client';

import { formatKz } from '@/lib/format';
import { useMemo, useState } from 'react';
import { Activity, AlertOctagon, CalendarX2, Wallet } from 'lucide-react';
import { StatusPill } from '@/components/compliance/shared';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import {
  downloadAnnualReport,
  downloadIndicators,
  useCloseMonth,
  useHsProfile,
  useIndicatorBreakdown,
  useIndicatorDashboard,
  useIndicatorPyramid,
  useIndicatorTrend,
} from '@/hooks/useHealthSafety';
import { useToast } from '@/providers/ToastProvider';
import { INDICATOR_LABEL, SEMAPHORE } from './constants';
import { errMsg, KpiGrid, ListCard, RowItem } from './HsParts';
import { MonthlyClosings } from './MonthlyClosings';
import type { NamedCount, TrendPoint } from './types';

const PERIODS = [
  { value: 30, label: '30 dias' },
  { value: 90, label: '90 dias' },
  { value: 365, label: '12 meses' },
] as const;

const day = (d: Date) => d.toISOString().slice(0, 10);

function TrendChart({ data }: { data: TrendPoint[] }) {
  const max = Math.max(
    1,
    ...data.map((d) => Math.max(d.lostTime, d.nearMisses)),
  );
  const w = 28;
  const h = 120;
  return (
    <svg
      role="img"
      aria-label="Tendência mensal de acidentes com baixa e quase-acidentes"
      viewBox={`0 0 ${data.length * w + 10} ${h + 24}`}
      className="h-40 w-full"
    >
      {data.map((d, i) => {
        const x = 5 + i * w;
        const a = (d.lostTime / max) * h;
        const b = (d.nearMisses / max) * h;
        return (
          <g key={d.period}>
            <rect
              x={x}
              y={h - a}
              width={10}
              height={a}
              className="fill-brand"
              rx={2}
            />
            <rect
              x={x + 11}
              y={h - b}
              width={10}
              height={b}
              className="fill-warning"
              rx={2}
            />
            <text
              x={x + 10}
              y={h + 14}
              textAnchor="middle"
              className="fill-ink-muted text-micro"
            >
              {d.period.slice(5)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function BreakdownList({ title, rows }: { title: string; rows: NamedCount[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <Card>
      <CardBody className="space-y-2">
        <p className="font-body text-sm font-semibold text-ink">{title}</p>
        {rows.length === 0 ? (
          <p className="font-body text-xs text-ink-muted">Sem registos.</p>
        ) : (
          rows.map((r) => (
            <div key={r.name} className="space-y-0.5">
              <div className="flex justify-between font-body text-xs text-ink">
                <span>{r.name}</span>
                <span>{r.count}</span>
              </div>
              <div className="h-1.5 rounded-pill bg-surface-sunken">
                <div
                  className="h-1.5 rounded-pill bg-brand"
                  style={{ width: `${(r.count / max) * 100}%` }}
                />
              </div>
            </div>
          ))
        )}
      </CardBody>
    </Card>
  );
}

export function IndicatorsTab() {
  const notify = useToast();
  const profile = useHsProfile();
  const canManage = Boolean(
    profile.data && (profile.data.isAdmin || profile.data.isTechnician),
  );
  const [days, setDays] = useState<number>(365);
  const range = useMemo(() => {
    const to = new Date();
    return {
      from: day(new Date(to.getTime() - days * 86_400_000)),
      to: day(to),
    };
  }, [days]);
  const dash = useIndicatorDashboard(range);
  const trend = useIndicatorTrend();
  const pyramid = useIndicatorPyramid(range);
  const breakdown = useIndicatorBreakdown(range);
  const close = useCloseMonth();

  const closeLastMonth = () => {
    const d = new Date();
    d.setUTCMonth(d.getUTCMonth() - 1);
    const period = d.toISOString().slice(0, 7);
    close.mutate(
      { period },
      {
        onSuccess: () =>
          notify({ title: `Mês ${period} fechado`, intent: 'success' }),
        onError: (e) =>
          notify({
            title: errMsg(e, 'Não foi possível fechar o mês.'),
            intent: 'danger',
          }),
      },
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodPills options={PERIODS} value={days} onChange={setDays} />
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            intent="secondary"
            type="button"
            onClick={() => void downloadIndicators('csv', range)}
          >
            CSV
          </Button>
          <Button
            size="sm"
            intent="secondary"
            type="button"
            onClick={() => void downloadIndicators('xlsx', range)}
          >
            Excel
          </Button>
          <Button
            size="sm"
            intent="secondary"
            type="button"
            onClick={() =>
              void downloadAnnualReport(new Date().getUTCFullYear())
            }
          >
            Relatório anual (PDF)
          </Button>
          {canManage && (
            <Button
              size="sm"
              type="button"
              loading={close.isPending}
              onClick={closeLastMonth}
            >
              Fechar mês anterior
            </Button>
          )}
        </div>
      </div>

      <QueryBoundary
        query={dash}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(d) => {
          const light = (k: string) => d.semaphore[k] ?? 'NONE';
          const preventive = Object.entries(d.preventive).filter(
            (e): e is [string, number] =>
              typeof e[1] === 'number' && e[0] in INDICATOR_LABEL,
          );
          return (
            <div className="space-y-5">
              <KpiGrid>
                <KpiCard
                  icon={AlertOctagon}
                  label="Taxa de frequência"
                  value={d.reactive.frequencyRate ?? '—'}
                  sub={SEMAPHORE[light('frequencyRate')].label}
                  intent={
                    light('frequencyRate') === 'RED'
                      ? 'danger'
                      : light('frequencyRate') === 'AMBER'
                        ? 'warning'
                        : 'success'
                  }
                />
                <KpiCard
                  icon={Activity}
                  label="Taxa de gravidade"
                  value={d.reactive.severityRate ?? '—'}
                  sub={SEMAPHORE[light('severityRate')].label}
                  intent={
                    light('severityRate') === 'RED'
                      ? 'danger'
                      : light('severityRate') === 'AMBER'
                        ? 'warning'
                        : 'success'
                  }
                />
                <KpiCard
                  icon={CalendarX2}
                  label="Dias perdidos"
                  value={d.reactive.lostDays}
                  sub={`${d.reactive.lostTimeAccidents} acidentes com baixa`}
                />
                <KpiCard
                  icon={Wallet}
                  label="Custo de acidentes"
                  value={
                    d.reactive.cost == null
                      ? d.reactive.cost
                      : formatKz(Number(d.reactive.cost))
                  }
                />
              </KpiGrid>
              <p className="font-body text-xs text-ink-muted">
                Horas trabalhadas: {d.hours.value.toLocaleString('pt-PT')} (
                {d.hours.source === 'ATTENDANCE'
                  ? 'da Assiduidade'
                  : d.hours.source === 'ESTIMATED'
                    ? 'estimadas por configuração'
                    : 'sem dados — configure a estimativa'}
                ) · Índice de incidência: {d.reactive.incidenceRate ?? '—'}
              </p>

              <section className="space-y-2">
                <h3 className="font-display text-sm font-bold text-ink">
                  Indicadores preventivos
                </h3>
                <ListCard>
                  {preventive.map(([k, v]) => (
                    <RowItem
                      key={k}
                      title={INDICATOR_LABEL[k]}
                      subtitle={
                        d.targets[k] !== undefined
                          ? `Meta: ${d.targets[k]}`
                          : undefined
                      }
                      right={
                        <>
                          <span className="font-display text-base font-bold text-ink">
                            {v}
                          </span>
                          <StatusPill map={SEMAPHORE} value={light(k)} />
                        </>
                      }
                    />
                  ))}
                  <RowItem
                    title="Quase-acidentes e perigos reportados"
                    right={
                      <span className="font-display text-base font-bold text-ink">
                        {d.preventive.nearMisses}
                      </span>
                    }
                  />
                </ListCard>
              </section>
            </div>
          );
        }}
      </QueryBoundary>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardBody className="space-y-2">
            <p className="font-body text-sm font-semibold text-ink">
              Tendência mensal
            </p>
            <p className="font-body text-xs text-ink-muted">
              Azul: acidentes com baixa · Laranja: quase-acidentes
            </p>
            <QueryBoundary query={trend}>
              {(rows) =>
                rows.length === 0 ? (
                  <EmptyState variant="inline" title="Sem dados" />
                ) : (
                  <TrendChart data={rows} />
                )
              }
            </QueryBoundary>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="space-y-2">
            <p className="font-body text-sm font-semibold text-ink">
              Pirâmide de segurança
            </p>
            <QueryBoundary query={pyramid}>
              {(rows) => (
                <ul className="space-y-1.5">
                  {rows.map((r, i) => (
                    <li
                      key={r.level}
                      className="mx-auto rounded-control bg-brand px-3 py-1.5 text-center font-body text-xs font-semibold text-white"
                      style={{
                        width: `${40 + i * 20}%`,
                        opacity: 1 - i * 0.12,
                      }}
                    >
                      {r.level}: {r.count}
                    </li>
                  ))}
                </ul>
              )}
            </QueryBoundary>
          </CardBody>
        </Card>
      </div>

      <QueryBoundary query={breakdown}>
        {(b) => (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <BreakdownList title="Por tipo" rows={b.byKind} />
            <BreakdownList title="Por local" rows={b.byLocation} />
            <BreakdownList title="Por departamento" rows={b.byDepartment} />
            <BreakdownList title="Por parte do corpo" rows={b.byBodyPart} />
            <BreakdownList title="Por fator de causa" rows={b.byCause} />
          </div>
        )}
      </QueryBoundary>
      <MonthlyClosings />
    </div>
  );
}
