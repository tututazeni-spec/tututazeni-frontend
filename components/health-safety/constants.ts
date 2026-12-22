// components/health-safety/constants.ts
// Navegação, etiquetas (PT) e estados do módulo Saúde, Segurança e Bem-estar. Os perfis espelham
// src/health-safety/hs.constants.ts + HsAccessService — comparar sempre antes de alargar.

import {
  Activity,
  AlertTriangle,
  BarChart3,
  GraduationCap,
  HardHat,
  HeartPulse,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import type { StatusBadgeMap } from '@/lib/statusBadge';
import type {
  HsActionStatus,
  HsBrigadeRole,
  HsDrillStatus,
  HsControlHierarchy,
  HsExamKind,
  HsExamStatus,
  HsFitness,
  HsIncidentKind,
  HsIncidentStatus,
  HsInspectionStatus,
  HsPersonRole,
  HsPolicyKind,
  HsPolicyStatus,
  HsPpeAssignmentStatus,
  HsPpeCategory,
  HsProfile,
  HsRiskCategory,
  HsRiskLevel,
  HsSemaphore,
  HsStaffRole,
  HsTabId,
  HsTrainingStatus,
  HsWellbeingCategory,
  OccStatus,
} from './types';

export interface HsTab extends PillTabItem {
  id: HsTabId;
  icon: LucideIcon;
  /** Quem vê a aba, a partir das funções efetivas no módulo. */
  visible: (p: HsProfile) => boolean;
}

const everyone = () => true;
const staffOrManager = (p: HsProfile) =>
  p.isAdmin ||
  p.isReader ||
  p.isTechnician ||
  p.isDoctor ||
  p.isCommittee ||
  p.isManager;

export const TABS: HsTab[] = [
  {
    id: 'occupational',
    label: 'Saúde ocupacional',
    hint: 'Aptidão e consultas',
    icon: Stethoscope,
    visible: everyone,
  },
  {
    id: 'exams',
    label: 'Exames médicos',
    hint: 'Agendamento e controlo',
    icon: HeartPulse,
    visible: everyone,
  },
  {
    id: 'safety',
    label: 'Segurança no trabalho',
    hint: 'Políticas e inspeções',
    icon: ShieldCheck,
    visible: everyone,
  },
  {
    id: 'incidents',
    label: 'Acidentes de trabalho',
    hint: 'Registo e investigação',
    icon: AlertTriangle,
    visible: everyone,
  },
  {
    id: 'risks',
    label: 'Gestão de riscos',
    hint: 'Matriz e controlo',
    icon: ShieldAlert,
    visible: staffOrManager,
  },
  {
    id: 'ppe',
    label: 'Equipamentos de proteção',
    hint: 'EPI e stock',
    icon: HardHat,
    visible: everyone,
  },
  {
    id: 'training',
    label: 'Formação em segurança',
    hint: 'Conformidade',
    icon: GraduationCap,
    visible: everyone,
  },
  {
    id: 'wellbeing',
    label: 'Bem-estar',
    hint: 'Programas e inquéritos',
    icon: Activity,
    visible: everyone,
  },
  {
    id: 'indicators',
    label: 'Indicadores',
    hint: 'Taxas e metas',
    icon: BarChart3,
    visible: (p) => p.isAdmin || p.isReader || p.isTechnician || p.isCommittee,
  },
  {
    id: 'settings',
    label: 'Configuração',
    hint: 'Regras, equipa e entidades',
    icon: Settings2,
    visible: (p) => p.isAdmin,
  },
];

const OK = 'bg-success-subtle text-success-ink';
const WARN = 'bg-warning-subtle text-warning-ink';
const BAD = 'bg-danger-subtle text-danger-ink';
const INFO = 'bg-info-subtle text-info-ink';
const MUTED = 'bg-surface-sunken text-ink-muted';

export const FITNESS: StatusBadgeMap<HsFitness> = {
  FIT: { label: 'Apto', cls: OK },
  FIT_WITH_RESTRICTIONS: { label: 'Apto com restrições', cls: WARN },
  TEMP_UNFIT: { label: 'Inapto temporário', cls: BAD },
  UNFIT: { label: 'Inapto', cls: BAD },
};

export const OCC_STATUS: StatusBadgeMap<OccStatus> = {
  NONE: { label: 'Sem avaliação', cls: MUTED },
  OVERDUE: { label: 'Em atraso', cls: BAD },
  EXPIRING: { label: 'A vencer', cls: WARN },
  OK: { label: 'Em dia', cls: OK },
};

export const EXAM_KIND: Record<HsExamKind, string> = {
  ADMISSION: 'Admissão',
  PERIODIC: 'Periódica',
  RETURN_TO_WORK: 'Retorno ao trabalho',
  ROLE_CHANGE: 'Mudança de função',
  DISMISSAL: 'Demissão',
  RISK_SPECIFIC: 'Específica por risco',
};

export const EXAM_STATUS: StatusBadgeMap<HsExamStatus> = {
  SCHEDULED: { label: 'Agendado', cls: INFO },
  DONE: { label: 'Realizado', cls: OK },
  MISSED: { label: 'Faltou', cls: BAD },
  CANCELLED: { label: 'Cancelado', cls: MUTED },
};

export const RISK_CATEGORY: Record<HsRiskCategory, string> = {
  PHYSICAL: 'Física',
  CHEMICAL: 'Química',
  BIOLOGICAL: 'Biológica',
  ERGONOMIC: 'Ergonómica',
  PSYCHOSOCIAL: 'Psicossocial',
  MECHANICAL: 'Mecânica',
  ELECTRICAL: 'Elétrica',
  FIRE: 'Incêndio',
  OTHER: 'Outros',
};

export const RISK_LEVEL: StatusBadgeMap<HsRiskLevel> = {
  LOW: { label: 'Baixo', cls: OK },
  MEDIUM: { label: 'Médio', cls: WARN },
  HIGH: { label: 'Alto', cls: 'bg-danger-subtle text-danger-ink' },
  CRITICAL: { label: 'Crítico', cls: 'bg-danger text-white' },
};

export const RISK_LEVEL_ORDER: HsRiskLevel[] = [
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL',
];

export const CONTROL_HIERARCHY: Record<HsControlHierarchy, string> = {
  ELIMINATE: 'Eliminar',
  SUBSTITUTE: 'Substituir',
  ENGINEERING: 'Engenharia',
  ADMINISTRATIVE: 'Administrativa',
  PPE: 'EPI',
};

export const ACTION_STATUS: StatusBadgeMap<HsActionStatus> = {
  OPEN: { label: 'Aberta', cls: WARN },
  IN_PROGRESS: { label: 'Em curso', cls: INFO },
  DONE: { label: 'Concluída', cls: OK },
  VERIFIED: { label: 'Eficácia verificada', cls: OK },
  CANCELLED: { label: 'Cancelada', cls: MUTED },
};

export const POLICY_KIND: Record<HsPolicyKind, string> = {
  POLICY: 'Política',
  PROCEDURE: 'Procedimento',
  EMERGENCY_PLAN: 'Plano de emergência',
};

export const POLICY_STATUS: StatusBadgeMap<HsPolicyStatus> = {
  DRAFT: { label: 'Rascunho', cls: MUTED },
  IN_REVIEW: { label: 'Em revisão', cls: WARN },
  PUBLISHED: { label: 'Publicada', cls: OK },
  ARCHIVED: { label: 'Arquivada', cls: MUTED },
};

export const INSPECTION_STATUS: StatusBadgeMap<HsInspectionStatus> = {
  PLANNED: { label: 'Planeada', cls: INFO },
  DONE: { label: 'Realizada', cls: OK },
  CANCELLED: { label: 'Cancelada', cls: MUTED },
};

export const INCIDENT_KIND: Record<HsIncidentKind, string> = {
  LOST_TIME_ACCIDENT: 'Acidente com baixa',
  NO_LOST_TIME_ACCIDENT: 'Acidente sem baixa',
  NEAR_MISS: 'Quase-acidente',
  HAZARD: 'Perigo / condição insegura',
  SUSPECTED_OCCUPATIONAL_DISEASE: 'Doença profissional suspeita',
  COMMUTING_ACCIDENT: 'Acidente de trajeto',
};

export const INCIDENT_STATUS: StatusBadgeMap<HsIncidentStatus> = {
  REPORTED: { label: 'Reportado', cls: WARN },
  UNDER_ANALYSIS: { label: 'Em análise', cls: INFO },
  INVESTIGATING: { label: 'Em investigação', cls: INFO },
  ACTIONS_IN_PROGRESS: { label: 'Ações em curso', cls: INFO },
  CLOSED: { label: 'Encerrado', cls: OK },
};

export const INCIDENT_FLOW: HsIncidentStatus[] = [
  'REPORTED',
  'UNDER_ANALYSIS',
  'INVESTIGATING',
  'ACTIONS_IN_PROGRESS',
  'CLOSED',
];

export const PERSON_ROLE: Record<HsPersonRole, string> = {
  INJURED: 'Sinistrado',
  WITNESS: 'Testemunha',
  INVOLVED: 'Envolvido',
};

export const PPE_CATEGORY: Record<HsPpeCategory, string> = {
  HEAD: 'Cabeça',
  EYES: 'Olhos',
  HEARING: 'Auditiva',
  RESPIRATORY: 'Respiratória',
  HANDS: 'Mãos',
  FEET: 'Pés',
  FALL: 'Queda',
  CLOTHING: 'Vestuário',
  OTHER: 'Outros',
};

export const PPE_ASSIGNMENT_STATUS: StatusBadgeMap<HsPpeAssignmentStatus> = {
  ACTIVE: { label: 'Em uso', cls: OK },
  RETURNED: { label: 'Devolvido', cls: MUTED },
  REPLACED: { label: 'Substituído', cls: MUTED },
  LOST: { label: 'Perdido', cls: BAD },
};

export const TRAINING_STATUS: StatusBadgeMap<HsTrainingStatus> = {
  VALID: { label: 'Em dia', cls: OK },
  EXPIRING: { label: 'A vencer', cls: WARN },
  EXPIRED: { label: 'Vencida', cls: BAD },
  NEVER: { label: 'Nunca realizada', cls: MUTED },
};

export const WELLBEING_CATEGORY: Record<HsWellbeingCategory, string> = {
  PHYSICAL_ACTIVITY: 'Atividade física',
  NUTRITION: 'Nutrição',
  MENTAL_HEALTH: 'Saúde mental',
  STRESS: 'Gestão de stress',
  ERGONOMICS: 'Ergonomia',
  PREVENTION: 'Prevenção',
  FAMILY_SUPPORT: 'Apoio familiar e social',
};

export const STAFF_ROLE: Record<HsStaffRole, string> = {
  OCCUPATIONAL_DOCTOR: 'Médico do trabalho',
  SAFETY_TECHNICIAN: 'Técnico de SST',
  COMMITTEE_MEMBER: 'Comissão de SST',
};

export const SEMAPHORE: StatusBadgeMap<HsSemaphore> = {
  GREEN: { label: 'Dentro da meta', cls: OK },
  AMBER: { label: 'Atenção', cls: WARN },
  RED: { label: 'Acima da meta', cls: BAD },
  NONE: { label: 'Sem meta', cls: MUTED },
};

/** Rótulos dos indicadores (metas e semáforo). */
export const INDICATOR_LABEL: Record<string, string> = {
  frequencyRate: 'Taxa de frequência',
  severityRate: 'Taxa de gravidade',
  incidenceRate: 'Índice de incidência',
  inspectionsCompletionPct: 'Inspeções realizadas (%)',
  findingsClosedPct: 'Não conformidades fechadas (%)',
  actionsOnTimePct: 'Ações concluídas no prazo (%)',
  trainingCompliancePct: 'Conformidade de formação (%)',
  examCompliancePct: 'Conformidade de exames (%)',
  ppeCompliancePct: 'Conformidade de EPI (%)',
  policyAcceptancePct: 'Aceitação de políticas (%)',
  criticalRisksControlledPct: 'Riscos críticos com controlo (%)',
};

/** Data local «AAAA-MM-DDTHH:mm» (input datetime-local) → ISO UTC. */
export const localToIso = (v: string): string | undefined =>
  v ? new Date(v).toISOString() : undefined;

export const BRIGADE_ROLE: Record<HsBrigadeRole, string> = {
  COORDINATOR: 'Coordenação',
  FIRE: 'Combate a incêndios',
  FIRST_AID: 'Primeiros socorros',
  EVACUATION: 'Evacuação',
};

export const DRILL_STATUS: StatusBadgeMap<HsDrillStatus> = {
  PLANNED: { label: 'Planeado', cls: WARN },
  DONE: { label: 'Realizado', cls: OK },
  CANCELLED: { label: 'Cancelado', cls: MUTED },
};
