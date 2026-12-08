// components/evaluation/performance/PerformanceIndicatorsPanel.tsx
// Indicadores agregados da avaliação de desempenho estruturada
// (docs/avaliacao_desempenho_robusta §12): classificações, pontos fortes e
// áreas de melhoria recorrentes, necessidades de formação, recomendações por
// estado/prioridade e progresso dos PDIs. Só agregados por competência —
// nunca texto ou nomes individuais.

import { BarFill } from '@/components/ui/BarFill';
import { Card, CardBody } from '@/components/ui/Card';
import { CountUp } from '@/components/ui/CountUp';
import {
  RECOMMENDATION_STATUS_LABELS,
  type CompetencyCount,
  type PerformanceIndicators,
  type RecommendationStatus,
} from './apiTypes';
import { RECOMMENDATION_PRIORITY_LABELS } from './types';

const HIDDEN = 'Oculto por privacidade: há poucas avaliações neste filtro.';

const HEAD =
  'px-4 py-3 border-b border-border bg-brand-dark text-xs font-medium text-white uppercase tracking-wide';

const PRIORITY_BAR: Record<number, string> = {
  5: 'bg-danger',
  4: 'bg-warning',
  3: 'bg-info',
  2: 'bg-success',
  1: 'bg-ink-faint',
};

/** Cores das barras: cada linha usa uma diferente. */
const BAR_PALETTE = [
  'bg-info',
  'bg-success',
  'bg-warning',
  'bg-danger',
  'bg-primary',
  'bg-brand-dark',
];

interface RankedRow {
  key: string;
  label: string;
  count: number;
  /** texto secundário junto ao número (ex.: média) */
  note?: string;
  /** sufixo colado ao número (ex.: ×) */
  unit?: string;
  barClass?: string;
}

/** Lista com barra proporcional ao maior valor: lê-se de relance. */
function RankedBars({ rows }: { rows: RankedRow[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="space-y-3">
      {rows.map((r, idx) => (
        <li key={r.key}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
            <span className="min-w-0 truncate text-ink-muted">{r.label}</span>
            <span className="shrink-0 text-ink-muted">
              <CountUp value={String(r.count)} />
              {r.unit}
              {r.note && (
                <span className="ml-1.5 text-ink-muted">{r.note}</span>
              )}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-surface-sunken">
            <BarFill
              percent={(r.count / max) * 100}
              className={`h-full rounded-full ${r.barClass ?? BAR_PALETTE[idx % BAR_PALETTE.length]}`}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function CompetencyList({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: CompetencyCount[];
  empty: string;
}) {
  return (
    <Card className="overflow-hidden">
      <div className={HEAD}>{title}</div>
      <CardBody>
        {rows.length === 0 ? (
          <p className="text-xs text-ink-faint">{empty}</p>
        ) : (
          <RankedBars
            rows={rows.map((r) => ({
              key: r.competency,
              label: r.competency,
              count: r.count,
              note:
                r.avgScore !== null
                  ? `(média ${r.avgScore.toFixed(1)}/5)`
                  : undefined,
              unit: '×',
            }))}
          />
        )}
      </CardBody>
    </Card>
  );
}

/** Mosaico azul-marinho: número à esquerda, rótulo à direita; todos com a mesma altura. */
function StatTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex h-full min-h-[3.25rem] items-center gap-2.5 rounded-[12px] bg-brand-dark px-3 py-2 text-white shadow-[0_5px_12px_rgba(15,31,61,0.22)] transition-shadow duration-200 hover:z-10 hover:shadow-[0_14px_28px_rgba(15,31,61,0.35)]">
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
    <li className="grid grid-cols-[7.5rem_1fr_1.5rem] items-center gap-3 text-sm text-ink">
      <span>{label}</span>
      <div className="h-1.5 rounded-full bg-surface-sunken">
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
          rows={data.topStrengths}
          empty={
            data.restricted
              ? HIDDEN
              : 'Sem pontos fortes registados neste filtro.'
          }
        />
        <CompetencyList
          title="Áreas de melhoria mais recorrentes"
          rows={data.recurringImprovements}
          empty={
            data.restricted
              ? HIDDEN
              : 'Sem áreas de melhoria registadas neste filtro.'
          }
        />

        <Card className="overflow-hidden">
          <div className={HEAD}>Distribuição por classificação</div>
          <CardBody>
            {data.byRating.length === 0 ? (
              <p className="text-xs text-ink-faint">
                {data.restricted ? HIDDEN : 'Ainda sem classificações finais.'}
              </p>
            ) : (
              <RankedBars
                rows={data.byRating.map((r) => ({
                  key: r.label,
                  label: r.label,
                  count: r.count,
                }))}
              />
            )}
          </CardBody>
        </Card>

        <Card className="overflow-hidden">
          <div className={HEAD}>Recomendações</div>
          <CardBody className="space-y-5">
            <div>
              <p className="mb-2.5 text-sm font-bold text-ink">Resumo</p>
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
              <p className="mb-2.5 text-sm font-bold text-ink">Por estado</p>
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
              <p className="mb-2.5 text-sm font-bold text-ink">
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
          </CardBody>
        </Card>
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
