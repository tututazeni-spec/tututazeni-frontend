// components/evaluation/performance/PerformanceIndicatorsPanel.tsx
// Indicadores agregados da avaliação de desempenho estruturada
// (docs/avaliacao_desempenho_robusta §12): classificações, pontos fortes e
// áreas de melhoria recorrentes, necessidades de formação, recomendações por
// estado/prioridade e progresso dos PDIs. Só agregados por competência —
// nunca texto ou nomes individuais.

import {
  AlertTriangle,
  BarChart3,
  ListChecks,
  ThumbsUp,
  type LucideIcon,
} from 'lucide-react';
import { BarFill } from '@/components/ui/BarFill';
import { CountUp } from '@/components/ui/CountUp';
import { InfoPanel } from '@/components/ui/InfoPanel';
import { NavyBarList } from '@/components/ui/NavyBars';
import {
  RECOMMENDATION_STATUS_LABELS,
  type CompetencyCount,
  type PerformanceIndicators,
  type RecommendationStatus,
} from './apiTypes';
import { RECOMMENDATION_PRIORITY_LABELS } from './types';

const HIDDEN = 'Oculto por privacidade: há poucas avaliações neste filtro.';

const PRIORITY_BAR: Record<number, string> = {
  5: 'bg-rose-400',
  4: 'bg-amber-400',
  3: 'bg-sky-400',
  2: 'bg-emerald-400',
  1: 'bg-white/60',
};

function CompetencyList({
  title,
  icon,
  rows,
  empty,
}: {
  title: string;
  icon: LucideIcon;
  rows: CompetencyCount[];
  empty: string;
}) {
  return (
    <InfoPanel title={title} icon={icon} compact>
      <NavyBarList
        empty={empty}
        rows={rows.map((r) => ({
          key: r.competency,
          label: r.competency,
          value: r.count,
          sub:
            r.avgScore !== null
              ? `média ${r.avgScore.toFixed(1)}/5`
              : undefined,
          display: `${r.count}×`,
        }))}
      />
    </InfoPanel>
  );
}

/** Mosaico azul-marinho: número à esquerda, rótulo à direita; todos com a mesma altura. */
function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex h-full min-h-[3.25rem] items-center gap-2.5 rounded-[12px] bg-white/10 px-3 py-2 text-white ring-1 ring-white/15">
      <p className="min-w-[1.5ch] shrink-0 text-right font-display text-xl font-bold leading-none">
        <CountUp value={String(value)} />
      </p>
      <span aria-hidden className="h-6 w-px shrink-0 bg-white/25" />
      <p className="min-w-0 text-micro leading-tight">{label}</p>
    </div>
  );
}

/** Linha de prioridade: rótulo, pista com barra (só se houver registos) e número. */
function PriorityRow({
  label,
  count,
  max,
  barClass,
}: {
  label: string;
  count: number;
  max: number;
  barClass: string;
}) {
  return (
    <li className="grid grid-cols-[7.5rem_1fr_1.5rem] items-center gap-3 text-sm text-white">
      <span>{label}</span>
      <div className="h-2 rounded-full bg-white/15">
        {count > 0 && (
          <BarFill
            percent={(count / max) * 100}
            className={`h-full rounded-full ${barClass}`}
          />
        )}
      </div>
      <span className="text-right font-bold">
        <CountUp value={String(count)} />
      </span>
    </li>
  );
}

export interface PerformanceIndicatorsPanelProps {
  data: PerformanceIndicators;
}

export function PerformanceIndicatorsPanel({
  data,
}: PerformanceIndicatorsPanelProps) {
  const recs = data.recommendations;
  return (
    <section aria-label="Indicadores de desempenho" className="space-y-4">
      <h3 className="text-sm font-semibold text-ink">
        Pontos fortes, melhorias e plano de ação
      </h3>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <CompetencyList
          title="Principais pontos fortes"
          icon={ThumbsUp}
          rows={data.topStrengths}
          empty={
            data.restricted
              ? HIDDEN
              : 'Sem pontos fortes registados neste filtro.'
          }
        />
        <CompetencyList
          title="Áreas de melhoria mais recorrentes"
          icon={AlertTriangle}
          rows={data.recurringImprovements}
          empty={
            data.restricted
              ? HIDDEN
              : 'Sem áreas de melhoria registadas neste filtro.'
          }
        />

        <InfoPanel
          title="Distribuição por classificação"
          icon={BarChart3}
          compact
        >
          <NavyBarList
            empty={
              data.restricted ? HIDDEN : 'Ainda sem classificações finais.'
            }
            rows={data.byRating.map((r) => ({
              key: r.label,
              label: r.label,
              value: r.count,
              display: r.count,
            }))}
          />
        </InfoPanel>

        <InfoPanel title="Recomendações" icon={ListChecks} compact>
          <div className="space-y-5">
            <div>
              <p className="mb-2.5 text-sm font-bold text-white">Resumo</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <StatTile label="No total" value={recs.total} />
                <StatTile
                  label="Necessidades de formação"
                  value={recs.trainingNeeds}
                />
                <StatTile label="Em atraso" value={recs.overdue} />
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-sm font-bold text-white">Por estado</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(
                  Object.keys(
                    RECOMMENDATION_STATUS_LABELS,
                  ) as RecommendationStatus[]
                ).map((st) => (
                  <StatTile
                    key={st}
                    label={RECOMMENDATION_STATUS_LABELS[st]}
                    value={recs.byStatus[st] ?? 0}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="mb-2.5 text-sm font-bold text-white">
                Por prioridade
              </p>
              <ul className="space-y-2.5">
                {[5, 4, 3, 2, 1].map((p) => (
                  <PriorityRow
                    key={p}
                    label={`${p} — ${RECOMMENDATION_PRIORITY_LABELS[p]}`}
                    count={recs.byPriority[String(p)] ?? 0}
                    max={Math.max(
                      1,
                      ...[5, 4, 3, 2, 1].map(
                        (q) => recs.byPriority[String(q)] ?? 0,
                      ),
                    )}
                    barClass={PRIORITY_BAR[p]}
                  />
                ))}
              </ul>
            </div>
          </div>
        </InfoPanel>
      </div>
      <p className="text-xs text-ink-muted">
        PDI: {data.pdi.plans} plano{data.pdi.plans === 1 ? '' : 's'} gerado
        {data.pdi.plans === 1 ? '' : 's'} a partir de avaliações
        {data.pdi.avgProgress !== null &&
          ` · progresso médio ${data.pdi.avgProgress}%`}
      </p>
    </section>
  );
}
