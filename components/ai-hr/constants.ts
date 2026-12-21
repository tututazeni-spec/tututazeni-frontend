// components/ai-hr/constants.ts
// Navegação e rótulos (PT) do módulo 16. Os perfis espelham AI_USER_ROLES em
// src/ai-hr/core/ai-hr.constants.ts (qualquer autenticado usa a IA; o auditor só lê).

import {
  BookOpen,
  Bot,
  Compass,
  FileSearch,
  GraduationCap,
  LineChart,
  ShieldAlert,
  TrendingUp,
  Network,
  SmilePlus,
  UserSearch,
  UserCheck,
  type LucideIcon,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import type { Role } from '@/lib/roles';
import { AUTHENTICATED_ROLES } from '@/lib/roles';
import type {
  AiHrTabId,
  AssistantMode,
  CareerPathKind,
  LearningKind,
  LearningPriority,
  SkillEvidenceSource,
  SkillType,
} from './types';

export interface AiHrTab extends PillTabItem {
  id: AiHrTabId;
  icon: LucideIcon;
  roles: readonly Role[];
}

// As restantes abas (16.2 a 16.12) entram uma a uma, pela ordem do plano de execução.
export const TABS: AiHrTab[] = [
  {
    id: 'hr-assistant',
    label: 'Assistente de RH',
    hint: 'Consultas, redacção e resumos',
    icon: Bot,
    roles: AUTHENTICATED_ROLES.filter((r) => r !== 'AUDITOR'),
  },
  {
    id: 'knowledge',
    label: 'Conhecimento',
    hint: 'Pesquisa nos documentos internos',
    icon: BookOpen,
    roles: AUTHENTICATED_ROLES.filter((r) => r !== 'AUDITOR'),
  },
  {
    id: 'learning',
    label: 'Formação',
    hint: 'Cursos, eventos e leituras para as suas lacunas',
    icon: GraduationCap,
    roles: AUTHENTICATED_ROLES.filter((r) => r !== 'AUDITOR'),
  },
  {
    id: 'skills',
    label: 'Competências',
    hint: 'Competências sugeridas, mapa e pesquisa de pessoas',
    icon: Network,
    roles: AUTHENTICATED_ROLES.filter((r) => r !== 'AUDITOR'),
  },
  {
    id: 'talent',
    label: 'Talento',
    hint: 'Candidatos internos, talento oculto e grupos de desenvolvimento',
    icon: UserCheck,
    roles: AUTHENTICATED_ROLES.filter((r) =>
      ['ADMIN', 'RH', 'DIRECTOR', 'GESTOR', 'LIDER'].includes(r),
    ),
  },
  {
    id: 'sentiment',
    label: 'Sentimento',
    hint: 'Clima e temas nos comentários dos inquéritos, sempre agregado',
    icon: SmilePlus,
    roles: AUTHENTICATED_ROLES.filter((r) =>
      ['ADMIN', 'RH', 'AUDITOR', 'DIRECTOR', 'GESTOR', 'LIDER'].includes(r),
    ),
  },
  {
    id: 'performance',
    label: 'Desempenho',
    hint: 'Padrões, calibração e apoio às conversas de desempenho',
    icon: LineChart,
    roles: AUTHENTICATED_ROLES.filter((r) =>
      ['ADMIN', 'RH', 'AUDITOR', 'DIRECTOR', 'GESTOR', 'LIDER'].includes(r),
    ),
  },
  {
    id: 'workforce',
    label: 'Força de trabalho',
    hint: 'Previsões agregadas, cenários e anomalias',
    icon: TrendingUp,
    roles: AUTHENTICATED_ROLES.filter((r) =>
      ['ADMIN', 'RH', 'AUDITOR', 'DIRECTOR'].includes(r),
    ),
  },
  {
    id: 'risk',
    label: 'Riscos',
    hint: 'Sinais de risco com revisão humana',
    icon: ShieldAlert,
    roles: AUTHENTICATED_ROLES.filter((r) =>
      ['ADMIN', 'RH', 'AUDITOR', 'DIRECTOR'].includes(r),
    ),
  },
  {
    id: 'career',
    label: 'Carreira',
    hint: 'Percursos, lacunas e plano de acção',
    icon: Compass,
    roles: AUTHENTICATED_ROLES.filter((r) => r !== 'AUDITOR'),
  },
  {
    id: 'documents',
    label: 'Documentos',
    hint: 'Classificação e extracção com revisão humana',
    icon: FileSearch,
    roles: AUTHENTICATED_ROLES.filter((r) => r !== 'AUDITOR'),
  },
  {
    id: 'recruitment',
    label: 'Recrutamento',
    hint: 'Triagem, redacção e organização de candidaturas',
    icon: UserSearch,
    roles: AUTHENTICATED_ROLES.filter(
      (r) => r === 'ADMIN' || r === 'RH' || r === 'AUDITOR',
    ),
  },
];

export const MODE_OPTIONS: readonly {
  value: AssistantMode;
  label: string;
  placeholder: string;
}[] = [
  {
    value: 'ASK',
    label: 'Consultar',
    placeholder:
      'Ex.: Quantos colaboradores têm formação obrigatória a vencer este mês?',
  },
  {
    value: 'DRAFT',
    label: 'Redigir',
    placeholder:
      'Ex.: Escreve um anúncio interno sobre o novo horário de verão.',
  },
  {
    value: 'SUMMARIZE',
    label: 'Resumir',
    placeholder: 'Cole aqui o texto (ata, relatório, conversa) a resumir.',
  },
  {
    value: 'TASKS',
    label: 'Próximos passos',
    placeholder:
      'Ex.: Lista de verificação para a integração de um novo colaborador.',
  },
];

/** Perguntas de exemplo mostradas numa conversa vazia (modo Consultar). */
export const EXAMPLE_QUESTIONS: readonly string[] = [
  'Quantas formações obrigatórias vencem nos próximos 30 dias?',
  'Quantos pedidos de licença estão pendentes?',
  'Qual é o estado das requisições de vagas?',
];

export const ACTION_LABELS: Readonly<Record<string, string>> = {
  'assistant.CREATE_TASK': 'Criar tarefa',
  'assistant.OPEN_REQUISITION': 'Abrir requisição',
  'assistant.SCHEDULE_MEETING': 'Agendar reunião',
  'knowledge.OPEN_TICKET': 'Pedido ao atendimento',
};

export const BLOCK_LABELS: Readonly<Record<string, string>> = {
  BLOCKED: 'Pedido não permitido',
  QUOTA: 'Limite de utilização atingido',
  DEGRADED: 'IA temporariamente indisponível',
  ERROR: 'IA temporariamente indisponível',
  INVALID: 'Resposta não validada',
};

export const PATH_KIND_LABELS: Readonly<Record<CareerPathKind, string>> = {
  PLAN_TARGET: 'Objectivo do seu plano',
  PROGRESSION: 'Progressão directa',
  PATH_NEXT: 'Próximo passo do percurso',
  LATERAL: 'Movimento lateral',
};

export const ACTION_TYPE_LABELS: Readonly<Record<string, string>> = {
  COURSE: 'Curso',
  MENTORING: 'Mentoria',
  READING: 'Leitura',
  PROJECT: 'Projecto',
  JOB_ROTATION: 'Rotação de funções',
  SHADOWING: 'Acompanhamento',
  WORKSHOP: 'Workshop',
  CERTIFICATION: 'Certificação',
  PEER_COACHING: 'Coaching entre pares',
  MICROLEARNING: 'Microformação',
};

export const DOCUMENT_WARNING_LABELS: Readonly<Record<string, string>> = {
  ILLEGIBLE: 'Ilegível ou sem texto',
  EXPIRED: 'Expirado',
  INCOMPLETE: 'Campos em falta',
  INCONSISTENT_NAME: 'Nome diferente do registo',
  INCONSISTENT_BIRTHDATE: 'Data de nascimento diferente do registo',
  DUPLICATE: 'Possível duplicado',
};

export const DOCUMENT_STATUS_LABELS: Readonly<Record<string, string>> = {
  PENDING_REVIEW: 'Por rever',
  CONFIRMED: 'Confirmado',
  REJECTED: 'Rejeitado',
};

export const GENERATE_KIND_OPTIONS: readonly {
  value: string;
  label: string;
}[] = [
  { value: 'VACANCY_DESCRIPTION', label: 'Descrição de vaga' },
  { value: 'ANNOUNCEMENT', label: 'Anúncio' },
  { value: 'ELIMINATORY_QUESTIONS', label: 'Perguntas eliminatórias' },
  { value: 'INTERVIEW_QUESTIONS', label: 'Perguntas de entrevista' },
  { value: 'SCORECARD', label: 'Grelha de avaliação' },
];

export const MESSAGE_PURPOSE_OPTIONS: readonly {
  value: string;
  label: string;
}[] = [
  { value: 'ACKNOWLEDGE', label: 'Confirmar recepção' },
  { value: 'INVITE_INTERVIEW', label: 'Convidar para entrevista' },
  { value: 'NEXT_STEPS', label: 'Próximos passos' },
  { value: 'FEEDBACK_UNSUCCESSFUL', label: 'Não seguimento (com respeito)' },
];

export const STAGE_HINT_LABELS: Readonly<Record<string, string>> = {
  ADVANCE_REVIEW: 'Rever primeiro: boa adequação',
  REVIEW: 'Rever',
  LOW_FIT_REVIEW: 'Rever com atenção: adequação baixa',
  NO_SCORE: 'CV por analisar',
};

export const BIAS_DIMENSION_LABELS: Readonly<Record<string, string>> = {
  AGE_BAND: 'Faixa etária',
  NATIONALITY: 'Nacionalidade',
};

export const LEARNING_PRIORITY_LABELS: Readonly<
  Record<LearningPriority, string>
> = {
  MANDATORY: 'Obrigatória',
  ROLE: 'Necessária ao cargo',
  DEVELOPMENT: 'Desenvolvimento',
};

export const LEARNING_KIND_LABELS: Readonly<Record<LearningKind, string>> = {
  COURSE: 'Curso',
  EVENT: 'Evento',
  LIBRARY: 'Leitura',
};

export const LEARNING_SCOPE_LABELS: Readonly<Record<string, string>> = {
  direct_reports: 'A minha equipa directa',
  organization: 'Toda a organização',
  department: 'Departamento',
};

export const SKILL_SOURCE_LABELS: Readonly<
  Record<SkillEvidenceSource, string>
> = {
  PROFILE: 'Perfil e cargo',
  ROLE: 'Descrição da função',
  TRAINING: 'Formações concluídas',
  DOCUMENT: 'Certificados e diplomas',
  TEXT: 'Texto fornecido por si',
};

export const SKILL_TYPE_LABELS: Readonly<Record<SkillType, string>> = {
  TECHNICAL: 'Técnica',
  BEHAVIORAL: 'Comportamental',
  LEADERSHIP: 'Liderança',
  LANGUAGE: 'Língua',
  CERTIFICATION: 'Certificação',
  TOOL: 'Ferramenta',
};

export const SKILL_LEVEL_LABELS: Readonly<Record<number, string>> = {
  1: 'Básico',
  2: 'Elementar',
  3: 'Intermédio',
  4: 'Avançado',
  5: 'Especialista',
};

export const SKILL_NOTE_LABELS: Readonly<Record<string, string>> = {
  ALREADY_IN_PROFILE: 'Já constava do seu perfil; nada foi alterado',
  SKILL_INACTIVE: 'Competência já não está activa no catálogo',
};
