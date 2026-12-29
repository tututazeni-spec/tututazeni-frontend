// components/executive-reports/sortColumns.ts
// Colunas por que se pode ordenar um relatório personalizado, por módulo.
// As chaves têm de ser as de executive-reports.builder.service.ts (backend):
// uma chave desconhecida é ignorada na ordenação.

type Column = [key: string, label: string];

export interface SortColumnOption {
  key: string;
  label: string;
}

const METRIC: Column[] = [
  ['indicator', 'Indicador'],
  ['value', 'Valor'],
  ['detail', 'Detalhe'],
];

const COLUMNS: Record<string, Column[]> = {
  kpis: [
    ['indicator', 'Indicador'],
    ['value', 'Valor'],
    ['unit', 'Unidade'],
    ['previous', 'Período anterior'],
    ['change', 'Variação'],
    ['target', 'Meta'],
    ['state', 'Estado'],
    ['source', 'Origem'],
  ],
  goals: [
    ['indicator', 'Indicador'],
    ['actual', 'Realizado'],
    ['target', 'Meta'],
    ['deviation', 'Desvio'],
  ],
  workforce: [
    ['dimension', 'Dimensão'],
    ['category', 'Categoria'],
    ['total', 'Colaboradores'],
  ],
  movements: METRIC,
  training: METRIC,
  performance: METRIC,
  competencies: METRIC,
  pdi: METRIC,
  onboarding: METRIC,
  leave: METRIC,
  processes: METRIC,
  compliance: METRIC,
  attendance: [
    ['scope', 'Âmbito'],
    ['presence', 'Presença (%)'],
    ['absenteeism', 'Absentismo (%)'],
  ],
  costs: [
    ['period', 'Mês'],
    ['employees', 'Colaboradores'],
    ['gross', 'Salário bruto'],
    ['net', 'Salário líquido'],
    ['employerCost', 'Custo total do empregador'],
  ],
  departments: [
    ['department', 'Departamento'],
    ['headcount', 'Colaboradores'],
    ['performance', 'Desempenho (%)'],
    ['training', 'Formação (%)'],
    ['absenteeism', 'Absentismo (%)'],
    ['turnover', 'Rotatividade (%)'],
    ['overduePdi', 'Acções PDI atrasadas'],
  ],
  integrations: [
    ['name', 'Integração'],
    ['status', 'Estado'],
    ['lastSync', 'Última sincronização'],
    ['lastResult', 'Resultado'],
    ['error', 'Erro'],
  ],
  alerts: [
    ['severity', 'Gravidade'],
    ['title', 'Alerta'],
    ['source', 'Origem'],
    ['owner', 'Responsável'],
    ['dueDate', 'Prazo'],
    ['status', 'Estado'],
  ],
};

/**
 * Colunas dos módulos seleccionados, sem repetições. Quando duas colunas têm o
 * mesmo nome (ex.: «Colaboradores»), acrescenta o módulo para as distinguir.
 */
export function sortColumnOptions(
  selected: string[],
  titles: Record<string, string>,
): SortColumnOption[] {
  const found = new Map<string, { label: string; section: string }>();
  for (const section of selected) {
    for (const [key, label] of COLUMNS[section] ?? []) {
      if (!found.has(key)) found.set(key, { label, section });
    }
  }
  const all = [...found.values()];
  return [...found].map(([key, { label, section }]) => ({
    key,
    label:
      all.filter((c) => c.label === label).length > 1
        ? `${label} (${titles[section] ?? section})`
        : label,
  }));
}
