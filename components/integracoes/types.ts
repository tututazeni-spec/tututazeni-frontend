// components/integracoes/types.ts
// Tipos do módulo 19 — Integrações e Gestão de API. Espelham as respostas de src/integrations/.

export type IntTabId =
  | 'overview'
  | 'api'
  | 'connectors'
  | 'finance'
  | 'bank'
  | 'email'
  | 'calendar'
  | 'lms'
  | 'bi'
  | 'biometric'
  | 'sync';

export interface Paged<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface IntOverview {
  connectors: number;
  activeConnectors: number;
  errorConnectors: number;
  failedJobs7d: number;
  lastSyncAt: string | null;
  lastSyncEntity: string | null;
  apiCallsToday: number;
  paymentsPendingSend: number | null;
  devicesOffline: number;
  unmatchedPunches: number;
}

// ─── 19.4 Conectores ──────────────────────────────────────────────────────
export type ConnectorCategory =
  'ERP' | 'BANK' | 'EMAIL' | 'CALENDAR' | 'LMS' | 'BI' | 'BIOMETRIC';

export interface ConnectorField {
  key: string;
  label: string;
  type: 'text' | 'url' | 'number' | 'select' | 'boolean';
  secret?: boolean;
  required?: boolean;
  options?: string[];
  help?: string;
}

export interface CatalogEntry {
  code: string;
  category: ConnectorCategory;
  name: string;
  description: string;
  level: 1 | 2;
  available: boolean;
  network: boolean;
  fields: ConnectorField[];
}

export type ConnectorStatus = 'INACTIVE' | 'ACTIVE' | 'ERROR';

export interface Connector {
  id: string;
  code: string;
  category: ConnectorCategory;
  name: string;
  status: ConnectorStatus;
  config: Record<string, string | number | boolean>;
  secrets: Record<string, string>;
  consecutiveFailures: number;
  lastTestAt: string | null;
  lastTestOk: boolean | null;
  lastTestMessage: string | null;
  syncFrequencyMinutes: number | null;
  conflictPolicy: 'INNOVA' | 'EXTERNAL' | 'MANUAL';
  level: 1 | 2;
  createdAt: string;
}

export interface ConnectorBody {
  code?: string;
  name?: string;
  config?: Record<string, string | number | boolean>;
  conflictPolicy?: string;
  syncFrequencyMinutes?: number;
}

export interface TestResult {
  ok: boolean;
  message: string;
}

// ─── 19.1 API ─────────────────────────────────────────────────────────────
export interface ApiOverview {
  activeKeys: number;
  expiringSoon: number;
  webhooks: number;
  failedDeliveries: number;
  callsToday: number;
}

export interface ApiUsage {
  days: number;
  totalCalls: number;
  avgDurationMs: number;
  errorCalls: number;
  perDay: { day: string; calls: number; errors: number }[];
  topRoutes: {
    method: string;
    route: string;
    calls: number;
    avgDurationMs: number;
  }[];
  perKey: {
    apiKeyId: number | null;
    name: string | null;
    preview: string | null;
    calls: number;
  }[];
}

export interface ApiDocs {
  basePath: string;
  swaggerPath: string;
  authHeader: string;
  scopes: { scope: string; description: string }[];
  defaultRateLimitPerMinute: number;
  signatureHeader: string;
  notes: string[];
}

export interface WebhookRow {
  id: number;
  name: string;
  url: string;
  events: string[];
  active: boolean;
  deliveredCount?: number;
  failedCount?: number;
}

export interface WebhookDelivery {
  id: string;
  event: string;
  status: string;
  attempts: number;
  responseCode?: number | null;
  createdAt: string;
}

// ─── 19.12 Sincronização ──────────────────────────────────────────────────
export type SyncStatus =
  'PENDING' | 'RUNNING' | 'COMPLETED' | 'PARTIAL' | 'FAILED';

export interface SyncJob {
  id: string;
  connectorId: string | null;
  direction: 'PUSH' | 'PULL';
  entity: string;
  trigger: string;
  status: SyncStatus;
  totalItems: number | null;
  okItems: number | null;
  errorItems: number | null;
  attempts: number;
  maxAttempts: number;
  nextAttemptAt: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  error: string | null;
  createdAt: string;
}

export interface SyncItemError {
  id: string;
  jobId: string;
  reference: string | null;
  field: string | null;
  message: string;
  resolved: boolean;
}

export interface SyncJobDetail extends SyncJob {
  errors: SyncItemError[];
  summary: Record<string, unknown> | null;
}

export interface SyncMapping {
  id: string;
  connectorId: string;
  entity: string;
  internalId: string;
  externalId: string;
}

// ─── 19.5 Financeira ──────────────────────────────────────────────────────
export interface FinanceRun {
  id: number;
  period: string;
  status: string;
  employeeCount: number | null;
  totalNet: number | null;
  sent: boolean;
}

export interface PostingLine {
  departmentId: number;
  department: string;
  costCenter: string | null;
  accountKey: string;
  account: string | null;
  side: 'DEBIT' | 'CREDIT';
  amount: string;
  description: string;
}

export interface PostingsPreview {
  payrollRunId: number;
  period: string;
  runStatus: string;
  connector: { id: string; name: string; code: string };
  lines: PostingLine[];
  totalDebit: string;
  totalCredit: string;
  balanced: boolean;
  issues: string[];
  missingMappings: string[];
  ready: boolean;
  runApproved: boolean;
}

export interface MappingSheet {
  accounts: {
    key: string;
    label: string;
    side: 'DEBIT' | 'CREDIT';
    externalId: string;
  }[];
  departments: {
    id: number;
    name: string;
    defaultCostCenter: string | null;
    externalId: string;
  }[];
}

export interface FileResult {
  filename: string;
  content: string;
  hash: string;
}

// ─── 19.6 Bancária ────────────────────────────────────────────────────────
export type BatchStatus =
  'DRAFT' | 'APPROVED' | 'SENT' | 'CONFIRMED' | 'PARTIAL' | 'REJECTED';

export interface PaymentBatch {
  id: string;
  reference: string;
  type: string;
  status: BatchStatus;
  totalAmount: string;
  currency: string;
  totalLines: number;
  payrollRunId: number | null;
  preparedById: number;
  approvedById: number | null;
  approvedAt: string | null;
  sentAt: string | null;
  fileGenerated: boolean;
  fileHash: string | null;
  returnImportedAt: string | null;
  createdAt: string;
}

export interface PaymentBatchDetail extends PaymentBatch {
  lines: {
    id: string;
    userId: number;
    fullName: string | null;
    iban: string;
    amount: string;
    status: 'PENDING' | 'PAID' | 'REJECTED';
    rejectionReason: string | null;
  }[];
  excluded: { userId: number; fullName: string; reason: string }[];
  paid: number;
  rejected: number;
}

export interface ReturnResult {
  status: BatchStatus;
  paid: number;
  rejected: number;
  pending: number;
  errors: { reference: string; message: string }[];
}

// ─── 19.7 E-mail ──────────────────────────────────────────────────────────
export interface EmailSummary {
  activeConnector: { id: string; name: string; code: string } | null;
  sentToday: number;
  failedToday: number;
  suppressed: number;
  dailyLimit: number | null;
  dnsHints: { type: string; host: string; purpose: string; example: string }[];
}

export interface EmailLogRow {
  id: string;
  provider: string;
  toAddress: string;
  subject: string;
  status: 'SENT' | 'FAILED' | 'SUPPRESSED';
  error: string | null;
  createdAt: string;
}

export interface Suppression {
  id: string;
  email: string;
  reason: string;
  createdAt: string;
}

// ─── 19.8 Calendário ──────────────────────────────────────────────────────
export interface CalendarFeed {
  id: string;
  scope: 'MINE' | 'COMPANY';
  createdAt: string;
  lastUsedAt: string | null;
}

export interface CalendarSummary {
  activeFeeds: number;
  users: number;
  usedLast7Days: number;
}

export interface CreatedFeed {
  id: string;
  scope: 'MINE' | 'COMPANY';
  path: string;
}

// ─── 19.9 LMS ─────────────────────────────────────────────────────────────
export interface LmsSummary {
  total: number;
  applied: number;
  unmatched: number;
  connector: { id: string; name: string } | null;
}

export interface LmsResult {
  id: string;
  externalUserId: string;
  externalCourseId: string;
  userId: number | null;
  courseId: number | null;
  userName: string | null;
  courseTitle: string | null;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'FAILED';
  score: number | null;
  applied: boolean;
  note: string | null;
  createdAt: string;
}

export interface LmsUnmapped {
  users: { connectorId: string | null; externalId: string; results: number }[];
  courses: {
    connectorId: string | null;
    externalId: string;
    results: number;
  }[];
}

export interface SimpleCourse {
  id: number;
  title: string;
}

// ─── 19.10 BI ─────────────────────────────────────────────────────────────
export interface BiDataset {
  code: string;
  name: string;
  description: string;
  fields: { key: string; label: string; type: string }[];
  monthly: boolean;
  sensitive: boolean;
}

export interface BiData {
  kind: 'json' | 'csv';
  dataset?: string;
  generatedAt?: string;
  rows?: Record<string, string | number>[];
  filename?: string;
  content?: string;
}

// ─── 19.11 Biometria ──────────────────────────────────────────────────────
export interface BiometricDevice {
  id: string;
  name: string;
  brand: string;
  serialNumber: string;
  facilityId: string | null;
  mode: 'PUSH' | 'PULL' | 'LOCAL_AGENT';
  timezone: string;
  tokenPreview: string;
  active: boolean;
  lastContactAt: string | null;
  status: 'ONLINE' | 'OFFLINE' | 'DISABLED';
}

export interface BiometricSummary {
  devices: number;
  online: number;
  offline: number;
  unmatchedEvents: number;
  pendingEvents: number;
}

export interface BiometricMap {
  id: string;
  deviceId: string;
  deviceUserId: string;
  userId: number;
  fullName: string | null;
}

export interface UnmatchedGroup {
  deviceId: string;
  deviceName: string | null;
  deviceUserId: string;
  events: number;
  firstAt: string | null;
  lastAt: string | null;
}

export interface DeviceBody {
  name: string;
  brand: string;
  serialNumber: string;
  mode?: string;
  timezone?: string;
}

export interface CreatedDevice extends BiometricDevice {
  token: string;
}

export interface UserLite {
  id: number;
  fullName: string;
}
