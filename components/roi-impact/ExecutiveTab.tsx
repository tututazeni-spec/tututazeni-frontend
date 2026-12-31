// components/roi-impact/ExecutiveTab.tsx
// Tab "Executivo": ROI hero, breakdown por domínio, alertas e
// insights automáticos. Extraído de app/(platform)/roi-impact/page.tsx.

'use client';

import { AlertCard } from '@/components/ui/AlertCard';
import { WalletStat } from './WalletStat';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import {
  CircleAlert,
  CircleCheck,
  Clock,
  GraduationCap,
  Info,
  Target,
  TrendingUp,
  TriangleAlert,
  UserCheck,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { DonutStatCard } from '@/components/ui/charts/DonutStatCard';
import {
  SpeedometerStatCard,
  TURNOVER_BANDS,
  TURNOVER_MAX,
} from '@/components/ui/charts/SpeedometerStatCard';
import { NavyStatCard, type NavyStatTone } from '@/components/ui/NavyStatCard';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { BarFill } from '@/components/ui/BarFill';
import {
  CONFIDENCE_LABELS,
  INITIATIVE_TYPE_LABELS,
  fmt$,
  ptInsight,
} from './utils';
import { RoiTotalCard } from './RoiTotalCard';
import { NavyPanel, NavyPanelRow } from './NavyPanel';
import type { ExecutiveData } from './types';

// Cor do ponto de confiança, na mesma paleta do estado do ROI Total.
const CONFIDENCE_DOT: Record<string, string> = {
  HIGH: '#34D399',
  MEDIUM: '#FBBF24',
  LOW: '#F87171',
};

// Uma cor por barra (só repete acima de 12 linhas).
const BAR_COLORS = [
  '#1F6FB8',
  '#D6963A',
  '#2F9E63',
  '#B3432E',
  '#6D28D9',
  '#0F766E',
  '#BE185D',
  '#0891B2',
  '#65A30D',
  '#EA580C',
  '#4F46E5',
  '#78716C',
];

function RoiBars({ rows }: { rows: { name: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-3 p-5">
      {rows.map((r, i) => (
        <li key={r.name} className="font-body text-sm text-black">
          <div className="mb-1 flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{r.name}</span>
            <span className="shrink-0 font-semibold">{r.value}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface-sunken">
            <BarFill
              className="h-full rounded-full"
              percent={(r.value / max) * 100}
              color={BAR_COLORS[i % BAR_COLORS.length]}
              delay={i * 0.05}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ExecutiveTab() {
  const { data, isLoading: loading } = useApiQuery<ExecutiveData>(
    queryKeys.roiImpact.executive(),
    '/roi-impact/executive',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );
  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="grid grid-cols-2 gap-4 md:grid-cols-4"
        itemClassName="h-24 rounded-card bg-surface-sunken"
      />
    );

  const h = data?.headline ?? {};
  const d = data?.domains ?? {};

  const cards: {
    label: string;
    value: string;
    sub?: string;
    icon: LucideIcon;
    tone: NavyStatTone;
    /** Cards com gráfico próprio em vez do NavyStatCard. */
    chart?: 'donut' | 'speedometer' | 'wallet';
    /** Imagem da carteira (chart 'wallet'). */
    image?: string;
    rate?: number;
  }[] = [
    {
      label: 'Aprendizagem',
      value: `${d.learning?.roi ?? 0}%`,
      sub: `${fmt$(d.learning?.cost ?? 0)} investido · ${d.learning?.completions ?? 0} conclusões`,
      icon: GraduationCap,
      tone: 'blue',
      chart: 'donut',
      rate: d.learning?.roi ?? 0,
    },
    {
      label: 'Retenção',
      value: fmt$(d.retention?.savedValue ?? 0),
      sub: `Valor poupado: ${fmt$(d.retention?.savedValue ?? 0)}`,
      icon: UserCheck,
      tone: 'green',
      chart: 'speedometer',
      rate: d.retention?.turnoverRate ?? 0,
    },
    {
      label: 'Performance',
      value:
        d.performance?.lift == null
          ? '–'
          : `${d.performance.lift > 0 ? '+' : ''}${d.performance.lift} pts`,
      sub:
        d.performance?.lift == null
          ? 'Sem dados comparativos'
          : d.performance.compared === 1
            ? '1 colaborador comparado entre ciclos'
            : `${d.performance.compared} colaboradores comparados entre ciclos`,
      icon: TrendingUp,
      tone: 'orange',
    },
    {
      label: 'Custo por colaborador formado',
      value: h.costPerLearner != null ? fmt$(h.costPerLearner) : '—',
      icon: Wallet,
      tone: 'blue',
      chart: 'wallet',
      image: '/images/carteira-vermelha.png',
    },
    {
      label: 'Custo por hora de formação',
      value: h.costPerHour != null ? fmt$(h.costPerHour) : '—',
      icon: Clock,
      tone: 'blue',
      chart: 'wallet',
      image: '/images/carteira-vermelha.png',
    },
    {
      label: 'Colaboradores impactados',
      value: String(h.impactedEmployees ?? 0),
      icon: Users,
      tone: 'green',
    },
    {
      label: 'Iniciativas em medição',
      value: String(h.activeMeasuring ?? 0),
      icon: Target,
      tone: 'orange',
    },
    {
      label: 'Iniciativas com ROI positivo',
      value: String(h.positiveRoiInitiatives ?? 0),
      icon: CircleCheck,
      tone: 'green',
    },
    {
      label: 'Iniciativas com ROI negativo/indeterminado',
      value: String(h.negativeOrIndeterminateInitiatives ?? 0),
      icon: CircleAlert,
      tone: 'red',
    },
  ];

  return (
    <div className="space-y-6">
      {(data?.alerts ?? []).length > 0 && (
        <div className="space-y-2">
          {(data?.alerts ?? []).map((a, i) => (
            <AlertCard
              key={i}
              compact
              variant={a.severity === 'HIGH' ? 'danger' : 'warning'}
              title={a.severity === 'HIGH' ? 'Alerta crítico' : 'Atenção'}
              message={ptInsight(a.message)}
            />
          ))}
        </div>
      )}

      <RoiTotalCard
        roi={h.overallRoi ?? 0}
        totalBenefit={h.totalBenefit ?? 0}
        totalCost={h.totalCost ?? 0}
        validatedAnalyses={h.validatedAnalyses ?? 0}
        narrative={h.narrative}
      />

      {/* 9 cards de visão geral: 3 domínios + custos/colaboradores/iniciativas */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) =>
          c.chart === 'donut' ? (
            <DonutStatCard
              spin
              key={c.label}
              label={c.label}
              value={c.rate ?? 0}
              sub={c.sub}
            />
          ) : c.chart === 'speedometer' ? (
            <SpeedometerStatCard
              key={c.label}
              label="Taxa de Rotatividade"
              value={c.rate ?? 0}
              max={TURNOVER_MAX}
              bands={TURNOVER_BANDS}
              display={`${c.rate ?? 0}%`}
              caption={c.sub}
            />
          ) : c.chart === 'wallet' ? (
            // Carteira solta, sem caixa à volta.
            <div key={c.label} className="flex items-center justify-center p-4">
              <WalletStat
                zoom
                tight
                plainValue
                image={c.image}
                money="bills"
                tone="blue"
                label={c.label}
                value={c.value}
              />
            </div>
          ) : (
            <NavyStatCard
              key={c.label}
              tone={c.tone}
              icon={c.icon}
              label={c.label}
              value={c.value}
              sub={c.sub}
            />
          ),
        )}
      </div>

      {/* ROI por tipo de iniciativa / departamento */}
      {((data?.byInitiativeType?.length ?? 0) > 0 ||
        (data?.byDepartment?.length ?? 0) > 0) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(data?.byInitiativeType?.length ?? 0) > 0 && (
            <Card>
              <div className="rounded-t-card bg-brand-dark px-5 py-3">
                <h4 className="font-display text-sm font-semibold text-white">
                  ROI por tipo de iniciativa
                </h4>
              </div>
              <RoiBars
                rows={data!.byInitiativeType!.map((b) => ({
                  name: INITIATIVE_TYPE_LABELS[String(b.key)] ?? String(b.key),
                  value: b.avgRoi,
                }))}
              />
            </Card>
          )}
          {(data?.byDepartment?.length ?? 0) > 0 && (
            <Card>
              <div className="rounded-t-card bg-brand-dark px-5 py-3">
                <h4 className="font-display text-sm font-semibold text-white">
                  ROI por departamento
                </h4>
              </div>
              <RoiBars
                rows={data!.byDepartment!.map((b) => ({
                  name: `Departamento #${String(b.key)}`,
                  value: b.avgRoi,
                }))}
              />
            </Card>
          )}
        </div>
      )}

      {/* Top 10 iniciativas com maior impacto */}
      {(data?.topInitiatives?.length ?? 0) > 0 && (
        <Card className="overflow-hidden rounded-[24px] border-brand-line bg-white shadow-[0_8px_24px_rgba(21,47,89,0.10)]">
          <div className="pointer-events-none cursor-default select-none bg-brand-dark px-5 py-3">
            <h4 className="font-display text-sm font-semibold text-white">
              Top iniciativas com maior impacto
            </h4>
          </div>
          <div className="divide-y divide-brand-line">
            {data!.topInitiatives!.map((t, i) => (
              <div
                key={t.id}
                className="flex items-center gap-3 bg-white px-5 py-3.5"
              >
                <span className="w-6 text-right font-body text-xs font-bold text-brand-muted">
                  #{i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-body text-[15px] font-semibold text-brand">
                    {t.name}
                  </p>
                  <p className="font-body text-xs text-brand-muted">
                    {t.initiative ?? '—'}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-body text-[15px] font-bold text-brand">
                    {t.roiPercent != null ? `${t.roiPercent}%` : '—'}
                  </p>
                  <p className="font-body text-xs text-brand-muted">
                    {t.computedBenefit != null ? fmt$(t.computedBenefit) : '—'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Top insights */}
      {(data?.topInsights ?? []).length > 0 && (
        <NavyPanel
          title="Principais conclusões automáticas"
          aside={
            data?.confidence && CONFIDENCE_LABELS[data.confidence] ? (
              <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 font-body text-xs font-semibold">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor:
                      CONFIDENCE_DOT[data.confidence] ?? '#9CA3AF',
                  }}
                />
                {CONFIDENCE_LABELS[data.confidence]}
              </span>
            ) : undefined
          }
        >
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {(data?.topInsights ?? []).slice(0, 4).map((ins, i) => {
              const warn = ins.includes('⚠');
              return (
                <NavyPanelRow
                  key={i}
                  animated
                  icon={warn ? TriangleAlert : Info}
                  iconClassName={
                    warn ? 'text-[#FBBF24]' : 'text-on-brand-accent'
                  }
                >
                  {ptInsight(ins).replace(/⚠️?\s*/g, '')}
                </NavyPanelRow>
              );
            })}
          </ul>
        </NavyPanel>
      )}
    </div>
  );
}
