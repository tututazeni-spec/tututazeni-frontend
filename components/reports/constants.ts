// components/reports/constants.ts
// Configuração de categorias, caminhos de API por template e tabs
// do módulo de relatórios. Extraído de
// app/(platform)/reports/page.tsx.
//
// CAT_CONFIG usa os tokens semânticos da fundação de design (Fase A) —
// há 8 categorias mas só 6 intents semânticos disponíveis
// (primary/accent/success/warning/danger/info) + neutral, por isso
// OPERATIONAL e FINANCIAL partilham o token neutral (mesmo padrão de
// reutilização já usado em SurveysTab do engagement, onde DRAFT e
// ARCHIVED partilham o intent neutral).

import {
  Activity,
  BarChart2,
  Brain,
  BookOpen,
  Calendar,
  Clock,
  HeartPulse,
  Landmark,
  LifeBuoy,
  Save,
  Scale,
  Shield,
  Star,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Tab } from './types';

const TOKEN = {
  primary: {
    color: 'text-primary',
    bg: 'bg-primary-subtle',
    bar: 'bg-primary',
  },
  accent: { color: 'text-accent', bg: 'bg-accent-subtle', bar: 'bg-accent' },
  success: {
    color: 'text-success-ink',
    bg: 'bg-success-subtle',
    bar: 'bg-success',
  },
  warning: {
    color: 'text-warning-ink',
    bg: 'bg-warning-subtle',
    bar: 'bg-warning',
  },
  danger: {
    color: 'text-danger-ink',
    bg: 'bg-danger-subtle',
    bar: 'bg-danger',
  },
  info: { color: 'text-info-ink', bg: 'bg-info-subtle', bar: 'bg-info' },
  neutral: {
    color: 'text-ink-muted',
    bg: 'bg-surface-sunken',
    bar: 'bg-ink-faint',
  },
} as const;

export const CAT_CONFIG: Record<
  string,
  { label: string; icon: LucideIcon; color: string; bg: string; bar: string }
> = {
  HR: { label: 'RH & Pessoas', icon: Users, ...TOKEN.primary },
  LEARNING: { label: 'Aprendizagem', icon: BookOpen, ...TOKEN.info },
  PERFORMANCE: { label: 'Desempenho', icon: Star, ...TOKEN.warning },
  TALENT: { label: 'Talento', icon: TrendingUp, ...TOKEN.success },
  ENGAGEMENT: { label: 'Envolvimento', icon: Activity, ...TOKEN.accent },
  COMPLIANCE: { label: 'Conformidade', icon: Shield, ...TOKEN.danger },
  OPERATIONAL: { label: 'Operacional', icon: BarChart2, ...TOKEN.neutral },
  FINANCIAL: { label: 'Financeiro', icon: BarChart2, ...TOKEN.neutral },
  PAYROLL: { label: 'Remuneração', icon: Wallet, ...TOKEN.success },
  ATTENDANCE: { label: 'Assiduidade', icon: Clock, ...TOKEN.info },
  LEAVE: { label: 'Férias e Licenças', icon: Calendar, ...TOKEN.accent },
  RECRUITMENT: { label: 'Recrutamento', icon: UserPlus, ...TOKEN.primary },
  HEALTH_SAFETY: {
    label: 'Saúde e Segurança',
    icon: HeartPulse,
    ...TOKEN.danger,
  },
  LABOUR: { label: 'Relações Laborais', icon: Scale, ...TOKEN.neutral },
  SERVICE_DESK: { label: 'Atendimento', icon: LifeBuoy, ...TOKEN.info },
  PLANNING: { label: 'Planeamento', icon: Target, ...TOKEN.primary },
  ROI: { label: 'ROI e Impacto', icon: TrendingUp, ...TOKEN.success },
  REGULATORY: { label: 'Regulamentares', icon: Landmark, ...TOKEN.warning },
};

export const REPORT_PATHS: Record<string, string> = {
  headcount: `/reports/hr/headcount`,
  turnover: `/reports/hr/turnover`,
  training: `/reports/learning/training`,
  'skill-gap': `/reports/learning/skill-gap`,
  performance: `/reports/performance`,
  evaluations: `/reports/evaluations`,
  talent: `/reports/talent`,
  engagement: `/reports/engagement`,
  compliance: `/reports/compliance`,
  usage: `/reports/operational/usage`,
};

export const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'hub', label: 'Central de Relatórios', icon: BarChart2 },
  { id: 'saved', label: 'Meus Relatórios', icon: Save },
  { id: 'insights', label: 'Análises de IA', icon: Brain },
];
