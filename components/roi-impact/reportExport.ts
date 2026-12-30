// components/roi-impact/reportExport.ts
// Converte o relatório que está no ecrã numa tabela (cabeçalhos + linhas) para
// o exportador partilhado (lib/tableExport: CSV, Excel e PDF).

import type { TableExportInput } from '@/lib/tableExport';
import { ANALYSIS_STATUS_LABELS, fmt$, INITIATIVE_TYPE_LABELS } from './utils';
import type {
  ExecutiveData,
  ImpactByIndicatorData,
  InsufficientDataReportData,
  LeadershipEngagementReportData,
  OnboardingRetentionReportData,
  RoiByDimensionData,
  RoiConsolidatedData,
  RoiEvolutionReportData,
  RoiReportKey,
  TopInitiativesReportData,
  TrainingPlansExecutionData,
} from './types';

export type ReportTable = Pick<TableExportInput, 'headers' | 'rows'>;

// Sinal de menos tipográfico: um "-" inicial seria tratado pelo exportador como
// fórmula do Excel e sairia com apóstrofo.
const pct = (v: number | null | undefined) =>
  v == null ? '—' : `${v < 0 ? '−' : ''}${Math.abs(v)}%`;

const money = (v: number | null | undefined) => (v == null ? '—' : fmt$(v));

const typeLabel = (v: string) =>
  INITIATIVE_TYPE_LABELS[v as keyof typeof INITIATIVE_TYPE_LABELS] ?? v;

export function buildReportTable(
  reportKey: RoiReportKey,
  data: unknown,
): ReportTable {
  switch (reportKey) {
    case 'roi-consolidated': {
      const d = data as RoiConsolidatedData;
      return {
        headers: ['Indicador', 'Valor'],
        rows: [
          ['Análises', d.totalAnalyses],
          ['Custo total', money(d.totalCost)],
          ['Benefício total', money(d.totalBenefit)],
          ['ROI médio', pct(d.avgRoi)],
          ...d.byStatus.map((s) => [
            `Estado: ${ANALYSIS_STATUS_LABELS[s.status] ?? s.status}`,
            s.count,
          ]),
        ],
      };
    }
    case 'roi-by-dimension': {
      const d = data as RoiByDimensionData;
      const groups = [
        ['Departamento', d.byDepartment],
        ['Unidade', d.byUnit],
        ['Tipo de iniciativa', d.byInitiativeType],
      ] as const;
      return {
        headers: ['Dimensão', 'Nome', 'ROI médio', 'Análises'],
        rows: groups.flatMap(([dimension, list]) =>
          list.map((r) => [
            dimension,
            typeLabel(String(r.key ?? '—')),
            pct(r.avgRoi),
            r.count,
          ]),
        ),
      };
    }
    case 'impact-by-indicator': {
      const d = data as ImpactByIndicatorData;
      return {
        headers: [
          'Indicador',
          'Categoria',
          'Registos',
          'Impacto atribuído médio',
          '% atribuição média',
        ],
        rows: d.indicators.map((r) => [
          r.indicatorName,
          r.category,
          r.records,
          r.avgAttributedImpact ?? '—',
          pct(r.avgAttributionPercent),
        ]),
      };
    }
    case 'training-cost-vs-budget':
    case 'budget-execution': {
      const d = data as TrainingPlansExecutionData;
      return {
        headers: ['Plano', 'Ano', 'Planeado', 'Realizado', 'Execução'],
        rows: [
          ...d.plans.map((p) => [
            p.name,
            p.year,
            money(p.plannedBudget),
            money(p.realizedBudget),
            pct(p.executionRatePercent),
          ]),
          [
            'Total',
            '',
            money(d.totalPlannedBudget),
            money(d.totalRealizedBudget),
            pct(d.overallExecutionRatePercent),
          ],
        ],
      };
    }
    case 'top-initiatives': {
      const d = data as TopInitiativesReportData;
      return {
        headers: ['Iniciativa', 'Tipo', 'ROI', 'Benefício'],
        rows: d.top.map((r) => [
          r.name,
          typeLabel(r.initiativeType),
          pct(r.roiPercent),
          money(r.computedBenefit),
        ]),
      };
    }
    case 'insufficient-data': {
      const d = data as InsufficientDataReportData;
      return {
        headers: ['Iniciativa', 'Departamento', 'Custo até agora'],
        rows: d.initiatives.map((r) => [
          r.name,
          r.department ?? '—',
          money(r.totalCostSoFar),
        ]),
      };
    }
    case 'roi-evolution': {
      const d = data as RoiEvolutionReportData;
      return {
        headers: [
          'Ano',
          'ROI médio',
          'Análises',
          'Benefício total',
          'Custo total',
        ],
        rows: d.years.map((r) => [
          r.year,
          pct(r.avgRoi),
          r.count,
          money(r.totalBenefit),
          money(r.totalCost),
        ]),
      };
    }
    case 'onboarding-retention': {
      const d = data as OnboardingRetentionReportData;
      const cohorts = [
        ['Onboarding concluído', d.completedCohort],
        ['Onboarding incompleto', d.incompleteCohort],
        ['Onboarding abandonado', d.abandonedCohort],
      ] as const;
      return {
        headers: ['Grupo', 'Retenção', 'Colaboradores'],
        rows: cohorts.map(([label, c]) => [
          label,
          pct(c.retentionRatePercent),
          c.count,
        ]),
      };
    }
    case 'leadership-engagement': {
      const d = data as LeadershipEngagementReportData;
      return {
        headers: [
          'Líder',
          'Progresso no programa',
          'Equipa',
          'Engajamento médio',
        ],
        rows: d.leaders.map((r) => [
          r.leaderName,
          pct(r.avgProgress),
          r.teamSize,
          r.avgEngagement ?? '—',
        ]),
      };
    }
    case 'executive-summary': {
      const d = data as ExecutiveData;
      const h = d.headline;
      const validated = (h?.validatedAnalyses ?? 0) > 0;
      return {
        headers: ['Indicador', 'Valor'],
        rows: [
          ['ROI global', validated ? pct(h?.overallRoi) : '—'],
          ['Benefício total', validated ? money(h?.totalBenefit) : '—'],
          ['Custo total', validated ? money(h?.totalCost) : '—'],
          ['Colaboradores impactados', h?.impactedEmployees ?? '—'],
          ...(h?.narrative ? [['Síntese', h.narrative]] : []),
          ...(d.topInsights ?? []).map((i) => ['Conclusão', i]),
        ],
      };
    }
    default:
      return { headers: [], rows: [] };
  }
}
