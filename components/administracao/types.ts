// components/administracao/types.ts
// Tipos do módulo 20 — Administração da Plataforma (espelham as respostas de src/administration/).

export type AdmTabId =
  | 'overview'
  | 'companies'
  | 'departments'
  | 'units'
  | 'locations'
  | 'global'
  | 'modules'
  | 'forms'
  | 'fields'
  | 'templates'
  | 'transfer'
  | 'releases'
  | 'monitoring';

export interface Paged<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface AdmOverview {
  superAdmin: boolean;
  stats: {
    companies: number | null;
    departments: number;
    units: number;
    facilities: number;
    users: number;
    importsLast30Days: number;
    customFields: number;
    publishedForms: number;
    templates: number;
  };
  currentVersion: string | null;
  maintenance: {
    start: string | null;
    end: string | null;
    active: boolean;
  } | null;
}

// ─── 20.1 Empresas ───────────────────────────────────────────────────────
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'CLOSED';
export interface Company {
  id: string;
  tenantCode: string;
  tenantName: string;
  plan: string;
  isActive: boolean;
  accountStatus: AccountStatus;
  parentTenantId: string | null;
  nif: string | null;
  sector: string | null;
  country: string | null;
  address: string | null;
  phone: string | null;
  contactEmail: string | null;
  website: string | null;
  logoUrl: string | null;
  defaultLanguage: string;
  defaultTimezone: string;
  defaultCurrency: string;
  maxUsers: number;
  isOwn?: boolean;
  userCount?: number | null;
  subsidiaries?: {
    id: string;
    tenantName: string;
    accountStatus: AccountStatus;
  }[];
}
export interface CompanyList {
  data: Company[];
  meta: { total: number; superAdmin: boolean };
}
export type CompanyPatch = Partial<
  Pick<
    Company,
    | 'tenantName'
    | 'nif'
    | 'sector'
    | 'country'
    | 'address'
    | 'phone'
    | 'contactEmail'
    | 'website'
    | 'defaultTimezone'
    | 'defaultCurrency'
    | 'defaultLanguage'
    | 'logoUrl'
  >
> & { parentTenantId?: string };
export interface CompanyCreate {
  tenantCode: string;
  tenantName: string;
  nif?: string;
  sector?: string;
  country?: string;
  contactEmail?: string;
  defaultLanguage?: string;
}

// ─── 20.3 Unidades ───────────────────────────────────────────────────────
export type UnitType = 'HEADQUARTERS' | 'BRANCH' | 'REMOTE' | 'PROJECT';
export interface OrgUnit {
  id: number;
  code: string;
  name: string;
  type: UnitType;
  parentId: number | null;
  managerId: number | null;
  facilityId: string | null;
  province: string | null;
  city: string | null;
  country: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  employeeCount: number;
  departmentCount: number;
}
export interface OrgUnitNode extends OrgUnit {
  children: OrgUnitNode[];
}
export interface OrgUnitBody {
  name: string;
  code: string;
  type: UnitType;
  parentId?: number;
  province?: string;
  city?: string;
  country?: string;
  address?: string;
  phone?: string;
  email?: string;
}

// ─── 20.4 Localizações ───────────────────────────────────────────────────
export interface GeoCountry {
  id: string;
  code: string;
  name: string;
  bloc: string | null;
}
export interface GeoProvince {
  id: string;
  countryId: string;
  name: string;
}
export interface GeoCity {
  id: string;
  provinceId: string;
  name: string;
}
export type FacilityType =
  'OFFICE' | 'WAREHOUSE' | 'FACTORY' | 'TRAINING_ROOM' | 'OTHER';
export interface Facility {
  id: string;
  name: string;
  type: FacilityType;
  cityId: string | null;
  cityName: string | null;
  provinceName: string | null;
  countryName: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  capacity: number | null;
  isActive: boolean;
}
export interface FacilityBody {
  name: string;
  type: FacilityType;
  cityId?: string;
  address?: string;
  capacity?: number;
  latitude?: number;
  longitude?: number;
  isActive?: boolean;
}

// ─── 20.5 / 20.6 Configurações ───────────────────────────────────────────
export type SettingScalar = string | number | boolean;
export interface SettingItem {
  key: string;
  label: string;
  description: string;
  type: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'ENUM';
  options: string[] | null;
  min: number | null;
  max: number | null;
  default: SettingScalar;
  value: SettingScalar;
  isDefault: boolean;
}
export interface GlobalSettings {
  groups: { group: string; label: string; items: SettingItem[] }[];
}
export interface ModuleRow {
  module: string;
  label: string;
  subject: string;
  enabled: boolean;
  licensed: boolean;
  planAllowed: boolean;
  settingsCount: number;
  customized: number;
}
export interface ModuleList {
  data: ModuleRow[];
}
export interface ModuleDetail {
  module: string;
  label: string;
  items: SettingItem[];
}

// ─── 20.7 Formulários ────────────────────────────────────────────────────
export type FormFieldType =
  'TEXT' | 'LONG_TEXT' | 'NUMBER' | 'DATE' | 'LIST' | 'BOOLEAN';
export interface FormFieldDef {
  key: string;
  type: FormFieldType;
  label: string;
  required?: boolean;
  options?: string[];
  min?: number;
  max?: number;
  showIf?: { field: string; equals: string | number | boolean };
}
export interface FormSectionDef {
  title: string;
  fields: FormFieldDef[];
}
export interface FormSchemaDef {
  sections: FormSectionDef[];
}
export type FormStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export interface FormRow {
  id: string;
  rootId: string;
  version: number;
  name: string;
  module: string | null;
  status: FormStatus;
  createdAt: string;
  publishedAt: string | null;
  submissionCount: number;
}
export interface FormDetail extends Omit<FormRow, 'submissionCount'> {
  schema: FormSchemaDef;
}
export interface FormBody {
  name: string;
  module?: string;
  schema: FormSchemaDef;
}

// ─── 20.8 Campos personalizados ──────────────────────────────────────────
export type CustomFieldType = 'TEXT' | 'NUMBER' | 'DATE' | 'LIST' | 'BOOLEAN';
export type CustomFieldEntity =
  'USER' | 'COURSE' | 'DEPARTMENT' | 'UNIT' | 'CONTRACT';
export interface CustomFieldDef {
  id: string;
  entity: CustomFieldEntity;
  key: string;
  label: string;
  type: CustomFieldType;
  options: string[] | null;
  required: boolean;
  sensitive: boolean;
  position: number;
  isActive: boolean;
}
export interface CustomFieldBody {
  entity: CustomFieldEntity;
  key: string;
  label: string;
  type: CustomFieldType;
  options?: string[];
  required?: boolean;
  sensitive?: boolean;
  position?: number;
}
export interface CustomFieldValues {
  fields: {
    id: string;
    key: string;
    label: string;
    type: CustomFieldType;
    options: string[] | null;
    required: boolean;
    sensitive: boolean;
    value: SettingScalar | null;
  }[];
}

// ─── 20.9 Modelos ────────────────────────────────────────────────────────
export type TemplateKind = 'DOCUMENT' | 'EMAIL' | 'CERTIFICATE';
export interface TemplateRow {
  id: string;
  tenantId: string | null;
  kind: TemplateKind;
  code: string;
  name: string;
  locale: 'pt' | 'en' | 'fr';
  status: 'ACTIVE' | 'INACTIVE';
  version: number;
  updatedAt: string;
  isGlobal: boolean;
}
export interface TemplateDetail extends TemplateRow {
  subject: string | null;
  body: string;
  versions: {
    version: number;
    createdAt: string;
    createdById: number | null;
  }[];
}
export interface TemplateVariable {
  key: string;
  label: string;
  sample: string;
}
export interface TemplateBody {
  kind: TemplateKind;
  code: string;
  name: string;
  locale: 'pt' | 'en' | 'fr';
  subject?: string;
  body: string;
  global?: boolean;
}

// ─── 20.10 Importação / exportação ───────────────────────────────────────
export type TransferEntity = 'DEPARTMENTS' | 'UNITS' | 'FACILITIES' | 'USERS';
export type TransferStatus =
  'PENDING' | 'VALIDATED' | 'RUNNING' | 'DONE' | 'FAILED';
export interface TransferJob {
  id: string;
  direction: 'IMPORT' | 'EXPORT';
  entity: TransferEntity;
  format: 'CSV' | 'XLSX';
  status: TransferStatus;
  mode: 'SKIP' | 'UPDATE' | null;
  totalRows: number | null;
  okRows: number | null;
  errorRows: number | null;
  createdAt: string;
  finishedAt: string | null;
  errors?: { line: number; field?: string; message: string }[];
}
export interface ImportValidation {
  jobId: string;
  totalRows: number;
  toCreate: number;
  toUpdate: number;
  toSkip: number;
  errorRows: number;
  errors: { line: number; field?: string; message: string }[];
  columns: string[];
}
export interface ImportBody {
  entity: TransferEntity;
  format: 'CSV' | 'XLSX';
  content: string;
  mode: 'SKIP' | 'UPDATE';
}

// ─── 20.11 Versões ───────────────────────────────────────────────────────
export interface ReleaseNotes {
  pt?: string;
  en?: string;
  fr?: string;
}
export interface Release {
  id: string;
  version: string;
  channel: 'STABLE' | 'BETA';
  notes: ReleaseNotes;
  status: 'PLANNED' | 'PUBLISHED' | 'REVERTED';
  publishedAt: string | null;
  minAppVersion: string | null;
  maintenanceStart: string | null;
  maintenanceEnd: string | null;
}
export interface ReleaseList {
  data: Release[];
  current: string | null;
}
export interface ReleaseBody {
  version: string;
  channel?: 'STABLE' | 'BETA';
  notes: ReleaseNotes;
  minAppVersion?: string;
  maintenanceStart?: string;
  maintenanceEnd?: string;
}
export interface FeatureFlag {
  id: string;
  key: string;
  tenantId: string;
  scope: 'GLOBAL' | 'COMPANY';
  enabled: boolean;
  rollout: number | null;
}

// ─── 20.12 Monitorização ─────────────────────────────────────────────────
export interface MonitoringOverview {
  generatedAt: string;
  overall: { status: string; statusLabel: string; reasons: string[] };
  services: {
    key: string;
    label: string;
    group: string;
    status: string;
    statusLabel: string;
    latencyMs: number | null;
    detail: string;
    uptimePercent24h: number | null;
  }[];
  usage: {
    id: string;
    name: string;
    status: AccountStatus;
    plan: string;
    maxUsers: number;
    users: number | null;
    activeUsers: number | null;
  }[];
  release: {
    latest: string | null;
    minAppVersion: string | null;
    maintenance: {
      start: string | null;
      end: string | null;
      active: boolean;
    } | null;
  };
  note: string;
}
