// components/recruitment/AnalyticsTab.tsx
// Aba 2.12 — Analytics de recrutamento: KPIs, funil, fontes e custos por canal. Só dados
// agregados e anonimizados. Exportação CSV (e PDF a partir do mesmo CSV).

'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Briefcase, Clock, Users } from 'lucide-react';
import { useAnalytics } from '@/hooks/useRecruitment';
import { downloadCsvAsPdf, downloadFromApi } from '@/lib/download';
import { formatMoney } from '@/lib/format';
import { ExportMenu } from '@/components/ui/ExportMenu';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import { KpiCard } from '@/components/ui/KpiCard';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { WalletStat } from '@/components/roi-impact/WalletStat';
import { SOURCE_LABEL, CHANNEL_LABEL, VACANCY_STATUS } from './constants';
import type { CandidateSource, ChannelType, VacancyStatus } from './types';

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
  const reduceMotion = useReducedMotion();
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
          {rows.map((r, i) => (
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
              {/* A calha é observada (a barra começa com largura 0); once: false repete
                  a animação sempre que volta a entrar no ecrã. */}
              <motion.div
                className="mt-1 h-2 overflow-hidden rounded-pill bg-surface-sunken"
                role="presentation"
                initial={reduceMotion ? 'shown' : 'hidden'}
                whileInView="shown"
                viewport={{ once: false }}
              >
                <motion.div
                  className="h-full rounded-pill bg-brand"
                  variants={{
                    hidden: { width: 0 },
                    shown: { width: `${(r.value / max) * 100}%` },
                  }}
                  transition={{
                    duration: reduceMotion ? 0 : 0.8,
                    delay: reduceMotion ? 0 : i * 0.08,
                    ease: 'easeOut',
                  }}
                />
              </motion.div>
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
        <ExportMenu
          formats={['csv', 'pdf']}
          onExport={(format) => {
            setError('');
            const done =
              format === 'pdf'
                ? downloadCsvAsPdf('/recruitment/analytics/export.csv', {
                    params: exportParams,
                    title: 'Indicadores de recrutamento',
                    filename: 'recrutamento-indicadores',
                  })
                : downloadFromApi('/recruitment/analytics/export.csv', {
                    params: exportParams,
                    filename: 'recrutamento-indicadores.csv',
                  });
            void done.catch((e: Error) => setError(e.message));
          }}
        />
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
                label="Tempo de preenchimento (dias)"
                value={a.kpis.timeToFillDays ?? '—'}
                sub="Abertura da vaga → preenchida"
              />
              <KpiCard
                icon={Clock}
                label="Tempo de contratação (dias)"
                value={a.kpis.timeToHireDays ?? '—'}
                sub="Candidatura → contratação"
              />
              <KpiCard
                icon={Users}
                label="Contratações / candidaturas"
                value={`${a.kpis.hires} / ${a.kpis.applications}`}
              />
              <DonutStatCard
                draggable={false}
                spin
                label="Aceitação de propostas"
                value={a.kpis.offerAcceptanceRate}
                sub="Aceites sobre propostas respondidas ou expiradas"
              />
              <DonutStatCard
                draggable={false}
                spin
                label="Retenção aos 90 dias"
                value={a.kpis.retention90}
                sub="Contratações com 90+ dias que continuam"
              />
              <WalletStat
                zoom
                tight
                image="/images/carteira-vermelha.png"
                money="coins"
                tone="red"
                label="Custo por contratação"
                value={
                  a.kpis.costPerHire === null
                    ? '—'
                    : formatMoney(a.kpis.costPerHire)
                }
                sub={`Canais: ${formatMoney(a.kpis.totalCost)}`}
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
                  label: VACANCY_STATUS[v.key as VacancyStatus]?.label ?? v.key,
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
