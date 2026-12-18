// hooks/useCompliance.ts
// Dados do módulo 17 — Conformidade, Auditoria e Governação (docs/modulo-17-…md).
// Toda a invalidação passa por queryKeys.compliance.all: as áreas partilham números
// (painel, contadores), por isso uma escrita refresca o módulo inteiro.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  AuditorAccess,
  ComplianceIncident,
  ComplianceSettings,
  ComplianceSummary,
  ConsentPurpose,
  ConsentRecordRow,
  DataSubjectRequest,
  DsrStats,
  ErasureCheck,
  HrAuditsOverview,
  IncidentDetail,
  LawItem,
  LegalHold,
  MyComplianceSummary,
  MyConsent,
  MyPolicy,
  MyPolicyDetail,
  Obligation,
  ObligationStats,
  Paginated,
  Policy,
  PolicyAcceptanceRow,
  PolicyDetail,
  PrivacyActivity,
  RetentionCandidate,
  RetentionLog,
  RetentionPreview,
  RetentionRule,
  Risk,
  RiskMatrix,
  RiskSuggestions,
} from '@/components/compliance/types';

const BASE = '/compliance';
const INVALIDATE = [queryKeys.compliance.all];

type Params = Record<string, string | number | boolean | undefined>;

function useList<T>(area: string, path: string, params: Params = {}) {
  return useApiQuery<T>(
    queryKeys.compliance.area(area, params),
    `${BASE}/${path}`,
    { params, staleTime: STALE_TIME.DYNAMIC },
  );
}

function useOne<T>(area: string, path: string, id: string | number | null) {
  return useApiQuery<T>(
    queryKeys.compliance.area(area, id),
    `${BASE}/${path}/${id}`,
    { enabled: id !== null, staleTime: STALE_TIME.REALTIME },
  );
}

/** Mutação genérica: o chamador passa a função; o módulo todo é invalidado no fim. */
function useAction<TData, TVars>(fn: (vars: TVars) => Promise<TData>) {
  return useApiMutation<TData, TVars>(fn, { invalidateKeys: INVALIDATE });
}

// ─── Painel e definições ────────────────────────────────────────────────

export const useComplianceSummary = (enabled = true) =>
  useApiQuery<ComplianceSummary>(
    queryKeys.compliance.area('summary'),
    `${BASE}/dashboard`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useMyComplianceSummary = () =>
  useApiQuery<MyComplianceSummary>(
    queryKeys.compliance.area('my-summary'),
    `${BASE}/dashboard/me`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useComplianceSettings = () =>
  useApiQuery<ComplianceSettings>(
    queryKeys.compliance.area('settings'),
    `${BASE}/settings`,
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useUpdateComplianceSettings = () =>
  useAction((body: Partial<Omit<ComplianceSettings, 'id'>>) =>
    apiClient.patch<ComplianceSettings>(`${BASE}/settings`, body),
  );

// ─── 17.1 Obrigações ────────────────────────────────────────────────────

export interface ObligationParams extends Params {
  page: number;
  limit: number;
  status?: string;
  category?: string;
  q?: string;
  dueFrom?: string;
  dueTo?: string;
}
export const useObligations = (p: ObligationParams) =>
  useList<Paginated<Obligation>>('obligations', 'obligations', p);
export const useObligationStats = () =>
  useApiQuery<ObligationStats>(
    queryKeys.compliance.area('obligation-stats'),
    `${BASE}/obligations/stats`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export const useObligation = (id: string | null) =>
  useOne<Obligation>('obligation', 'obligations', id);

export interface ObligationInput {
  title: string;
  description?: string;
  category?: string;
  legalSource?: string;
  frequency?: string;
  dueDate?: string;
  ownerId?: number;
  lawItemId?: string;
}
export const useSaveObligation = (id?: string) =>
  useAction((body: ObligationInput) =>
    id
      ? apiClient.patch<Obligation>(`${BASE}/obligations/${id}`, body)
      : apiClient.post<Obligation>(`${BASE}/obligations`, body),
  );
export const useObligationStatus = (id: string) =>
  useAction((status: 'PENDING' | 'IN_PROGRESS' | 'FULFILLED') =>
    apiClient.post<Obligation>(`${BASE}/obligations/${id}/status`, { status }),
  );
export const useDeleteObligation = () =>
  useAction((id: string) => apiClient.delete(`${BASE}/obligations/${id}`));
export const useAddEvidence = (id: string) =>
  useAction((body: { title: string; url?: string; note?: string }) =>
    apiClient.post(`${BASE}/obligations/${id}/evidences`, body),
  );
export const useRemoveEvidence = (id: string) =>
  useAction((evidenceId: string) =>
    apiClient.delete(`${BASE}/obligations/${id}/evidences/${evidenceId}`),
  );

// ─── 17.2 Políticas ─────────────────────────────────────────────────────

export interface PolicyParams extends Params {
  page: number;
  limit: number;
  status?: string;
  q?: string;
}
export const usePolicies = (p: PolicyParams) =>
  useList<Paginated<Policy>>('policies', 'policies', p);
export const usePolicy = (id: string | null) =>
  useOne<PolicyDetail>('policy', 'policies', id);
export const usePolicyAcceptances = (id: string | null, params: Params) =>
  useApiQuery<Paginated<PolicyAcceptanceRow>>(
    queryKeys.compliance.area('policy-acceptances', { id, ...params }),
    `${BASE}/policies/${id}/acceptances`,
    { params, enabled: id !== null, staleTime: STALE_TIME.REALTIME },
  );

export interface PolicyInput {
  title: string;
  description?: string;
  category?: string;
  requiresAcceptance?: boolean;
  audienceDepartmentIds?: number[];
  audienceRoles?: string[];
  content?: string;
}
export const useSavePolicy = (id?: string) =>
  useAction((body: PolicyInput) =>
    id
      ? apiClient.patch<Policy>(`${BASE}/policies/${id}`, body)
      : apiClient.post<Policy>(`${BASE}/policies`, body),
  );
export const useDeletePolicy = () =>
  useAction((id: string) => apiClient.delete(`${BASE}/policies/${id}`));
export const useCreatePolicyVersion = (id: string) =>
  useAction((body: { content: string; changeNote?: string }) =>
    apiClient.post(`${BASE}/policies/${id}/versions`, body),
  );
export const useUpdatePolicyVersion = (id: string) =>
  useAction(
    ({
      version,
      ...body
    }: {
      version: number;
      content?: string;
      changeNote?: string;
    }) => apiClient.patch(`${BASE}/policies/${id}/versions/${version}`, body),
  );
export type PolicyAction =
  'submit' | 'return' | 'publish' | 'archive' | 'restore' | 'remind';
export const usePolicyAction = (id: string) =>
  useAction(
    ({ action, version }: { action: PolicyAction; version?: number }) => {
      const path =
        action === 'submit' || action === 'return'
          ? `${BASE}/policies/${id}/versions/${version}/${action}`
          : `${BASE}/policies/${id}/${action}`;
      return apiClient.post(path, {});
    },
  );

export const useMyPolicies = () =>
  useApiQuery<MyPolicy[]>(
    queryKeys.compliance.area('my-policies'),
    `${BASE}/policies/me`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export const useMyPolicy = (id: string | null) =>
  useOne<MyPolicyDetail>('my-policy', 'policies/me', id);
export const useAcceptPolicy = () =>
  useAction((id: string) =>
    apiClient.post(`${BASE}/policies/${id}/accept`, {}),
  );

// ─── 17.3 Legislação laboral ────────────────────────────────────────────

export interface LawParams extends Params {
  page: number;
  limit: number;
  topic?: string;
  status?: string;
  q?: string;
}
export const useLawItems = (p: LawParams) =>
  useList<Paginated<LawItem>>('labor-law', 'labor-law', p);
export interface LawInput {
  title: string;
  reference: string;
  summary: string;
  topic?: string;
  status?: string;
  effectiveFrom?: string;
  linkedModule?: string;
  sourceUrl?: string;
  global?: boolean;
}
export const useSaveLawItem = (id?: string) =>
  useAction((body: LawInput) =>
    id
      ? apiClient.patch<LawItem>(`${BASE}/labor-law/${id}`, body)
      : apiClient.post<LawItem>(`${BASE}/labor-law`, body),
  );
export const useDeleteLawItem = () =>
  useAction((id: string) => apiClient.delete(`${BASE}/labor-law/${id}`));
export const useGenerateObligation = () =>
  useAction(({ id, dueDate }: { id: string; dueDate?: string }) =>
    apiClient.post<Obligation>(`${BASE}/labor-law/${id}/generate-obligation`, {
      dueDate,
    }),
  );

// ─── 17.4 Privacidade ───────────────────────────────────────────────────

export const usePrivacyActivities = (p: Params) =>
  useList<Paginated<PrivacyActivity>>(
    'privacy-activities',
    'privacy/activities',
    p,
  );
export interface PrivacyActivityInput {
  name: string;
  purpose: string;
  legalBasis: string;
  dataCategories: string[];
  dataSubjects: string;
  recipients?: string[];
  internationalTransfer?: boolean;
  destinationCountry?: string;
  transferSafeguards?: string;
  retentionPeriod?: string;
  securityMeasures?: string;
  active?: boolean;
}
export const useSavePrivacyActivity = (id?: string) =>
  useAction((body: PrivacyActivityInput) =>
    id
      ? apiClient.patch<PrivacyActivity>(
          `${BASE}/privacy/activities/${id}`,
          body,
        )
      : apiClient.post<PrivacyActivity>(`${BASE}/privacy/activities`, body),
  );
export const useDeletePrivacyActivity = () =>
  useAction((id: string) =>
    apiClient.delete(`${BASE}/privacy/activities/${id}`),
  );
export const useReviewPrivacyActivity = () =>
  useAction((id: string) =>
    apiClient.post(`${BASE}/privacy/activities/${id}/review`, {}),
  );

export const useDataSubjectRequests = (p: Params) =>
  useList<Paginated<DataSubjectRequest>>(
    'privacy-requests',
    'privacy/requests',
    p,
  );
export const useDsrStats = () =>
  useApiQuery<DsrStats>(
    queryKeys.compliance.area('dsr-stats'),
    `${BASE}/privacy/requests/stats`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export const useErasureCheck = (id: number | null) =>
  useApiQuery<ErasureCheck>(
    queryKeys.compliance.area('erasure-check', id),
    `${BASE}/privacy/requests/${id}/erasure-check`,
    { enabled: id !== null, staleTime: STALE_TIME.REALTIME },
  );
/** Acções sobre o pedido: usam os endpoints de Definições › Privacidade (fonte única). */
export const useUpdateDsr = () =>
  useAction(
    ({
      id,
      ...body
    }: {
      id: number;
      status: string;
      resolutionNote?: string;
    }) => apiClient.put(`/settings/privacy/requests/${id}`, body),
  );
export const useExecuteDsr = () =>
  useAction((id: number) =>
    apiClient.post(`/settings/privacy/requests/${id}/execute`, {}),
  );

// ─── 17.5 Consentimentos ────────────────────────────────────────────────

export const useConsentPurposes = () =>
  useApiQuery<ConsentPurpose[]>(
    queryKeys.compliance.area('consent-purposes'),
    `${BASE}/consents/purposes`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export const useConsentRecords = (p: Params) =>
  useList<Paginated<ConsentRecordRow>>(
    'consent-records',
    'consents/records',
    p,
  );
export const useSavePurpose = (id?: string) =>
  useAction(
    (body: {
      code?: string;
      title?: string;
      description?: string;
      required?: boolean;
      active?: boolean;
    }) =>
      id
        ? apiClient.patch<ConsentPurpose>(
            `${BASE}/consents/purposes/${id}`,
            body,
          )
        : apiClient.post<ConsentPurpose>(`${BASE}/consents/purposes`, body),
  );
export const useMyConsents = () =>
  useApiQuery<MyConsent[]>(
    queryKeys.compliance.area('my-consents'),
    `${BASE}/consents/me`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export const useSetConsent = () =>
  useAction(({ id, grant }: { id: string; grant: boolean }) =>
    apiClient.post(`${BASE}/consents/me/${id}/${grant ? 'grant' : 'revoke'}`, {
      channel: 'WEB',
    }),
  );

// ─── 17.6 Auditorias de RH ──────────────────────────────────────────────

export const useHrAuditsOverview = () =>
  useApiQuery<HrAuditsOverview>(
    queryKeys.compliance.area('hr-audits-overview'),
    `${BASE}/hr-audits/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export const useAuditors = (enabled: boolean) =>
  useApiQuery<AuditorAccess[]>(
    queryKeys.compliance.area('auditors'),
    `${BASE}/hr-audits/auditors`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );
export const useGrantAuditorAccess = () =>
  useAction(({ userId, expiresAt }: { userId: number; expiresAt: string }) =>
    apiClient.post(`${BASE}/hr-audits/auditors/${userId}/access`, {
      expiresAt,
    }),
  );
export const useRevokeAuditorAccess = () =>
  useAction((userId: number) =>
    apiClient.post(`${BASE}/hr-audits/auditors/${userId}/revoke`, {}),
  );

// ─── 17.8 Riscos ────────────────────────────────────────────────────────

export interface RiskParams extends Params {
  page: number;
  limit: number;
  level?: string;
  status?: string;
  probability?: number;
  impact?: number;
  q?: string;
}
export const useRisks = (p: RiskParams) =>
  useList<Paginated<Risk>>('risks', 'risks', p);
export const useRiskMatrix = () =>
  useApiQuery<RiskMatrix>(
    queryKeys.compliance.area('risk-matrix'),
    `${BASE}/risks/matrix`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export const useRiskSuggestions = () =>
  useApiQuery<RiskSuggestions>(
    queryKeys.compliance.area('risk-suggestions'),
    `${BASE}/risks/suggestions`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export interface RiskInput {
  title: string;
  description?: string;
  category?: string;
  probability: number;
  impact: number;
  ownerId?: number;
  mitigationPlan?: string;
  reviewDueAt?: string;
}
export const useSaveRisk = (id?: string) =>
  useAction((body: RiskInput) =>
    id
      ? apiClient.patch<Risk>(`${BASE}/risks/${id}`, body)
      : apiClient.post<Risk>(`${BASE}/risks`, body),
  );
export const useRiskStatus = () =>
  useAction(({ id, status }: { id: string; status: string }) =>
    apiClient.post(`${BASE}/risks/${id}/status`, { status }),
  );
export const useDeleteRisk = () =>
  useAction((id: string) => apiClient.delete(`${BASE}/risks/${id}`));
export const useRiskFromSource = () =>
  useAction((body: { sourceType: string; sourceId: string }) =>
    apiClient.post<Risk>(`${BASE}/risks/from-source`, body),
  );
export const useSyncRisks = () =>
  useAction(() =>
    apiClient.post<{ created: number }>(`${BASE}/risks/sync`, {}),
  );

// ─── 17.9 Retenção ──────────────────────────────────────────────────────

export const useRetentionRules = () =>
  useApiQuery<RetentionRule[]>(
    queryKeys.compliance.area('retention-rules'),
    `${BASE}/retention/rules`,
    { staleTime: STALE_TIME.DYNAMIC },
  );
export const useRetentionPreview = (id: string | null) =>
  useApiQuery<RetentionPreview>(
    queryKeys.compliance.area('retention-preview', id),
    `${BASE}/retention/rules/${id}/preview`,
    { enabled: id !== null, staleTime: STALE_TIME.REALTIME },
  );
export interface RetentionRuleInput {
  name: string;
  target: string;
  documentCategory?: string;
  retentionMonths: number;
  legalBasis?: string;
  action?: string;
  active?: boolean;
}
export const useSaveRetentionRule = (id?: string) =>
  useAction((body: RetentionRuleInput) =>
    id
      ? apiClient.patch<RetentionRule>(`${BASE}/retention/rules/${id}`, body)
      : apiClient.post<RetentionRule>(`${BASE}/retention/rules`, body),
  );
export const useDeleteRetentionRule = () =>
  useAction((id: string) => apiClient.delete(`${BASE}/retention/rules/${id}`));
export const useRunRetention = () =>
  useAction(({ id, phase }: { id: string; phase: 'MARK' | 'EXECUTE' }) =>
    apiClient.post(`${BASE}/retention/rules/${id}/run`, { phase }),
  );
export const useRetentionCandidates = (p: Params) =>
  useList<Paginated<RetentionCandidate>>(
    'retention-candidates',
    'retention/candidates',
    p,
  );
export const useReleaseCandidate = () =>
  useAction((id: string) =>
    apiClient.post(`${BASE}/retention/candidates/${id}/release`, {}),
  );
export const useRetentionLogs = (p: Params) =>
  useList<Paginated<RetentionLog>>('retention-logs', 'retention/logs', p);
export const useLegalHolds = (p: Params) =>
  useList<Paginated<LegalHold>>('legal-holds', 'retention/legal-holds', p);
export const useCreateHold = () =>
  useAction(
    (body: {
      reason: string;
      targetType?: string;
      targetId?: string;
      activeUntil?: string;
    }) => apiClient.post(`${BASE}/retention/legal-holds`, body),
  );
export const useReleaseHold = () =>
  useAction((id: string) =>
    apiClient.post(`${BASE}/retention/legal-holds/${id}/release`, {}),
  );

// ─── 17.10 Incidentes ───────────────────────────────────────────────────

export const useIncidents = (p: Params) =>
  useList<Paginated<ComplianceIncident>>('incidents', 'incidents', p);
export const useIncident = (id: number | null) =>
  useOne<IncidentDetail>('incident', 'incidents', id);
export const useAssessIncident = (id: number) =>
  useAction(
    (body: {
      personalDataBreach?: boolean;
      authorityNotifyRequired?: boolean;
      authorityNotifiedAt?: string;
      authorityReference?: string;
      subjectsNotifiedAt?: string;
      correctiveActions?: string;
    }) =>
      apiClient.put<{ warning: string | null }>(
        `${BASE}/incidents/${id}/assessment`,
        body,
      ),
  );
export const useReportIncident = () =>
  useAction(
    (body: {
      title: string;
      description: string;
      type: string;
      severity?: string;
      anonymous?: boolean;
    }) =>
      apiClient.post<{ code: string; anonymous: boolean }>(
        `${BASE}/incidents/report`,
        body,
      ),
  );
/** Mudar o estado usa o endpoint de Auditoria › Segurança (fonte única do incidente). */
export const useIncidentStatus = () =>
  useAction(
    ({
      id,
      status,
      resolution,
    }: {
      id: number;
      status: string;
      resolution?: string;
    }) =>
      apiClient.post(`/audit/incidents/${id}/status`, { status, resolution }),
  );
