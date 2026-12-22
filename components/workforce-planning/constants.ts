// components/workforce-planning/constants.ts
// Navegação, perfis e rótulos (PT) do módulo 12. Os perfis espelham
// src/workforce-planning/wfp.constants.ts — comparar sempre antes de alargar.

import {
  BarChart3,
  Briefcase,
  Calculator,
  Crown,
  GitCompare,
  Gauge,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import {
  ADMIN_ROLES,
  EVAL_CYCLE_DELETE_ROLES,
  MGMT_ROLES,
  type Role,
} from '@/lib/roles';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  BudgetCategory,
  GapStatus,
  HeadcountGroupBy,
  MetricKind,
  NeedAlternative,
  NeedReason,
  NeedStatus,
  ScenarioStatus,
  ScenarioType,
  SkillStrategy,
  SkillTrend,
  SuggestionKind,
  WfpForecastMethod,
  WfpHorizon,
  WfpPeriodicity,
  WfpPriority,
  WfpTabId,
  WfpVersionStatus,
} from './types';

/** WFP_READ_ROLES (backend). */
export const WFP_READ_ROLES: readonly Role[] = [
  'ADMIN',
  'RH',
  'DIRECTOR',
  'AUDITOR',
  'GESTOR',
  'LIDER',
];
/** WFP_MANAGE_ROLES (backend): planeamento e configuração. */
export const WFP_MANAGE_ROLES: readonly Role[] = ADMIN_ROLES;
/** WFP_PROPOSE_ROLES (backend): propor necessidades e requisitos. */
export const WFP_PROPOSE_ROLES: readonly Role[] = MGMT_ROLES;
/** WFP_APPROVE_ROLES (backend): direção aprova. */
export const WFP_APPROVE_ROLES: readonly Role[] = EVAL_CYCLE_DELETE_ROLES;
/** WFP_BUDGET_ROLES (backend): custos de pessoal são confidenciais. */
export const WFP_BUDGET_ROLES: readonly Role[] = [
  'ADMIN',
  'RH',
  'DIRECTOR',
  'AUDITOR',
];
/** WFP_SCENARIO_ROLES (backend). */
export const WFP_SCENARIO_ROLES: readonly Role[] = ['ADMIN', 'RH', 'DIRECTOR'];

export interface WfpTab extends PillTabItem {
  id: WfpTabId;
  roles: readonly Role[];
}

export const TABS: WfpTab[] = [
  {
    id: 'forecast',
    label: 'Planeamento de efetivos',
    hint: 'Previsão de colaboradores',
    icon: TrendingUp,
    roles: WFP_READ_ROLES,
  },
  {
    id: 'headcount',
    label: 'Gestão de headcount',
    hint: 'Controlo do número de pessoas',
    icon: Users,
    roles: WFP_READ_ROLES,
  },
  {
    id: 'needs',
    label: 'Necessidades',
    hint: 'Contratações futuras',
    icon: Briefcase,
    roles: WFP_READ_ROLES,
  },
  {
    id: 'skills',
    label: 'Competências',
    hint: 'Competências necessárias',
    icon: Target,
    roles: WFP_READ_ROLES,
  },
  {
    id: 'gaps',
    label: 'Lacunas',
    hint: 'Existentes vs. necessárias',
    icon: BarChart3,
    roles: WFP_READ_ROLES,
  },
  {
    id: 'budget',
    label: 'Orçamento de RH',
    hint: 'Custos com pessoal',
    icon: Calculator,
    roles: WFP_BUDGET_ROLES,
  },
  {
    id: 'succession',
    label: 'Sucessão',
    hint: 'Funções futuras',
    icon: Crown,
    roles: WFP_READ_ROLES,
  },
  {
    id: 'scenarios',
    label: 'Cenários',
    hint: 'Expansão, redução, reorganização',
    icon: GitCompare,
    roles: WFP_SCENARIO_ROLES,
  },
  {
    id: 'productivity',
    label: 'Produtividade',
    hint: 'Pessoas vs. resultados',
    icon: Gauge,
    roles: WFP_READ_ROLES,
  },
];

export const TAB_ICON: Record<WfpTabId, LucideIcon> = Object.fromEntries(
  TABS.map((t) => [t.id, t.icon as LucideIcon]),
) as Record<WfpTabId, LucideIcon>;

// ─── Estados e rótulos ───────────────────────────────────────────────────

const OK = 'bg-success-subtle text-success-ink';
const WARN = 'bg-warning-subtle text-warning-ink';
const BAD = 'bg-danger-subtle text-danger-ink';
const INFO = 'bg-info-subtle text-info-ink';
const NEUTRAL = 'bg-surface-sunken text-ink-muted';

export const VERSION_STATUS: StatusBadgeMap<WfpVersionStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  IN_REVIEW: { label: 'Em revisão', cls: WARN },
  VALIDATED: { label: 'Validado', cls: INFO },
  APPROVED: { label: 'Aprovado', cls: OK },
  ACTIVE: { label: 'Vigente', cls: OK },
  ARCHIVED: { label: 'Arquivado', cls: NEUTRAL },
  REJECTED: { label: 'Rejeitado', cls: BAD },
};

export const NEED_STATUS: StatusBadgeMap<NeedStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  PROPOSED: { label: 'Proposta', cls: INFO },
  IN_REVIEW: { label: 'Em revisão', cls: WARN },
  APPROVED: { label: 'Aprovada', cls: OK },
  CONVERTED: { label: 'Convertida em vaga', cls: OK },
  REJECTED: { label: 'Rejeitada', cls: BAD },
  CANCELLED: { label: 'Cancelada', cls: NEUTRAL },
};

export const SCENARIO_STATUS: StatusBadgeMap<ScenarioStatus> = {
  DRAFT: { label: 'Rascunho', cls: NEUTRAL },
  COMPUTING: { label: 'A calcular…', cls: WARN },
  COMPUTED: { label: 'Calculado', cls: INFO },
  CHOSEN: { label: 'Escolhido', cls: OK },
  PROMOTED: { label: 'Promovido a plano', cls: OK },
  ARCHIVED: { label: 'Arquivado', cls: NEUTRAL },
};

export const PRIORITY: StatusBadgeMap<WfpPriority> = {
  LOW: { label: 'Baixa', cls: NEUTRAL },
  MEDIUM: { label: 'Média', cls: INFO },
  HIGH: { label: 'Alta', cls: WARN },
  CRITICAL: { label: 'Crítica', cls: BAD },
};

export const GAP_STATUS: StatusBadgeMap<GapStatus> = {
  OPEN: { label: 'Aberta', cls: WARN },
  IN_PROGRESS: { label: 'Em curso', cls: INFO },
  CLOSED: { label: 'Fechada', cls: OK },
  DISCARDED: { label: 'Dispensada', cls: NEUTRAL },
};

export const HORIZON: Record<WfpHorizon, string> = {
  ANNUAL: 'Anual',
  THREE_YEARS: '3 anos',
  FIVE_YEARS: '5 anos',
};

export const PERIODICITY: Record<WfpPeriodicity, string> = {
  MONTHLY: 'Mensal',
  QUARTERLY: 'Trimestral',
  ANNUAL: 'Anual',
};

export const METHOD: Record<WfpForecastMethod, string> = {
  MANUAL: 'Manual',
  RATIO: 'Por rácios',
  TREND: 'Por tendência histórica',
  COMBINED: 'Combinado',
};

export const NEED_REASON: Record<NeedReason, string> = {
  REPLACEMENT: 'Substituição',
  GROWTH: 'Crescimento',
  NEW_SKILL: 'Nova competência',
  PROJECT: 'Projeto',
};

export const NEED_ALTERNATIVE: Record<NeedAlternative, string> = {
  HIRE: 'Contratar',
  INTERNAL_TRAINING: 'Formação interna',
  INTERNAL_MOBILITY: 'Mobilidade interna',
  OUTSOURCING: 'Outsourcing',
  AUTOMATION: 'Automatização',
};

export const SKILL_TREND: Record<SkillTrend, string> = {
  CRITICAL: 'Crítica',
  EMERGING: 'Emergente',
  DECLINING: 'Em declínio',
  STABLE: 'Estável',
};

export const SKILL_STRATEGY: Record<SkillStrategy, string> = {
  HIRE: 'Contratar',
  TRAIN: 'Formar',
  MOBILITY: 'Mobilidade interna',
  MENTORING: 'Mentoria',
  EXTERNAL_PARTNER: 'Parceiro externo',
};

export const SUGGESTION_KIND: Record<SuggestionKind, string> = {
  TRAINING: 'Sugerir formação',
  PDI_ACTION: 'Sugerir ação no PDI',
  HIRING: 'Sugerir contratação',
  MENTORING: 'Sugerir mentoria',
};

export const BUDGET_CATEGORY: Record<BudgetCategory, string> = {
  BASE_SALARY: 'Salários base',
  ALLOWANCES: 'Subsídios',
  OVERTIME: 'Horas extra',
  BONUS: 'Bónus / variável',
  SOCIAL_CHARGES: 'Encargos sociais',
  BENEFITS: 'Benefícios',
  TRAINING: 'Formação',
  RECRUITMENT: 'Recrutamento',
  HEALTH_SAFETY: 'Saúde e segurança',
  SEVERANCE: 'Rescisões / indemnizações',
  OTHER: 'Outros',
};

export const SCENARIO_TYPE: Record<ScenarioType, string> = {
  BASELINE: 'Base (atual)',
  EXPANSION: 'Expansão',
  REDUCTION: 'Redução',
  REORGANIZATION: 'Reorganização',
  AUTOMATION: 'Automatização',
  OPTIMISTIC: 'Otimista',
  PESSIMISTIC: 'Pessimista',
  CUSTOM: 'Personalizado',
};

export const SCENARIO_ASSUMPTIONS: {
  key: string;
  label: string;
  hint: string;
}[] = [
  {
    key: 'VOLUME_GROWTH_PCT',
    label: 'Crescimento do volume (% ao ano)',
    hint: 'Negativo para queda.',
  },
  { key: 'TURNOVER_PCT', label: 'Rotatividade (% ao ano)', hint: '' },
  {
    key: 'HIRING_FREEZE',
    label: 'Congelamento de contratações (1 = sim)',
    hint: 'As saídas deixam de ser repostas.',
  },
  {
    key: 'EXTRA_HEADCOUNT',
    label: 'Colaboradores a acrescentar',
    hint: 'Entram ao longo do período de implementação.',
  },
  {
    key: 'REDUCTION_HEADCOUNT',
    label: 'Colaboradores a reduzir',
    hint: 'Sensível: o cenário fica restrito.',
  },
  { key: 'SALARY_ADJUST_PCT', label: 'Reajuste salarial (%)', hint: '' },
  { key: 'INFLATION_PCT', label: 'Inflação (% ao ano)', hint: '' },
  {
    key: 'AUTOMATION_SAVING_PCT',
    label: 'Poupança por automatização (%)',
    hint: '',
  },
  {
    key: 'RAMP_MONTHS',
    label: 'Meses de implementação',
    hint: 'Por omissão, 6.',
  },
  { key: 'FX_RATE', label: 'Taxa de câmbio (1 = moeda base)', hint: '' },
];

export const METRIC_KIND: Record<MetricKind, string> = {
  VOLUME: 'Volume / produção',
  REVENUE: 'Receita',
  SERVICES: 'Atendimentos',
  PROJECTS: 'Projetos concluídos',
  QUALITY: 'Qualidade',
  WORKLOAD: 'Carga de trabalho (horas)',
};

export const HEADCOUNT_GROUPS: { value: HeadcountGroupBy; label: string }[] = [
  { value: 'department', label: 'Por departamento' },
  { value: 'position', label: 'Por cargo' },
  { value: 'location', label: 'Por local' },
  { value: 'contract', label: 'Por contrato' },
  { value: 'costCenter', label: 'Por centro de custo' },
  { value: 'gender', label: 'Por género' },
  { value: 'age', label: 'Por faixa etária' },
];

export const RISK_LABEL: Record<string, string> = {
  LOW: 'Baixo',
  MEDIUM: 'Médio',
  HIGH: 'Alto',
  CRITICAL: 'Crítico',
};

export const READINESS_LABEL: Record<string, string> = {
  READY_NOW: 'Pronto agora',
  READY_SOON: 'Menos de 1 ano',
  READY_1_2_YEARS: '1–2 anos',
  READY_2_3_YEARS: '2–3 anos',
  NEEDS_DEVELOPMENT: '3+ anos',
};

export const MONTH_NAMES = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;
