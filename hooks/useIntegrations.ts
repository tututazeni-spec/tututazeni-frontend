// hooks/useIntegrations.ts
// Dados do módulo 19 — Integrações e Gestão de API (docs/modulo-19-integracoes-gestao-api.md).
// Toda a invalidação passa por queryKeys.integrations.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  ApiDocs,
  ApiOverview,
  ApiUsage,
  BatchStatus,
  BiData,
  BiDataset,
  BiometricDevice,
  BiometricMap,
  BiometricSummary,
  CalendarFeed,
  CalendarSummary,
  CatalogEntry,
  Connector,
  ConnectorBody,
  CreatedDevice,
  CreatedFeed,
  DeviceBody,
  EmailLogRow,
  EmailSummary,
  FileResult,
  FinanceRun,
  IntOverview,
  LmsResult,
  LmsSummary,
  LmsUnmapped,
  MappingSheet,
  Paged,
  PaymentBatch,
  PaymentBatchDetail,
  PostingsPreview,
  ReturnResult,
  SimpleCourse,
  Suppression,
  SyncJob,
  SyncJobDetail,
  SyncMapping,
  SyncStatus,
  TestResult,
  UnmatchedGroup,
  WebhookDelivery,
  WebhookRow,
} from '@/components/integracoes/types';

const BASE = '/integrations';
const ALL = [queryKeys.integrations.all];
const key = (area: string, params?: unknown) =>
  queryKeys.integrations.area(area, params);

export const useIntOverview = () =>
  useApiQuery<IntOverview>(key('overview'), `${BASE}/dashboard`, {
    staleTime: STALE_TIME.DYNAMIC,
  });

// ─── 19.4 Conectores ─────────────────────────────────────────────────────
export const useCatalog = () =>
  useApiQuery<CatalogEntry[]>(key('catalog'), `${BASE}/connectors/catalog`, {
    staleTime: STALE_TIME.STATIC,
  });
export const useConnectors = (category?: string) =>
  useApiQuery<Connector[]>(
    key('connectors', category),
    `${BASE}/connectors/instances`,
    { params: { category }, staleTime: STALE_TIME.DYNAMIC },
  );
export const useCreateConnector = () =>
  useApiMutation<Connector, ConnectorBody>(
    (b) => apiClient.post(`${BASE}/connectors/instances`, b),
    { invalidateKeys: ALL },
  );
export const useUpdateConnector = () =>
  useApiMutation<Connector, { id: string; body: ConnectorBody }>(
    ({ id, body }) =>
      apiClient.patch(`${BASE}/connectors/instances/${id}`, body),
    { invalidateKeys: ALL },
  );
export const useTestConnector = () =>
  useApiMutation<TestResult, string>(
    (id) => apiClient.post(`${BASE}/connectors/instances/${id}/test`),
    { invalidateKeys: ALL },
  );
export const useConnectorAction = () =>
  useApiMutation<Connector, { id: string; action: 'activate' | 'deactivate' }>(
    ({ id, action }) =>
      apiClient.post(`${BASE}/connectors/instances/${id}/${action}`),
    { invalidateKeys: ALL },
  );
export const useDeleteConnector = () =>
  useApiMutation<{ deleted: boolean }, string>(
    (id) => apiClient.delete(`${BASE}/connectors/instances/${id}`),
    { invalidateKeys: ALL },
  );

// ─── 19.1 API (chaves e webhooks: endpoints já existentes) ───────────────
export const useApiOverview = () =>
  useApiQuery<ApiOverview>(key('api-overview'), `${BASE}/api/overview`, {
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useApiUsage = (days: number) =>
  useApiQuery<ApiUsage>(key('api-usage', days), `${BASE}/api/usage`, {
    params: { days },
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useApiDocs = () =>
  useApiQuery<ApiDocs>(key('api-docs'), `${BASE}/api/docs`, {
    staleTime: STALE_TIME.STATIC,
  });
export const useWebhooks = () =>
  useApiQuery<WebhookRow[]>(
    key('webhooks'),
    '/api-integrations/webhooks/list',
    {
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useWebhookDeliveries = (id: number | null) =>
  useApiQuery<WebhookDelivery[]>(
    key('webhook-deliveries', id),
    `/api-integrations/webhooks/${id}/deliveries`,
    { enabled: id !== null, params: { limit: 30 } },
  );
export const useResendDelivery = () =>
  useApiMutation<{ queued: boolean }, string>(
    (id) => apiClient.post(`${BASE}/api/deliveries/${id}/resend`),
    { invalidateKeys: ALL },
  );

// ─── 19.12 Sincronização ─────────────────────────────────────────────────
export interface SyncFilters {
  connectorId?: string;
  status?: SyncStatus | '';
  page: number;
}
export const useSyncJobs = (f: SyncFilters) =>
  useApiQuery<Paged<SyncJob>>(key('sync-jobs', f), `${BASE}/sync/jobs`, {
    params: {
      connectorId: f.connectorId || undefined,
      status: f.status || undefined,
      page: f.page,
      limit: 15,
    },
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useSyncJob = (id: string | null) =>
  useApiQuery<SyncJobDetail>(key('sync-job', id), `${BASE}/sync/jobs/${id}`, {
    enabled: !!id,
  });
export const useRetrySync = () =>
  useApiMutation<SyncJobDetail, { id: string; onlyFailed: boolean }>(
    ({ id, onlyFailed }) =>
      apiClient.post(`${BASE}/sync/jobs/${id}/retry`, { onlyFailed }),
    { invalidateKeys: ALL },
  );
export const useCreateSync = () =>
  useApiMutation<
    SyncJobDetail,
    { connectorId: string; direction: 'PUSH' | 'PULL'; entity: string }
  >((b) => apiClient.post(`${BASE}/sync/jobs`, b), { invalidateKeys: ALL });
export const useResolveSyncError = () =>
  useApiMutation<unknown, { id: string; resolved: boolean }>(
    ({ id, resolved }) =>
      apiClient.patch(`${BASE}/sync/errors/${id}`, { resolved }),
    { invalidateKeys: ALL },
  );
export const useSyncMappings = (connectorId?: string, entity?: string) =>
  useApiQuery<Paged<SyncMapping>>(
    key('sync-mappings', { connectorId, entity }),
    `${BASE}/sync/mappings`,
    { params: { connectorId, entity, limit: 100 } },
  );
export const useSaveMapping = () =>
  useApiMutation<
    SyncMapping,
    {
      connectorId: string;
      entity: string;
      internalId: string;
      externalId: string;
    }
  >((b) => apiClient.put(`${BASE}/sync/mappings`, b), { invalidateKeys: ALL });
export const useDeleteMapping = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${BASE}/sync/mappings/${id}`),
    { invalidateKeys: ALL },
  );

// ─── 19.5 Financeira ─────────────────────────────────────────────────────
export const useFinanceRuns = (connectorId?: string) =>
  useApiQuery<FinanceRun[]>(
    key('finance-runs', connectorId),
    `${BASE}/finance/runs`,
    {
      params: { connectorId },
    },
  );
export const usePostingsPreview = (
  runId: number | null,
  connectorId?: string,
) =>
  useApiQuery<PostingsPreview>(
    key('finance-preview', { runId, connectorId }),
    `${BASE}/finance/postings`,
    {
      enabled: runId !== null,
      params: { payrollRunId: runId ?? undefined, connectorId },
    },
  );
export const useMappingSheet = (connectorId: string | null) =>
  useApiQuery<MappingSheet>(
    key('finance-mapping', connectorId),
    `${BASE}/finance/mapping/${connectorId}`,
    { enabled: !!connectorId },
  );
export const useExportPostings = () =>
  useApiMutation<FileResult, { payrollRunId: number; connectorId?: string }>(
    (p) =>
      apiClient.get(`${BASE}/finance/postings/export`, {
        params: { payrollRunId: p.payrollRunId, connectorId: p.connectorId },
      }),
  );
export const useSendPostings = () =>
  useApiMutation<SyncJobDetail, { payrollRunId: number; connectorId?: string }>(
    (b) => apiClient.post(`${BASE}/finance/postings/send`, b),
    { invalidateKeys: ALL },
  );

// ─── 19.6 Bancária ───────────────────────────────────────────────────────
export const useBatches = (status?: BatchStatus | '', page = 1) =>
  useApiQuery<Paged<PaymentBatch>>(
    key('bank-batches', { status, page }),
    `${BASE}/bank/batches`,
    {
      params: { status: status || undefined, page, limit: 15 },
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useBatch = (id: string | null) =>
  useApiQuery<PaymentBatchDetail>(
    key('bank-batch', id),
    `${BASE}/bank/batches/${id}`,
    {
      enabled: !!id,
    },
  );
export const useCreateBatch = () =>
  useApiMutation<
    PaymentBatch & { excludedCount: number },
    { payrollRunId: number; reference?: string }
  >((b) => apiClient.post(`${BASE}/bank/batches`, b), { invalidateKeys: ALL });
export const useBatchAction = () =>
  useApiMutation<PaymentBatch, { id: string; action: 'approve' | 'send' }>(
    ({ id, action }) => apiClient.post(`${BASE}/bank/batches/${id}/${action}`),
    {
      invalidateKeys: ALL,
    },
  );
export const useDiscardBatch = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${BASE}/bank/batches/${id}`),
    { invalidateKeys: ALL },
  );
export const useBatchFile = () =>
  useApiMutation<FileResult, string>(
    (id) => apiClient.post(`${BASE}/bank/batches/${id}/generate-file`),
    { invalidateKeys: ALL },
  );
export const useImportReturn = () =>
  useApiMutation<ReturnResult, { id: string; content: string }>(
    ({ id, content }) =>
      apiClient.post(`${BASE}/bank/batches/${id}/import-return`, { content }),
    { invalidateKeys: ALL },
  );

// ─── 19.7 E-mail ─────────────────────────────────────────────────────────
export const useEmailSummary = () =>
  useApiQuery<EmailSummary>(key('email-summary'), `${BASE}/email/summary`, {
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useEmailHistory = (page: number) =>
  useApiQuery<Paged<EmailLogRow>>(
    key('email-history', page),
    `${BASE}/email/history`,
    {
      params: { page, limit: 15 },
    },
  );
export const useTestSend = () =>
  useApiMutation<TestResult, { id: string; to: string }>(
    ({ id, to }) =>
      apiClient.post(`${BASE}/email/providers/${id}/test-send`, { to }),
    { invalidateKeys: ALL },
  );
export const useSuppressions = () =>
  useApiQuery<Paged<Suppression>>(
    key('email-suppressions'),
    `${BASE}/email/suppressions`,
    {
      params: { limit: 50 },
    },
  );
export const useSuppress = () =>
  useApiMutation<Suppression, { email: string }>(
    (b) => apiClient.post(`${BASE}/email/suppressions`, b),
    { invalidateKeys: ALL },
  );
export const useUnsuppress = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${BASE}/email/suppressions/${id}`),
    { invalidateKeys: ALL },
  );

// ─── 19.8 Calendário ─────────────────────────────────────────────────────
export const useCalendarSummary = () =>
  useApiQuery<CalendarSummary>(
    key('calendar-summary'),
    `${BASE}/calendar/summary`,
    {
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useMyFeeds = () =>
  useApiQuery<CalendarFeed[]>(key('calendar-feeds'), `${BASE}/calendar/feeds`);
export const useCreateFeed = () =>
  useApiMutation<CreatedFeed, { scope: 'MINE' | 'COMPANY' }>(
    (b) => apiClient.post(`${BASE}/calendar/feeds`, b),
    { invalidateKeys: ALL },
  );
export const useRevokeFeed = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${BASE}/calendar/feeds/${id}`),
    { invalidateKeys: ALL },
  );

// ─── 19.9 LMS ────────────────────────────────────────────────────────────
export const useLmsSummary = () =>
  useApiQuery<LmsSummary>(key('lms-summary'), `${BASE}/lms/summary`, {
    staleTime: STALE_TIME.DYNAMIC,
  });
export const useLmsResults = (page: number, unmatchedOnly: boolean) =>
  useApiQuery<Paged<LmsResult>>(
    key('lms-results', { page, unmatchedOnly }),
    `${BASE}/lms/results`,
    {
      params: { page, limit: 15, unmatchedOnly: unmatchedOnly || undefined },
    },
  );
export const useLmsUnmapped = () =>
  useApiQuery<LmsUnmapped>(key('lms-unmapped'), `${BASE}/lms/unmapped`);
export const useLmsCourses = (search: string) =>
  useApiQuery<SimpleCourse[]>(
    key('lms-courses', search),
    `${BASE}/lms/courses`,
    {
      params: { search: search || undefined },
    },
  );
export const useLmsReapply = () =>
  useApiMutation<{ checked: number; matched: number }, void>(
    () => apiClient.post(`${BASE}/lms/reapply`),
    { invalidateKeys: ALL },
  );

// ─── 19.10 BI ────────────────────────────────────────────────────────────
export const useBiDatasets = () =>
  useApiQuery<BiDataset[]>(key('bi-datasets'), `${BASE}/bi/datasets`, {
    staleTime: STALE_TIME.STATIC,
  });
export const useBiData = (code: string | null, from: string, to: string) =>
  useApiQuery<BiData>(
    key('bi-data', { code, from, to }),
    `${BASE}/bi/datasets/${code}`,
    {
      enabled: !!code,
      params: { from: from || undefined, to: to || undefined },
    },
  );
export const useBiCsv = () =>
  useApiMutation<BiData, { code: string; from: string; to: string }>((p) =>
    apiClient.get(`${BASE}/bi/datasets/${p.code}`, {
      params: {
        format: 'csv',
        from: p.from || undefined,
        to: p.to || undefined,
      },
    }),
  );

// ─── 19.11 Biometria ─────────────────────────────────────────────────────
export const useBioSummary = () =>
  useApiQuery<BiometricSummary>(
    key('bio-summary'),
    `${BASE}/biometric/summary`,
    {
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useDevices = () =>
  useApiQuery<BiometricDevice[]>(
    key('bio-devices'),
    `${BASE}/biometric/devices`,
    {
      staleTime: STALE_TIME.DYNAMIC,
    },
  );
export const useCreateDevice = () =>
  useApiMutation<CreatedDevice, DeviceBody>(
    (b) => apiClient.post(`${BASE}/biometric/devices`, b),
    { invalidateKeys: ALL },
  );
export const useUpdateDevice = () =>
  useApiMutation<BiometricDevice, { id: string; active: boolean }>(
    ({ id, active }) =>
      apiClient.patch(`${BASE}/biometric/devices/${id}`, { active }),
    { invalidateKeys: ALL },
  );
export const useRotateDeviceToken = () =>
  useApiMutation<{ id: string; token: string; tokenPreview: string }, string>(
    (id) => apiClient.post(`${BASE}/biometric/devices/${id}/rotate-token`),
    { invalidateKeys: ALL },
  );
export const useDeleteDevice = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${BASE}/biometric/devices/${id}`),
    { invalidateKeys: ALL },
  );
export const useBioMaps = (deviceId?: string) =>
  useApiQuery<Paged<BiometricMap>>(
    key('bio-maps', deviceId),
    `${BASE}/biometric/user-map`,
    {
      params: { deviceId, limit: 100 },
    },
  );
export const useSaveBioMap = () =>
  useApiMutation<
    unknown,
    { deviceId: string; deviceUserId: string; userId: number }
  >((b) => apiClient.put(`${BASE}/biometric/user-map`, b), {
    invalidateKeys: ALL,
  });
export const useDeleteBioMap = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${BASE}/biometric/user-map/${id}`),
    { invalidateKeys: ALL },
  );
export const useUnmatched = () =>
  useApiQuery<UnmatchedGroup[]>(
    key('bio-unmatched'),
    `${BASE}/biometric/unmatched`,
    {
      staleTime: STALE_TIME.DYNAMIC,
    },
  );

// Pesquisa de colaboradores (mapeamento ID do relógio ↔ colaborador).
export const useEmployeeLookup = (search: string) =>
  useApiQuery<{ data: { id: number; name: string; matricula?: string }[] }>(
    key('employee-lookup', search),
    '/employees',
    {
      params: { search: search || undefined, limit: 15 },
      enabled: search.trim().length >= 2,
    },
  );
