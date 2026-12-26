// components/integracoes/constants.ts
// Navegação, perfis e rótulos (PT) do módulo 19. Os perfis espelham src/integrations/int.constants.ts
// (INT_READ_ROLES, INT_HR_ROLES) — comparar sempre antes de alargar.

import {
  Activity,
  Banknote,
  BarChart3,
  CalendarDays,
  Fingerprint,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Mail,
  Plug,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import { ADMIN_ROLES, type Role } from '@/lib/roles';
import type { ConnectorCategory, IntTabId } from './types';

/** INT_READ_ROLES (backend). */
export const INT_READ_ROLES: readonly Role[] = [
  'ADMIN',
  'RH',
  'DIRECTOR',
  'AUDITOR',
];
/** INT_ADMIN_ROLES (backend): conectores, API, e-mail, sincronização. */
export const INT_ADMIN_ROLES: readonly Role[] = ['ADMIN'];
/** INT_HR_ROLES (backend): financeira, bancária (preparar), biometria. */
export const INT_HR_ROLES: readonly Role[] = ADMIN_ROLES;

export type BadgeIntent = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type BadgeMap = Record<string, { label: string; intent: BadgeIntent }>;

export interface IntTab extends PillTabItem {
  id: IntTabId;
  roles: readonly Role[];
}

export const TABS: IntTab[] = [
  {
    id: 'overview',
    label: 'Painel',
    hint: 'Resumo',
    icon: LayoutDashboard,
    roles: INT_READ_ROLES,
  },
  {
    id: 'api',
    label: 'API Management',
    hint: '19.1',
    icon: KeyRound,
    roles: INT_READ_ROLES,
  },
  {
    id: 'connectors',
    label: 'Conectores',
    hint: '19.4',
    icon: Plug,
    roles: INT_READ_ROLES,
  },
  {
    id: 'finance',
    label: 'Financeira',
    hint: '19.5',
    icon: Wallet,
    roles: INT_HR_ROLES,
  },
  {
    id: 'bank',
    label: 'Bancária',
    hint: '19.6',
    icon: Banknote,
    roles: INT_HR_ROLES,
  },
  {
    id: 'email',
    label: 'E-mail',
    hint: '19.7',
    icon: Mail,
    roles: INT_READ_ROLES,
  },
  {
    id: 'calendar',
    label: 'Calendário',
    hint: '19.8',
    icon: CalendarDays,
    roles: INT_READ_ROLES,
  },
  {
    id: 'lms',
    label: 'LMS externo',
    hint: '19.9',
    icon: GraduationCap,
    roles: INT_READ_ROLES,
  },
  {
    id: 'bi',
    label: 'BI',
    hint: '19.10',
    icon: BarChart3,
    roles: INT_READ_ROLES,
  },
  {
    id: 'biometric',
    label: 'Biometria',
    hint: '19.11',
    icon: Fingerprint,
    roles: INT_READ_ROLES,
  },
  {
    id: 'sync',
    label: 'Sincronização',
    hint: '19.12',
    icon: RefreshCw,
    roles: INT_READ_ROLES,
  },
];

export const TAB_ICON_FALLBACK = Activity;

export const CATEGORY_LABEL: Record<ConnectorCategory, string> = {
  ERP: 'ERP / Financeira',
  BANK: 'Banco',
  EMAIL: 'E-mail',
  CALENDAR: 'Calendário',
  LMS: 'LMS externo',
  BI: 'BI',
  BIOMETRIC: 'Biometria',
};

/** Categoria do conector → aba onde se trabalha com ele. */
export const CATEGORY_TAB: Record<ConnectorCategory, IntTabId> = {
  ERP: 'finance',
  BANK: 'bank',
  EMAIL: 'email',
  CALENDAR: 'calendar',
  LMS: 'lms',
  BI: 'bi',
  BIOMETRIC: 'biometric',
};

export const CONNECTOR_STATUS: BadgeMap = {
  ACTIVE: { label: 'Ativo', intent: 'success' },
  INACTIVE: { label: 'Inativo', intent: 'neutral' },
  ERROR: { label: 'Com erro', intent: 'danger' },
};

export const SYNC_STATUS: BadgeMap = {
  PENDING: { label: 'Pendente', intent: 'neutral' },
  RUNNING: { label: 'Em curso', intent: 'info' },
  COMPLETED: { label: 'Concluída', intent: 'success' },
  PARTIAL: { label: 'Parcial', intent: 'warning' },
  FAILED: { label: 'Falhou', intent: 'danger' },
};

export const BATCH_STATUS: BadgeMap = {
  DRAFT: { label: 'Rascunho', intent: 'neutral' },
  APPROVED: { label: 'Aprovado', intent: 'info' },
  SENT: { label: 'Enviado', intent: 'info' },
  CONFIRMED: { label: 'Confirmado', intent: 'success' },
  PARTIAL: { label: 'Parcial', intent: 'warning' },
  REJECTED: { label: 'Rejeitado', intent: 'danger' },
};

export const ENTITY_LABEL: Record<string, string> = {
  POSTINGS: 'Lançamentos contabilísticos',
  PAYMENTS: 'Pagamentos',
  PAYMENT_RETURN: 'Retorno do banco',
  LMS_RESULTS: 'Resultados de LMS',
  ATTENDANCE_EVENTS: 'Marcações de ponto',
};

export const CONFLICT_LABEL: Record<string, string> = {
  INNOVA: 'O INNOVA manda',
  EXTERNAL: 'O sistema externo manda',
  MANUAL: 'Revisão manual',
};

export const BRANDS: readonly string[] = [
  'ZKTECO',
  'HIKVISION',
  'SUPREMA',
  'OTHER',
];
export const BRAND_LABEL: Record<string, string> = {
  ZKTECO: 'ZKTeco',
  HIKVISION: 'Hikvision',
  SUPREMA: 'Suprema',
  OTHER: 'Outra marca',
};
export const MODE_LABEL: Record<string, string> = {
  PUSH: 'PUSH (o relógio envia)',
  PULL: 'PULL (o INNOVA consulta)',
  LOCAL_AGENT: 'Agente local',
};
