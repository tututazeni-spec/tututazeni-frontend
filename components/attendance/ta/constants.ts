// components/attendance/ta/constants.ts
// Navegação e perfis do módulo Time & Attendance. Os perfis espelham
// src/attendance/core/ta.constants.ts no backend.

import {
  AlarmClock,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  Clock,
  Hourglass,
  Layers,
  LayoutGrid,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import { ADMIN_ROLES, EVAL_CREATOR_ROLES, type Role } from '@/lib/roles';
import type { TaTabId } from './types';

/** TA_ADMIN_ROLES (backend): configuração, fecho de período, ajustes — ADMIN e RH. */
export const TA_ADMIN_ROLES: readonly Role[] = ADMIN_ROLES;
/** TA_MANAGER_ROLES (backend): chefia — decide sobre a sua equipa (âmbito aplicado no serviço). */
export const TA_MANAGER_ROLES: readonly Role[] = EVAL_CREATOR_ROLES;
/** TA_READ_ROLES (backend): chefia + auditoria (só leitura). */
export const TA_READ_ROLES: readonly Role[] = [...TA_MANAGER_ROLES, 'AUDITOR'];

export interface TaTab extends PillTabItem {
  id: TaTabId;
  icon: LucideIcon;
  /** Omitido = todos os perfis autenticados. */
  roles?: readonly Role[];
}

export const TABS: TaTab[] = [
  {
    id: 'clock',
    label: 'Registo de ponto',
    hint: 'Entradas, saídas e intervalos',
    icon: Clock,
  },
  {
    id: 'records',
    label: 'Assiduidade',
    hint: 'Presenças, atrasos e faltas',
    icon: ClipboardList,
  },
  {
    id: 'schedules',
    label: 'Horários',
    hint: 'Individuais e colectivos',
    icon: AlarmClock,
    roles: TA_READ_ROLES,
  },
  { id: 'shifts', label: 'Turnos', hint: 'Escalas e rotação', icon: Layers },
  {
    id: 'overtime',
    label: 'Trabalho extraordinário',
    hint: 'Pedidos e aprovação',
    icon: Hourglass,
  },
  {
    id: 'calendar',
    label: 'Calendário de ausências',
    hint: 'Individual e departamental',
    icon: CalendarDays,
  },
  {
    id: 'timebank',
    label: 'Banco de horas',
    hint: 'Saldo e compensação',
    icon: CalendarRange,
  },
  {
    id: 'rosters',
    label: 'Escalas',
    hint: 'Equipas e cobertura',
    icon: LayoutGrid,
  },
  {
    id: 'control',
    label: 'Controlo',
    hint: 'Alertas e relatórios',
    icon: ShieldAlert,
    roles: TA_READ_ROLES,
  },
];
