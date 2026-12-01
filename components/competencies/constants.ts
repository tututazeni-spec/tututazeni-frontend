// components/competencies/constants.ts
// Labels de nível, badge de categoria e navegação do módulo. Extraído
// de app/(platform)/competencies/page.tsx. Cores mapeadas para os
// tokens semânticos da fundação de design (Fase A).

import {
  BarChart3,
  Boxes,
  ClipboardCheck,
  Grid3x3,
  LayoutDashboard,
  Library,
  SignalHigh,
  Sprout,
  TrendingDown,
  User,
  type LucideIcon,
} from 'lucide-react';
import { NON_COLABORADOR_ROLES, type Role } from '@/lib/roles';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  CompetencyCategory,
  CompetencyEvaluationStatus,
  CompetencyGapImpact,
  CompetencyGapPriority,
  CompetencyGapStatus,
  CompetencySource,
  CompetencyStatus,
  DevelopmentActionStatus,
  DevelopmentActionType,
  DevelopmentResult,
  PositionLevel,
  SeniorityLevel,
  View,
} from './types';

export const LEVEL_LABELS = [
  '—',
  'Básico',
  'Elementar',
  'Intermédio',
  'Avançado',
  'Especialista',
];

export const CATEGORY_CFG: StatusBadgeMap<CompetencyCategory> = {
  HARD_SKILL: {
    label: 'Competências Técnicas',
    cls: 'bg-info-subtle text-info-ink',
  },
  SOFT_SKILL: {
    label: 'Competências Comportamentais',
    cls: 'bg-primary-subtle text-primary',
  },
  LANGUAGE: { label: 'Idioma', cls: 'bg-success-subtle text-success-ink' },
  TOOL: { label: 'Ferramenta', cls: 'bg-warning-subtle text-warning-ink' },
  LEADERSHIP: { label: 'Liderança', cls: 'bg-primary-subtle text-primary' },
  FUNCTIONAL: {
    label: 'Competências Funcionais',
    cls: 'bg-danger-subtle text-danger-ink',
  },
};

// docs/módulo_competencies.md §2 — "Estado" da competência. Usado no
// catálogo (badge) e no formulário. ACTIVE/INACTIVE já tinham rotulagem ad
// hoc inline em CatalogView.tsx; IN_REVIEW é novo (Fase 1).
export const STATUS_CFG: StatusBadgeMap<CompetencyStatus> = {
  ACTIVE: { label: 'Activa', cls: 'bg-success-subtle text-success-ink' },
  IN_REVIEW: { label: 'Em revisão', cls: 'bg-warning-subtle text-warning-ink' },
  INACTIVE: { label: 'Arquivada', cls: 'bg-surface-sunken text-ink-muted' },
};

// "Matriz de Competências" fica escondida de COLABORADOR a pedido do
// utilizador — espelha também o backend: GET /competencies/skill-matrix é
// @Roles(ADMIN, RH, GESTOR) em competencies.controller.ts, que não inclui
// COLABORADOR.
// As abas "Dashboard RH" e "Mapa de Competências" foram removidas a pedido
// do utilizador (mantendo os models/controllers no backend intactos — só a
// navegação deste módulo foi alterada). "Mapa de Competências" delegava em
// components/competency-map/CompetencyMapView.tsx, que continua a existir e
// a ser servido pela rota standalone /competency-map (sem entrada de
// sidebar). "Dashboard RH" delegava em DashboardView.tsx deste módulo, que
// foi removido por deixar de ter chamador.
// "Visão Geral" (docs/módulo_competencies.md §1) é a nova primeira aba —
// KPIs organizacionais, mesma restrição de roles de "Dashboard RH" (o
// endpoint GET /competencies/overview é @Roles(ADMIN, RH, GESTOR)).
// "Níveis de Proficiência" e "Modelos de Competências" (docs/
// módulo_competencies.md §3/§4, Fase 2) — mesma restrição de roles das
// restantes abas de gestão (overview/matrix/dashboard): GET
// /competencies/proficiency-levels e GET /competencies/models não têm
// @Roles no backend (leitura aberta), mas a aba só interessa a quem gere o
// catálogo, por isso escondida de COLABORADOR tal como "Visão Geral".
// "Avaliações" (docs/módulo_competencies.md §6) — mesma restrição de roles
// que "Matriz de Competências": GET /competencies/evaluations é
// @Roles(ADMIN, RH, GESTOR) em competencies.controller.ts.
// "Gaps de Competências" e "Desenvolvimento" (docs/módulo_competencies.md
// §7/§8) — mesma restrição: GET /competencies/gaps e GET
// /competencies/development são @Roles(ADMIN, RH, GESTOR).
// "Relatórios" (docs/módulo_competencies.md §9) — mesma restrição de roles:
// GET /competencies/reports/overview é @Roles(ADMIN, RH, GESTOR).
export const NAV: Array<{
  id: View;
  label: string;
  hint?: string;
  icon?: LucideIcon;
  roles?: readonly Role[];
}> = [
  {
    id: 'overview',
    hint: 'Resumo geral',
    icon: LayoutDashboard,
    label: 'Visão Geral',
    roles: NON_COLABORADOR_ROLES,
  },
  { id: 'catalog', hint: 'Catálogo', icon: Library, label: 'Competências' },
  {
    id: 'levels',
    hint: 'Escala de proficiência',
    icon: SignalHigh,
    label: 'Níveis de Proficiência',
    roles: NON_COLABORADOR_ROLES,
  },
  {
    id: 'models',
    hint: 'Modelos por função',
    icon: Boxes,
    label: 'Modelos de Competências',
    roles: NON_COLABORADOR_ROLES,
  },
  { id: 'my-profile', hint: 'O teu perfil', icon: User, label: 'O meu perfil' },
  {
    id: 'matrix',
    hint: 'Pessoas vs. competências',
    icon: Grid3x3,
    label: 'Matriz de Competências',
    roles: NON_COLABORADOR_ROLES,
  },
  {
    id: 'evaluations',
    hint: 'Avaliações',
    icon: ClipboardCheck,
    label: 'Avaliações',
    roles: NON_COLABORADOR_ROLES,
  },
  {
    id: 'gaps',
    hint: 'Lacunas',
    icon: TrendingDown,
    label: 'Lacunas de Competências',
    roles: NON_COLABORADOR_ROLES,
  },
  {
    id: 'development',
    hint: 'Planos de evolução',
    icon: Sprout,
    label: 'Desenvolvimento',
    roles: NON_COLABORADOR_ROLES,
  },
  {
    id: 'reports',
    hint: 'Indicadores',
    icon: BarChart3,
    label: 'Relatórios',
    roles: NON_COLABORADOR_ROLES,
  },
];

export const TITLES: Record<View, string> = {
  overview: 'Visão Geral de Competências',
  catalog: 'Competências',
  levels: 'Níveis de Proficiência',
  models: 'Modelos de Competências',
  'my-profile': 'O meu Perfil de Competências',
  matrix: 'Matriz de Competências',
  evaluations: 'Avaliações de Competências',
  gaps: 'Lacunas de Competências',
  development: 'Desenvolvimento',
  reports: 'Relatórios de Competências',
};

// docs/módulo_competencies.md §3 — "Escala proposta". Só um preset para
// pré-preencher o formulário de criação de nível (ver decisão 1 em
// docs/superpowers/specs/2026-09-25-competencies-fase2-design.md) — não é
// persistido como tabela à parte.
export const PROFICIENCY_SCALE_PRESET: Array<{
  value: number;
  name: string;
  description: string;
}> = [
  {
    value: 1,
    name: 'Inicial',
    description: 'Conhecimento básico, aplica com supervisão directa.',
  },
  {
    value: 2,
    name: 'Básico',
    description: 'Aplica em tarefas simples, com apoio ocasional.',
  },
  {
    value: 3,
    name: 'Intermédio',
    description: 'Aplica com autonomia em situações comuns.',
  },
  {
    value: 4,
    name: 'Avançado',
    description: 'Domina a competência, resolve situações complexas.',
  },
  {
    value: 5,
    name: 'Especialista',
    description: 'Referência na organização, forma outros.',
  },
];

// docs/módulo_competencies.md §4 — "Nível hierárquico" do modelo, reaproveita
// o enum SeniorityLevel já existente no schema (ver decisão 6 do spec Fase 2).
export const HIERARCHY_LEVEL_CFG: StatusBadgeMap<SeniorityLevel> = {
  JUNIOR: { label: 'Júnior', cls: 'bg-success-subtle text-success-ink' },
  MID: { label: 'Pleno', cls: 'bg-info-subtle text-info-ink' },
  SENIOR: { label: 'Sénior', cls: 'bg-primary-subtle text-primary' },
  LEAD: { label: 'Líder de Equipa', cls: 'bg-accent-subtle text-accent' },
  MANAGER: { label: 'Gestor', cls: 'bg-warning-subtle text-warning-ink' },
  DIRECTOR: { label: 'Director', cls: 'bg-danger-subtle text-danger-ink' },
  C_LEVEL: { label: 'C-Level', cls: 'bg-danger-subtle text-danger-ink' },
};

// docs/módulo_competencies.md §5 — filtro "Nível hierárquico" da Matriz de
// Competências, sobre Position.level (PositionLevel), distinto do
// SeniorityLevel acima usado só nos Modelos de Competências.
export const POSITION_LEVEL_CFG: StatusBadgeMap<PositionLevel> = {
  INTERN: { label: 'Estagiário', cls: 'bg-surface-sunken text-ink-muted' },
  JUNIOR: { label: 'Júnior', cls: 'bg-success-subtle text-success-ink' },
  MID: { label: 'Pleno', cls: 'bg-info-subtle text-info-ink' },
  SENIOR: { label: 'Sénior', cls: 'bg-primary-subtle text-primary' },
  LEAD: { label: 'Líder de Equipa', cls: 'bg-accent-subtle text-accent' },
  MANAGER: { label: 'Gestor', cls: 'bg-warning-subtle text-warning-ink' },
  DIRECTOR: { label: 'Director', cls: 'bg-danger-subtle text-danger-ink' },
  EXECUTIVE: { label: 'Executivo', cls: 'bg-danger-subtle text-danger-ink' },
};

// docs/módulo_competencies.md §6 — "Tipo de avaliação" mapeado a partir de
// CompetencySource (origem real do registo em UserCompetency); espelha
// competencies.service.ts#EVALUATION_TYPE_LABELS no backend.
export const EVALUATION_TYPE_LABELS: Record<CompetencySource, string> = {
  MANUAL: 'Autoavaliação',
  MANAGER: 'Avaliação do gestor',
  ASSESSMENT: 'Avaliação técnica',
  COURSE: 'Avaliação de certificação',
  TRAINING: 'Avaliação de formação',
  HRIS: 'Importação HRIS',
};

export const EVALUATION_STATUS_CFG: StatusBadgeMap<CompetencyEvaluationStatus> =
  {
    ATINGIDO: { label: 'Atingido', cls: 'bg-success-subtle text-success-ink' },
    ABAIXO_DO_ESPERADO: {
      label: 'Abaixo do esperado',
      cls: 'bg-warning-subtle text-warning-ink',
    },
    SEM_META: {
      label: 'Sem meta definida',
      cls: 'bg-surface-sunken text-ink-muted',
    },
  };

// docs/módulo_competencies.md §7 — "Prioridade"/"Estado"/"Impacto" do gap.
// Derivados no backend (competencies.service.ts#getGaps), não persistidos.
export const GAP_PRIORITY_CFG: StatusBadgeMap<CompetencyGapPriority> = {
  LOW: { label: 'Baixa', cls: 'bg-surface-sunken text-ink-muted' },
  MEDIUM: { label: 'Média', cls: 'bg-info-subtle text-info-ink' },
  HIGH: { label: 'Alta', cls: 'bg-warning-subtle text-warning-ink' },
  CRITICAL: { label: 'Crítica', cls: 'bg-danger-subtle text-danger-ink' },
};

export const GAP_STATUS_CFG: StatusBadgeMap<CompetencyGapStatus> = {
  IDENTIFICADO: {
    label: 'Identificado',
    cls: 'bg-surface-sunken text-ink-muted',
  },
  EM_DESENVOLVIMENTO: {
    label: 'Em desenvolvimento',
    cls: 'bg-info-subtle text-info-ink',
  },
  EM_ACOMPANHAMENTO: {
    label: 'Em acompanhamento',
    cls: 'bg-warning-subtle text-warning-ink',
  },
  RESOLVIDO: { label: 'Resolvido', cls: 'bg-success-subtle text-success-ink' },
  ENCERRADO: { label: 'Encerrado', cls: 'bg-surface-sunken text-ink-muted' },
};

export const GAP_IMPACT_CFG: StatusBadgeMap<CompetencyGapImpact> = {
  ALTO: { label: 'Alto', cls: 'bg-danger-subtle text-danger-ink' },
  MEDIO: { label: 'Médio', cls: 'bg-warning-subtle text-warning-ink' },
  BAIXO: { label: 'Baixo', cls: 'bg-surface-sunken text-ink-muted' },
};

// docs/módulo_competencies.md §8 — "Tipo de acção"/"Estado"/"Resultado" do
// desenvolvimento. Espelha ActionType/ActionStatus (DevelopmentPlanAction no
// Prisma) — enum completo, distinto do subconjunto de
// components/development-plans/constants.ts#ACTION_CFG.
export const DEV_ACTION_TYPE_CFG: StatusBadgeMap<DevelopmentActionType> = {
  COURSE: { label: 'Curso', cls: 'bg-info-subtle text-info-ink' },
  MENTORING: { label: 'Mentoria', cls: 'bg-primary-subtle text-primary' },
  COACHING: { label: 'Coaching', cls: 'bg-warning-subtle text-warning-ink' },
  READING: {
    label: 'Leitura/conteúdo',
    cls: 'bg-success-subtle text-success-ink',
  },
  PROJECT: { label: 'Projecto', cls: 'bg-danger-subtle text-danger-ink' },
  JOB_ROTATION: { label: 'Job rotation', cls: 'bg-accent-subtle text-accent' },
  MICROLEARNING: {
    label: 'Micro-aprendizagem',
    cls: 'bg-info-subtle text-info-ink',
  },
  WORKSHOP: { label: 'Workshop', cls: 'bg-success-subtle text-success-ink' },
  CERTIFICATION: { label: 'Certificação', cls: 'bg-accent-subtle text-accent' },
  SHADOWING: {
    label: 'Acompanhamento do gestor',
    cls: 'bg-primary-subtle text-primary',
  },
  PEER_COACHING: {
    label: 'Coaching entre pares',
    cls: 'bg-warning-subtle text-warning-ink',
  },
  FEEDBACK: { label: 'Feedback', cls: 'bg-info-subtle text-info-ink' },
  CONFERENCE: { label: 'Conferência', cls: 'bg-accent-subtle text-accent' },
  LEADERSHIP_EXPOSURE: {
    label: 'Exposição de liderança',
    cls: 'bg-danger-subtle text-danger-ink',
  },
  OTHER: { label: 'Outro', cls: 'bg-surface-sunken text-ink-muted' },
};

export const DEV_ACTION_STATUS_CFG: StatusBadgeMap<DevelopmentActionStatus> = {
  TODO: { label: 'Por iniciar', cls: 'bg-surface-sunken text-ink-muted' },
  IN_PROGRESS: { label: 'Em curso', cls: 'bg-info-subtle text-info-ink' },
  COMPLETED: { label: 'Concluída', cls: 'bg-success-subtle text-success-ink' },
  BLOCKED: { label: 'Bloqueada', cls: 'bg-warning-subtle text-warning-ink' },
  CANCELLED: { label: 'Cancelada', cls: 'bg-danger-subtle text-danger-ink' },
  OVERDUE: { label: 'Atrasada', cls: 'bg-danger-subtle text-danger-ink' },
};

export const DEV_RESULT_CFG: StatusBadgeMap<DevelopmentResult> = {
  MELHOROU: { label: 'Melhorou', cls: 'bg-success-subtle text-success-ink' },
  MANTEVE: {
    label: 'Manteve o nível',
    cls: 'bg-surface-sunken text-ink-muted',
  },
  PENDENTE: { label: 'Pendente', cls: 'bg-info-subtle text-info-ink' },
};

// Listas de escolha do formulário "Novo nível de proficiência". Os campos são
// texto livre no backend: são sugestões, o Combobox (allowCustom) também
// aceita um texto escrito à mão.
const asOptions = (labels: string[]) =>
  labels.map((label) => ({ value: label, label }));

export const LEVEL_NAME_OPTIONS = asOptions([
  'Inicial',
  'Básico',
  'Intermédio',
  'Avançado',
  'Especialista',
  'Mestre / Referência',
]);

export const LEVEL_AUTONOMY_OPTIONS = asOptions([
  'Trabalha sempre com supervisão direta',
  'Precisa de orientação frequente',
  'Trabalha com autonomia em tarefas habituais',
  'Totalmente autónomo, decide sem supervisão',
  'Orienta e supervisiona outras pessoas',
  'Define diretrizes e referências para a organização',
]);

export const LEVEL_COMPLEXITY_OPTIONS = asOptions([
  'Tarefas simples e rotineiras',
  'Tarefas padronizadas com alguma variação',
  'Tarefas variadas que exigem análise',
  'Situações complexas com vários fatores',
  'Problemas novos e de alta complexidade',
  'Desafios estratégicos e de impacto organizacional',
]);

export const LEVEL_EVIDENCE_OPTIONS = asOptions([
  'Cumpre procedimentos e instruções recebidas',
  'Entrega tarefas dentro do prazo com qualidade aceitável',
  'Resolve problemas habituais sem apoio',
  'Propõe melhorias e partilha boas práticas',
  'Forma e orienta colegas',
  'Resultados mensuráveis e reconhecidos na área',
]);

export const LEVEL_CRITERIA_OPTIONS = asOptions([
  'Observação direta do desempenho',
  'Avaliação do gestor',
  'Avaliação 360°',
  'Teste teórico ou prático',
  'Análise de resultados e indicadores',
  'Portefólio de trabalhos e certificações',
]);

export const LEVEL_BEHAVIORS_OPTIONS = asOptions([
  'Segue instruções e pede ajuda quando necessário',
  'Executa o trabalho com atenção e cumpre as regras',
  'Age com iniciativa e assume responsabilidade pelos resultados',
  'Antecipa problemas e propõe soluções',
  'Inspira e desenvolve os outros através do exemplo',
  'Influencia decisões e lidera mudanças',
]);

export const LEVEL_DEMONSTRATED_OPTIONS = asOptions([
  'Conhece os conceitos e a terminologia básicos',
  'Aplica os conceitos em situações simples',
  'Aplica os conceitos com segurança em situações variadas',
  'Domina os conceitos e adapta-os a contextos complexos',
  'Cria métodos, ensina e é referência na área',
]);

// Listas de escolha do formulário "Novo modelo de competências" (sugestões;
// o Combobox também aceita um texto escrito à mão).
export const MODEL_TYPE_OPTIONS = asOptions([
  'Liderança',
  'Vendas',
  'Recursos Humanos',
  'Técnico',
  'Operacional',
  'Administrativo',
  'Atendimento ao Cliente',
  'Tecnologias de Informação',
  'Finanças',
  'Transversal (todos os colaboradores)',
]);

export const MODEL_OBJECTIVE_OPTIONS = asOptions([
  'Definir o perfil de competências esperado para o cargo',
  'Apoiar o recrutamento e a seleção',
  'Orientar a avaliação de desempenho',
  'Identificar lacunas e necessidades de formação',
  'Apoiar o plano de carreira e a sucessão',
  'Alinhar as competências com a estratégia da organização',
]);

export const MODEL_POSITION_FAMILY_OPTIONS = asOptions([
  'Direção e Gestão',
  'Chefia e Coordenação',
  'Técnico Superior',
  'Técnico',
  'Comercial',
  'Administrativo',
  'Operacional',
  'Apoio e Serviços Gerais',
  'Tecnologias de Informação',
  'Finanças e Contabilidade',
  'Recursos Humanos',
]);

/** Objetivos sugeridos por categoria; no formulário também se pode escrever outro à mão. */
export const OBJECTIVES_BY_CATEGORY: Record<CompetencyCategory, string[]> = {
  HARD_SKILL: [
    'Dominar os conhecimentos técnicos necessários à função',
    'Aplicar métodos e procedimentos técnicos com rigor e qualidade',
    'Manter-se atualizado face à evolução técnica da área',
    'Resolver problemas técnicos de forma autónoma e eficaz',
    'Cumprir normas, padrões e boas práticas da especialidade',
  ],
  SOFT_SKILL: [
    'Comunicar com clareza e assertividade em todos os níveis',
    'Trabalhar em equipa e contribuir para um bom ambiente de trabalho',
    'Gerir emoções e relações interpessoais em situações de pressão',
    'Adaptar-se à mudança e a novos contextos com flexibilidade',
    'Demonstrar iniciativa, responsabilidade e sentido de compromisso',
  ],
  LANGUAGE: [
    'Comunicar oralmente com fluência no contexto profissional',
    'Redigir documentos e correspondência com correção e clareza',
    'Compreender textos e conversas técnicas no idioma',
    'Atingir o nível de proficiência exigido pela função',
    'Atender e negociar com clientes e parceiros no idioma',
  ],
  TOOL: [
    'Utilizar a ferramenta com autonomia nas tarefas do dia a dia',
    'Explorar funcionalidades avançadas para aumentar a produtividade',
    'Garantir o uso correto e seguro da ferramenta e dos dados',
    'Automatizar tarefas repetitivas com a ferramenta',
    'Formar e apoiar colegas na utilização da ferramenta',
  ],
  LEADERSHIP: [
    'Inspirar, motivar e orientar a equipa para os resultados',
    'Tomar decisões com visão estratégica e responsabilidade',
    'Desenvolver talentos através de feedback e acompanhamento',
    'Delegar com clareza e gerir o desempenho da equipa',
    'Liderar a mudança e promover uma cultura de melhoria contínua',
  ],
  FUNCTIONAL: [
    'Executar os processos da função com eficiência e qualidade',
    'Planear e organizar o trabalho cumprindo prazos e prioridades',
    'Cumprir os procedimentos e requisitos legais da área',
    'Colaborar com outras áreas para alcançar os objetivos da organização',
    'Analisar indicadores e propor melhorias ao processo',
  ],
};

// Sugestões de objectivo para o modal "Novo plano de evolução" (aba
// Desenvolvimento) — o campo também aceita texto livre.
export const PLAN_GOAL_OPTIONS = asOptions([
  'Atingir o nível esperado para o cargo actual',
  'Preparar o colaborador para uma promoção',
  'Reduzir a lacuna de competências identificada na avaliação',
  'Desenvolver competências de liderança',
  'Reforçar competências técnicas da função',
  'Melhorar a comunicação e o trabalho em equipa',
  'Preparar a sucessão de uma posição crítica',
  'Obter uma certificação profissional',
]);
