// components/recruitment/AnalyticsTab.tsx
// Aba 2.12 — Analytics de recrutamento: KPIs, funil, fontes e custos por canal. Só dados
// agregados e anonimizados. Exportação CSV (e PDF a partir do mesmo CSV).

'use client';

import { useState } from 'react';
import {
  Briefcase,
  Clock,
  Coins,
  Percent,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAnalytics } from '@/hooks/useRecruitment';
import { downloadCsvAsPdf, downloadFromApi } from '@/lib/download';
import { formatMoney } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { SOURCE_LABEL, CHANNEL_LABEL } from './constants';
import type { CandidateSource, ChannelType } from './types';

const PERIODS: { value: number; label: string }[] = [
  { value: 30, label: '30 dias' },
  { value: 90, label: '90 dias' },
  { value: 180, label: '180 dias' },
  { value: 365, label: '12 meses' },
];

function Bars({
  title,
  rows,
  format = (n: number) => String(n),
}: {
  title: string;
  rows: { label: string; value: number; extra?: string }[];
  format?: (n: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section
      aria-label={title}
      className="rounded-card border border-border bg-surface p-4"
    >
      <h3 className="font-display text-base font-bold text-ink">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 font-body text-sm text-ink-muted">
          Sem dados no período.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="flex items-baseline justify-between font-body text-sm text-ink">
                <span>{r.label}</span>
                <span className="font-semibold">
                  {format(r.value)}
                  {r.extra ? (
                    <span className="ml-2 text-xs font-normal text-ink-muted">
                      {r.extra}
                    </span>
                  ) : null}
                </span>
              </div>
              <div
                className="mt-1 h-2 overflow-hidden rounded-pill bg-surface-sunken"
                role="presentation"
              >
                <div
                  className="h-full rounded-pill bg-brand"
                  style={{ width: `${(r.value / max) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function AnalyticsTab() {
  const [days, setDays] = useState(180);
  const [error, setError] = useState('');
  const from = new Date(Date.now() - days * 86_400_000).toISOString();
  const query = useAnalytics({ from });
  const exportParams = { from };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodPills
          label="Período"
          options={PERIODS}
          value={days}
          onChange={setDays}
        />
        <div className="flex gap-2">
          <Button
            size="sm"
            intent="secondary"
            type="button"
            onClick={() =>
              void downloadFromApi('/recruitment/analytics/export.csv', {
                params: exportParams,
                filename: 'recrutamento-indicadores.csv',
              }).catch((e: Error) => setError(e.message))
            }
          >
            Exportar CSV
          </Button>
          <Button
            size="sm"
            intent="secondary"
            type="button"
            onClick={() =>
              void downloadCsvAsPdf('/recruitment/analytics/export.csv', {
                params: exportParams,
                title: 'Indicadores de recrutamento',
                filename: 'recrutamento-indicadores',
              }).catch((e: Error) => setError(e.message))
            }
          >
            Exportar PDF
          </Button>
        </div>
      </div>
      {error && (
        <p role="alert" className="font-body text-sm text-danger-ink">
          {error}
        </p>
      )}

      <QueryBoundary
        query={query}
        errorTitle="Não foi possível carregar os indicadores"
      >
        {(a) => (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <KpiCard
                icon={Clock}
                label="Time-to-fill (dias)"
                value={a.kpis.timeToFillDays ?? '—'}
                sub="Abertura da vaga → preenchida"
              />
              <KpiCard
                icon={Clock}
                label="Time-to-hire (dias)"
                value={a.kpis.timeToHireDays ?? '—'}
                sub="Candidatura → contratação"
              />
              <KpiCard
                icon={Coins}
                label="Custo por contratação"
                value={
                  a.kpis.costPerHire === null
                    ? '—'
                    : formatMoney(a.kpis.costPerHire)
                }
                sub={`Canais: ${formatMoney(a.kpis.totalCost)}`}
              />
              <KpiCard
                icon={Percent}
                label="Aceitação de propostas"
                value={
                  a.kpis.offerAcceptanceRate === null
                    ? '—'
                    : `${a.kpis.offerAcceptanceRate}%`
                }
                intent="success"
              />
              <KpiCard
                icon={UserCheck}
                label="Retenção aos 90 dias"
                value={
                  a.kpis.retention90 === null ? '—' : `${a.kpis.retention90}%`
                }
                intent="success"
              />
              <KpiCard
                icon={Users}
                label="Contratações / candidaturas"
                value={`${a.kpis.hires} / ${a.kpis.applications}`}
              />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Bars
                title="Funil de conversão por etapa"
                rows={a.funnel.map((f) => ({ label: f.stage, value: f.count }))}
              />
              <Bars
                title="Eficácia por fonte"
                rows={a.bySource.map((s) => ({
                  label: SOURCE_LABEL[s.source as CandidateSource] ?? s.source,
                  value: s.applications,
                  extra: `${s.hires} contratação(ões)`,
                }))}
              />
              <Bars
                title="Custo por canal"
                format={(n) => formatMoney(n)}
                rows={a.costByChannel.map((c) => ({
                  label: CHANNEL_LABEL[c.type as ChannelType] ?? c.type,
                  value: c.cost,
                }))}
              />
              <Bars
                title="Vagas por estado"
                rows={a.vacanciesByStatus.map((v) => ({
                  label: v.key,
                  value: v.count,
                }))}
              />
            </div>

            <p className="flex items-center gap-2 font-body text-xs text-ink-muted">
              <Briefcase size={14} aria-hidden /> {a.kpis.openVacancies} vaga(s)
              publicada(s). Indicadores de diversidade não são recolhidos
              (minimização de dados).
            </p>
          </>
        )}
      </QueryBoundary>
    </div>
  );
}
