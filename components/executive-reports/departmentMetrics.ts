// components/executive-reports/departmentMetrics.ts
// Comparações disponíveis entre departamentos (ecrã e exportação do separador).

import { formatAmount } from '@/lib/format';
import type { DepartmentRow } from './dashboardTypes';

type Direction = 'HIGHER_IS_BETTER' | 'LOWER_IS_BETTER';

export interface DepartmentMetric {
  key: Exclude<keyof DepartmentRow, 'id' | 'name'>;
  label: string;
  /** Sufixo do valor; `money` usa o formato de montantes. */
  unit: '' | '%' | ' h' | ' dias' | ' anos' | ' /5' | 'money';
  direction?: Direction;
}

const HIGH: Direction = 'HIGHER_IS_BETTER';
const LOW: Direction = 'LOWER_IS_BETTER';

const m = (
  key: DepartmentMetric['key'],
  label: string,
  unit: DepartmentMetric['unit'] = '',
  direction?: Direction,
): DepartmentMetric => ({ key, label, unit, direction });

export const DEPARTMENT_METRICS: DepartmentMetric[] = [
  m('headcount', 'Colaboradores'),
  m('hires', 'Admissões no período'),
  m('exits', 'Saídas no período', '', LOW),
  m('turnover', 'Rotatividade', '%', LOW),
  m('seniorityYears', 'Antiguidade média', ' anos'),
  m('absenteeism', 'Absentismo', '%', LOW),
  m('lateHours', 'Atrasos por colaborador', ' h', LOW),
  m('overtimeHours', 'Horas extra por colaborador', ' h'),
  m('leaveDays', 'Dias de licença por colaborador', ' dias'),
  m('pendingLeave', 'Pedidos de licença pendentes', '', LOW),
  m('trainingCompletion', 'Formação — taxa de conclusão', '%', HIGH),
  m('trainingParticipation', 'Formação — participação', '%', HIGH),
  m('trainingHours', 'Formação — horas por colaborador', ' h', HIGH),
  m('overdueMandatory', 'Formações obrigatórias em atraso', '', LOW),
  m('certificates', 'Certificados emitidos', '', HIGH),
  m('performance', 'Desempenho — progresso médio das metas', '%', HIGH),
  m('reviewCompletion', 'Avaliações de desempenho concluídas', '%', HIGH),
  m('reviewScore', 'Desempenho — pontuação média', ' /5', HIGH),
  m('competencyCoverage', 'Competências — colaboradores avaliados', '%', HIGH),
  m('competencyGaps', 'Competências — colaboradores com lacunas', '%', LOW),
  m('pdiCoverage', 'PDI — colaboradores com plano ativo', '%', HIGH),
  m('overduePdi', 'PDI — ações em atraso', '', LOW),
  m('onboardingInProgress', 'Integrações em curso'),
  m('incidents', 'Incidentes de saúde e segurança', '', LOW),
  m('avgCost', 'Custo médio por colaborador no período', 'money'),
];

/** Sem acesso a dados salariais o servidor não envia o custo: não se oferece. */
export const availableMetrics = (rows: DepartmentRow[]): DepartmentMetric[] =>
  DEPARTMENT_METRICS.filter((d) => rows.some((r) => r[d.key] !== undefined));

export function formatMetric(value: number, unit: DepartmentMetric['unit']) {
  if (unit === 'money') return formatAmount(value);
  return `${value.toLocaleString('pt-PT')}${unit}`;
}
