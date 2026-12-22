// components/administracao/constants.ts
// Navegação, perfis e rótulos (PT) do módulo 20. Os perfis espelham src/administration/adm.constants.ts
// — comparar sempre antes de alargar. «Super Admin» = ADMIN com `isSuperAdmin` (não é um papel).

import {
  Activity,
  Building2,
  FileText,
  FileUp,
  GitBranch,
  Globe2,
  LayoutDashboard,
  ListPlus,
  MapPin,
  Network,
  Sliders,
  SlidersHorizontal,
  Workflow,
} from 'lucide-react';
import type { PillTabItem } from '@/components/ui/PillTabs';
import { ADMIN_ROLES, type Role } from '@/lib/roles';
import { t } from './i18n';
import type { AdmTabId } from './types';

/** ADM_READ_ROLES (backend). */
export const ADM_READ_ROLES: readonly Role[] = [
  'ADMIN',
  'RH',
  'DIRECTOR',
  'AUDITOR',
];
/** ADM_MANAGE_ROLES (backend): administrar a própria empresa. */
export const ADM_MANAGE_ROLES: readonly Role[] = ADMIN_ROLES;

export interface AdmTab extends PillTabItem {
  id: AdmTabId;
  roles: readonly Role[];
  /** Só o Super Admin da plataforma vê esta aba. */
  superAdminOnly?: boolean;
}

export const TABS: AdmTab[] = [
  {
    id: 'overview',
    label: 'Painel',
    hint: 'Resumo',
    icon: LayoutDashboard,
    roles: ADM_READ_ROLES,
  },
  {
    id: 'companies',
    label: 'Empresas',
    hint: '20.1',
    icon: Building2,
    roles: ADM_READ_ROLES,
  },
  {
    id: 'departments',
    label: 'Departamentos',
    hint: '20.2',
    icon: Network,
    roles: ADM_READ_ROLES,
  },
  {
    id: 'units',
    label: 'Unidades',
    hint: '20.3',
    icon: GitBranch,
    roles: ADM_READ_ROLES,
  },
  {
    id: 'locations',
    label: 'Localizações',
    hint: '20.4',
    icon: MapPin,
    roles: ADM_READ_ROLES,
  },
  {
    id: 'global',
    label: 'Configurações globais',
    hint: '20.5',
    icon: Globe2,
    roles: ['ADMIN'],
    superAdminOnly: true,
  },
  {
    id: 'modules',
    label: 'Módulos',
    hint: '20.6',
    icon: Sliders,
    roles: ADM_READ_ROLES,
  },
  {
    id: 'forms',
    label: 'Formulários',
    hint: '20.7',
    icon: Workflow,
    roles: ADM_MANAGE_ROLES,
  },
  {
    id: 'fields',
    label: 'Campos personalizados',
    hint: '20.8',
    icon: ListPlus,
    roles: ADM_MANAGE_ROLES,
  },
  {
    id: 'templates',
    label: 'Modelos',
    hint: '20.9',
    icon: FileText,
    roles: ADM_MANAGE_ROLES,
  },
  {
    id: 'transfer',
    label: 'Importação e exportação',
    hint: '20.10',
    icon: FileUp,
    roles: ADM_MANAGE_ROLES,
  },
  {
    id: 'releases',
    label: 'Versões',
    hint: '20.11',
    icon: SlidersHorizontal,
    roles: ['ADMIN'],
    superAdminOnly: true,
  },
  {
    id: 'monitoring',
    label: 'Monitorização',
    hint: '20.12',
    icon: Activity,
    roles: ['ADMIN'],
    superAdminOnly: true,
  },
];

/** Mapa de rótulos PT cujas leituras (incl. Object.entries) saem já traduzidas para o idioma atual. */
function translated(raw: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of Object.keys(raw)) {
    Object.defineProperty(out, k, { enumerable: true, get: () => t(raw[k]) });
  }
  return out;
}

export const ACCOUNT_STATUS_LABEL: Record<string, string> = translated({
  ACTIVE: 'Ativa',
  SUSPENDED: 'Suspensa',
  CLOSED: 'Encerrada',
});
export const UNIT_TYPE_LABEL: Record<string, string> = translated({
  HEADQUARTERS: 'Sede',
  BRANCH: 'Filial',
  REMOTE: 'Remota',
  PROJECT: 'Projeto',
});
export const FACILITY_TYPE_LABEL: Record<string, string> = translated({
  OFFICE: 'Escritório',
  WAREHOUSE: 'Armazém',
  FACTORY: 'Fábrica',
  TRAINING_ROOM: 'Sala de formação',
  OTHER: 'Outra',
});
export const FIELD_TYPE_LABEL: Record<string, string> = translated({
  TEXT: 'Texto',
  LONG_TEXT: 'Texto longo',
  NUMBER: 'Número',
  DATE: 'Data',
  LIST: 'Lista de opções',
  BOOLEAN: 'Sim / Não',
});
export const ENTITY_LABEL: Record<string, string> = translated({
  USER: 'Colaborador',
  COURSE: 'Curso',
  DEPARTMENT: 'Departamento',
  UNIT: 'Unidade',
  CONTRACT: 'Contrato',
  DEPARTMENTS: 'Departamentos',
  UNITS: 'Unidades',
  FACILITIES: 'Instalações',
  USERS: 'Colaboradores',
});
export const FORM_MODULE_LABEL: Record<string, string> = translated({
  RECRUITMENT: 'Recrutamento',
  ONBOARDING: 'Integração',
  EVALUATION: 'Avaliações',
  INCIDENTS: 'Incidentes',
  INTERNAL_REQUESTS: 'Pedidos internos',
  SURVEYS: 'Inquéritos',
});
export const FORM_STATUS_LABEL: Record<string, string> = translated({
  DRAFT: 'Rascunho',
  PUBLISHED: 'Publicado',
  ARCHIVED: 'Arquivado',
});
export const TEMPLATE_KIND_LABEL: Record<string, string> = translated({
  DOCUMENT: 'Documento',
  EMAIL: 'E-mail',
  CERTIFICATE: 'Certificado',
});
export const LOCALE_LABEL: Record<string, string> = {
  pt: 'Português',
  en: 'English',
  fr: 'Français',
};
export const TRANSFER_STATUS_LABEL: Record<string, string> = translated({
  PENDING: 'Pendente',
  VALIDATED: 'Validada',
  RUNNING: 'A processar',
  DONE: 'Concluída',
  FAILED: 'Falhou',
});
export const RELEASE_STATUS_LABEL: Record<string, string> = translated({
  PLANNED: 'Planeada',
  PUBLISHED: 'Publicada',
  REVERTED: 'Revertida',
});
export const SERVICE_STATUS_INTENT: Record<
  string,
  'success' | 'warning' | 'danger' | 'neutral'
> = {
  NORMAL: 'success',
  ATENCAO: 'warning',
  DEGRADADO: 'warning',
  CRITICO: 'danger',
  INDISPONIVEL: 'danger',
};
