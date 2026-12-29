// components/executive-reports/tabExport.ts
// Dados que o botão «Exportar» descarrega em cada separador: os mesmos
// endpoints e filtros do ecrã (o backend revalida as permissões em cada
// pedido), achatados numa tabela para lib/tableExport.

import { formatAmount } from '@/lib/format';
import { availableMetrics, formatMetric } from './departmentMetrics';
import { apiClient } from '@/lib/apiClient';
import type { TableExportInput } from '@/lib/tableExport';
import { STATUS_CFG, TYPE_CFG } from './constants';
import type {
  DepartmentChartsResponse,
  DepartmentRow,
  DomainResponse,
  ExecutiveFilters,
  ExecutiveKpi,
  ExecutiveKpisResponse,
  ExecutiveOverview,
  ExecutiveTabId,
  GoalChartsResponse,
  RiskChartsResponse,
} from './dashboardTypes';
import { filtersToParams } from './filtersToParams';
import {
  CONTRACT_LABEL,
  STATE_LABEL,
  formatKpiValue,
  moduleLabel,
} from './kpiFormat';
import type {
  AlertsResponse,
  ArchiveResponse,
  BuilderSectionOption,
  ReportSchedule,
  ReportSection,
  TemplateOption,
} from './reportTypes';
import type { Report } from './types';

type Cell = string | number | null | undefined;

export interface ExportBlock {
  title: string;
  columns: string[];
  rows: Cell[][];
}

const DOMAIN_PATH: Partial<Record<ExecutiveTabId, string>> = {
  hr: 'workforce',
  training: 'training',
  performance: 'performance',
  attendance: 'attendance',
  projects: 'projects',
  costs: 'costs',
};

/** Junta vários quadros numa só tabela: coluna «Secção» + união das colunas. */
export function mergeBlocks(
  blocks: ExportBlock[],
): Pick<TableExportInput, 'headers' | 'rows' | 'sections'> {
  const filled = blocks.filter((b) => b.rows.length > 0);
  const columns = [...new Set(filled.flatMap((b) => b.columns))];
  return {
    sections: filled.map((b) => ({
      title: b.title,
      headers: b.columns,
      rows: b.rows,
    })),
    headers: ['Secção', ...columns],
    rows: filled.flatMap((b) =>
      b.rows.map((row) => [
        b.title,
        ...columns.map((c) => row[b.columns.indexOf(c)]),
      ]),
    ),
  };
}

const kpiBlock = (kpis: ExecutiveKpi[]): ExportBlock => ({
  title: 'Indicadores',
  columns: [
    'Indicador',
    'Resultado',
    'Comparação',
    'Variação',
    'Meta',
    'Desvio',
    'Estado',
    'Fórmula',
    'Origem',
  ],
  rows: kpis.map((k) => [
    k.name,
    formatKpiValue(k.value, k.unit),
    formatKpiValue(k.previousValue, k.unit),
    k.change,
    formatKpiValue(k.target, k.unit),
    k.deviation,
    STATE_LABEL[k.state],
    k.formula,
    k.sourceModules.map(moduleLabel).join(', '),
  ]),
});

const sectionBlock = (s: ReportSection): ExportBlock => ({
  title: s.title,
  columns: s.columns.map((c) => c.label),
  rows: s.rows.map((r) => s.columns.map((c) => r[c.key])),
});

const pairs = (title: string, rows: [string, Cell][]): ExportBlock => ({
  title,
  columns: ['Indicador', 'Resultado'],
  rows,
});

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('pt-PT') : null;

async function overviewBlocks(
  params: Record<string, string | number>,
): Promise<ExportBlock[]> {
  const d = await apiClient.get<ExecutiveOverview>(
    '/executive-reports/overview',
    { params },
  );
  return [
    kpiBlock(d.kpis),
    pairs('Resumo', [
      ['Colaboradores', d.workforce.total],
      ['Admissões', d.workforce.hires],
      ['Saídas', d.workforce.exits],
      ['Saldo líquido', d.workforce.netBalance],
      ['Rotatividade (12 meses)', d.workforce.turnoverLast12Months],
      ['Inscrições elegíveis', d.training.enrollmentsEligible],
      ['Inscrições concluídas', d.training.enrollmentsCompleted],
      ['Participantes em formação', d.training.participants],
      ['Horas de formação', d.training.hours],
      ['Avaliações concluídas (%)', d.performance.completionPct],
      ['Competências avaliadas (%)', d.competencies.evaluatedPct],
      ['Lacunas de competências', d.competencies.gapsIdentified],
      ['Licenças pendentes', d.leave.pending],
      ['Licenças em curso', d.leave.inCourse],
      ['Onboarding em curso', d.onboarding.inProgress],
      ['Onboarding concluído', d.onboarding.completed],
      ['PDIs activos', d.development.activePlans],
      ['Formações obrigatórias em atraso', d.pending.overdueMandatoryTraining],
      ['Acções de PDI atrasadas', d.pending.overdueActions],
      ['Pedidos de licença por aprovar', d.pending.pendingLeaveApprovals],
    ]),
    pairs(
      'Colaboradores por departamento',
      d.workforce.byDepartment.map((r) => [r.label, r.value]),
    ),
    pairs(
      'Tipo de vínculo',
      d.workforce.byContractType.map((r) => [
        CONTRACT_LABEL[r.label] ?? r.label,
        r.value,
      ]),
    ),
  ];
}

async function strategicBlocks(
  params: Record<string, string | number>,
): Promise<ExportBlock[]> {
  const [kpis, goals] = await Promise.all([
    apiClient.get<ExecutiveKpisResponse>('/executive-reports/kpis', {
      params,
    }),
    apiClient.get<GoalChartsResponse>('/executive-reports/charts/goals', {
      params,
    }),
  ]);
  return [
    kpiBlock(kpis.kpis),
    {
      title: 'Execução de planos',
      columns: ['Indicador', 'Resultado', 'Concluídos', 'Total'],
      rows: goals.execution.map((e) => [
        e.label,
        formatKpiValue(e.pct, '%'),
        e.done,
        e.total,
      ]),
    },
  ];
}

/** O cartão de detalhe do ecrã: um indicador por linha, para caber na folha. */
function departmentDetailBlocks(
  department: DepartmentRow,
  d: DepartmentChartsResponse,
): ExportBlock[] {
  const targets: Partial<Record<keyof DepartmentRow, number | null>> =
    d.targets;
  const i = d.composition.categories.indexOf(department.name);
  return [
    {
      title: department.name,
      columns: ['Indicador', 'Resultado', 'Meta'],
      rows: availableMetrics([department]).map((m) => {
        const value = department[m.key];
        const target = targets[m.key];
        return [
          m.label,
          value == null ? 'Sem dados' : formatMetric(value, m.unit),
          target == null ? '—' : formatMetric(target, m.unit),
        ];
      }),
    },
    {
      title: 'Composição por tipo de vínculo',
      columns: ['Tipo de vínculo', 'Colaboradores'],
      rows:
        i < 0
          ? []
          : d.composition.series.map((s) => [
              CONTRACT_LABEL[s.key] ?? s.key,
              s.values[i],
            ]),
    },
  ];
}

async function departmentBlocks(
  params: Record<string, string | number>,
): Promise<ExportBlock[]> {
  const d = await apiClient.get<DepartmentChartsResponse>(
    '/executive-reports/charts/departments',
    { params },
  );
  const selected = d.departments.find((r) => r.id === params.departmentId);
  if (selected) return departmentDetailBlocks(selected, d);
  const metrics = availableMetrics(d.departments);
  return [
    // Em blocos, para o PDF continuar legível.
    ...Array.from({ length: Math.ceil(metrics.length / 8) }, (_, i) => {
      const chunk = metrics.slice(i * 8, i * 8 + 8);
      return {
        title: `Comparação entre departamentos (${i + 1})`,
        columns: ['Departamento', ...chunk.map((m) => m.label)],
        rows: d.departments.map((r) => [
          r.name,
          ...chunk.map((m) => {
            const v = r[m.key] ?? null;
            return m.unit === 'money' && v !== null ? formatAmount(v) : v;
          }),
        ]),
      };
    }),
    {
      title: 'Composição por tipo de vínculo',
      columns: [
        'Departamento',
        ...d.composition.series.map((s) => CONTRACT_LABEL[s.key] ?? s.key),
      ],
      rows: d.composition.categories.map((name, i) => [
        name,
        ...d.composition.series.map((s) => s.values[i]),
      ]),
    },
  ];
}

async function riskBlocks(
  params: Record<string, string | number>,
): Promise<ExportBlock[]> {
  const [risks, alerts] = await Promise.all([
    apiClient.get<RiskChartsResponse>('/executive-reports/charts/risks', {
      params,
    }),
    apiClient.get<AlertsResponse>('/executive-reports/alerts', {
      params: { limit: 100 },
    }),
  ]);
  const columns = Object.keys(
    risks.criteria,
  ) as (keyof typeof risks.criteria)[];
  const exceptions = [
    ['Acções de PDI em atraso', risks.exceptions.overduePdiActions],
    [
      'Formações obrigatórias em atraso',
      risks.exceptions.overdueMandatoryTraining,
    ],
    ['Licenças por aprovar há muito', risks.exceptions.staleLeaveApprovals],
  ] as const;
  return [
    {
      title: 'Alertas',
      columns: ['Título', 'Descrição', 'Responsável', 'Prazo', 'Detectado'],
      rows: alerts.data.map((a) => [
        a.title,
        a.description,
        a.owner?.fullName,
        when(a.dueDate),
        when(a.detectedAt),
      ]),
    },
    {
      title: 'Mapa de riscos',
      columns: [
        'Departamento',
        'Colaboradores',
        ...columns.map((c) => risks.criteria[c].label),
      ],
      rows: risks.heatmap.map((h) => [
        h.name,
        h.headcount,
        ...columns.map((c) => h.cells[c].value),
      ]),
    },
    ...exceptions.map(([title, items]) => ({
      title,
      columns: [
        'Título',
        'Responsável',
        'Departamento',
        'Prazo',
        'Dias em atraso',
      ],
      rows: items.map((e) => [
        e.title,
        e.person,
        e.department,
        when(e.dueDate),
        e.daysOverdue,
      ]),
    })),
  ];
}

async function customBlocks(): Promise<ExportBlock[]> {
  const [templates, catalog] = await Promise.all([
    apiClient.get<TemplateOption[]>('/executive-reports/report-templates'),
    apiClient.get<BuilderSectionOption[]>('/executive-reports/builder/catalog'),
  ]);
  return [
    {
      title: 'Modelos',
      columns: ['Nome', 'Descrição', 'Versão'],
      rows: templates.map((t) => [t.name, t.description, t.version]),
    },
    {
      title: 'Secções disponíveis',
      columns: ['Nome', 'Origem'],
      rows: catalog.map((s) => [
        s.title,
        s.sourceModules.map(moduleLabel).join(', '),
      ]),
    },
  ];
}

async function scheduleBlocks(): Promise<ExportBlock[]> {
  const list = await apiClient.get<ReportSchedule[]>(
    '/executive-reports/schedules',
  );
  const frequency = {
    WEEKLY: 'Semanal',
    MONTHLY: 'Mensal',
    QUARTERLY: 'Trimestral',
    ANNUAL: 'Anual',
  };
  return [
    {
      title: 'Agendamentos',
      columns: [
        'Nome',
        'Frequência',
        'Hora',
        'Formato',
        'Activo',
        'Próxima execução',
        'Última execução',
        'Criado por',
      ],
      rows: list.map((s) => [
        s.name,
        frequency[s.frequency],
        `${s.hour}h`,
        s.format,
        s.active ? 'Sim' : 'Não',
        when(s.nextRunAt),
        when(s.lastRunAt),
        s.createdBy.fullName,
      ]),
    },
  ];
}

async function archiveRows() {
  const d = await apiClient.get<ArchiveResponse>('/executive-reports/archive', {
    params: { limit: 100 },
  });
  return d.data;
}

async function reportListBlocks(): Promise<ExportBlock[]> {
  const [list, archive] = await Promise.all([
    apiClient.get<{ data: Report[] }>('/executive-reports', {
      params: { limit: 100 },
    }),
    // O arquivo só é visível a alguns perfis: sem acesso, fica de fora.
    archiveRows().catch((): ArchiveResponse['data'] => []),
  ]);
  return [
    {
      title: 'Relatórios',
      columns: ['Título', 'Tipo', 'Estado', 'Período', 'Gerado por', 'Criado'],
      rows: list.data.map((r) => [
        r.title,
        TYPE_CFG[r.type]?.label ?? r.type,
        STATUS_CFG[r.status]?.label ?? r.status,
        r.period,
        r.generatedBy.fullName,
        when(r.createdAt),
      ]),
    },
    {
      title: 'Arquivo e versões',
      columns: ['Título', 'Período', 'Gerado por', 'Criado', 'Consultas'],
      rows: archive.map((r) => [
        r.title,
        r.period,
        r.generatedBy.fullName,
        when(r.createdAt),
        r._count.accessLogs,
      ]),
    },
  ];
}

export async function loadTabBlocks(
  tab: ExecutiveTabId,
  filters: ExecutiveFilters,
): Promise<ExportBlock[]> {
  const params = filtersToParams(filters);
  const domain = DOMAIN_PATH[tab];
  if (domain) {
    const d = await apiClient.get<DomainResponse>(
      `/executive-reports/${domain}`,
      { params },
    );
    return [kpiBlock(d.kpis), ...d.sections.map(sectionBlock)];
  }
  switch (tab) {
    case 'overview':
      return overviewBlocks(params);
    case 'strategic':
      return strategicBlocks(params);
    case 'departments':
      return departmentBlocks(params);
    case 'risks':
      return riskBlocks(params);
    case 'custom':
      return customBlocks();
    case 'scheduled':
      return scheduleBlocks();
    case 'history':
      return reportListBlocks();
    default:
      return [];
  }
}
