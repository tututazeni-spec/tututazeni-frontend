// hooks/useHealthSafety.ts
// Dados do módulo 10 — Saúde, Segurança e Bem-estar (docs/saude-seguranca-bem-estar.md).
// Toda a invalidação passa por queryKeys.healthSafety.all (um só prefixo para o módulo).

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { downloadFromApi } from '@/lib/download';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  Breakdown,
  Consultation,
  CorrectiveAction,
  DueExam,
  EmergencyDrill,
  EmergencyOverview,
  ExamCalendarEntry,
  EmergencyEquipment,
  ExamKpis,
  ExamRow,
  ExamType,
  HeatCell,
  HsNotifiableEntity,
  HsProfile,
  HsProvider,
  HsSettings,
  HsSettingsPatch,
  HsStaff,
  HsStaffRole,
  PositionRiskProfile,
  RiskPostCheck,
  IncidentBoardColumn,
  IncidentDetail,
  IncidentKpis,
  IncidentSummary,
  IndicatorDashboard,
  ExternalTraining,
  InspectionDetail,
  InspectionRow,
  KpiSnapshot,
  MySafetySummary,
  OnboardingChecklistItem,
  OccDetail,
  OccKpis,
  OccRow,
  OccView,
  Paginated,
  PendingNotification,
  PolicyAckReport,
  PolicyDetail,
  PolicyRow,
  PpeAssignment,
  PpeKpis,
  PpeMine,
  PpeMissing,
  PpeStock,
  PpeType,
  PyramidLevel,
  RiskDetail,
  RiskKpis,
  RiskRow,
  SafetyKpis,
  SafetyMeeting,
  SupportRequest,
  SurveyResults,
  TimelineEvent,
  TrainingCell,
  TrainingKpis,
  TrainingMatrix,
  TrainingRequirement,
  TrendPoint,
  WellbeingImpactRow,
  WellbeingKpis,
  WellbeingProgram,
  WellbeingSurvey,
} from '@/components/health-safety/types';

const BASE = '/health-safety';
const INVALIDATE = [queryKeys.healthSafety.all];
const key = queryKeys.healthSafety.area;
const DYN = { staleTime: STALE_TIME.DYNAMIC };

type Params = Record<string, string | number | boolean | undefined>;

// ── Perfil e definições ──
export const useHsProfile = () =>
  useApiQuery<HsProfile>(key('me'), `${BASE}/settings/me`, {
    staleTime: STALE_TIME.SEMI_STATIC,
  });

export const useHsSettings = (enabled = true) =>
  useApiQuery<HsSettings>(key('settings'), `${BASE}/settings`, {
    enabled,
    staleTime: STALE_TIME.SEMI_STATIC,
  });

export const useUpdateHsSettings = () =>
  useApiMutation<HsSettings, HsSettingsPatch>(
    (body) => apiClient.patch<HsSettings>(`${BASE}/settings`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useHsStaff = () =>
  useApiQuery<HsStaff[]>(key('staff'), `${BASE}/settings/staff`, DYN);

export const useAddHsStaff = () =>
  useApiMutation<HsStaff, { userId: number; role: HsStaffRole }>(
    (body) => apiClient.post<HsStaff>(`${BASE}/settings/staff`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useRemoveHsStaff = () =>
  useApiMutation<{ ok?: boolean }, string>(
    (id) => apiClient.delete(`${BASE}/settings/staff/${id}`),
    { invalidateKeys: INVALIDATE },
  );

export const useHsProviders = () =>
  useApiQuery<HsProvider[]>(
    key('providers'),
    `${BASE}/settings/providers`,
    DYN,
  );

export const useCreateHsProvider = () =>
  useApiMutation<HsProvider, { name: string; kind: string; phone?: string }>(
    (body) => apiClient.post<HsProvider>(`${BASE}/settings/providers`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useHsEntities = () =>
  useApiQuery<HsNotifiableEntity[]>(
    key('entities'),
    `${BASE}/settings/entities`,
    {
      params: { includeInactive: true },
      ...DYN,
    },
  );

export const useCreateHsEntity = () =>
  useApiMutation<
    HsNotifiableEntity,
    {
      name: string;
      kind: string;
      deadlineHours?: number;
      incidentKinds: string[];
    }
  >(
    (body) =>
      apiClient.post<HsNotifiableEntity>(`${BASE}/settings/entities`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

/** Envia um ficheiro para o armazenamento comum; devolve o id a associar ao registo. */
export const useHsUpload = () =>
  useApiMutation<
    { id: string; fileName?: string },
    { fileName: string; dataUrl: string; purpose: string }
  >(
    (body) =>
      apiClient.post<{ id: string; fileName?: string }>('/uploads', {
        ...body,
        policy: 'ATTACHMENT',
      }),
    {},
  );

// ── Integração (Onboarding) e resumo pessoal (telemóvel) ──
export const useHsOnboardingChecklist = (userId: number | undefined) =>
  useApiQuery<OnboardingChecklistItem[]>(
    key('onboarding', userId),
    `${BASE}/onboarding/${userId}`,
    { enabled: userId !== undefined, retry: false, ...DYN },
  );

export const useMySafetySummary = () =>
  useApiQuery<MySafetySummary>(key('my-summary'), `${BASE}/me/summary`, DYN);

// ── 10.1 Saúde ocupacional ──
const OCC = `${BASE}/occupational`;

export const useOccKpis = () =>
  useApiQuery<OccKpis>(key('occ-kpis'), `${OCC}/kpis`, DYN);

export const useOccList = (params: {
  view: OccView;
  q?: string;
  page: number;
}) =>
  useApiQuery<Paginated<OccRow>>(key('occ-list', params), OCC, {
    params: { ...params },
    ...DYN,
  });

export const useOccDetail = (userId: number | null) =>
  useApiQuery<OccDetail>(key('occ-detail', userId), `${OCC}/${userId}`, {
    enabled: userId !== null,
    ...DYN,
  });

export const useMyOcc = () =>
  useApiQuery<OccDetail>(key('occ-mine'), `${OCC}/mine`, DYN);

export const useConsultations = (userId: number | null, enabled: boolean) =>
  useApiQuery<Consultation[]>(
    key('consultations', userId),
    `${OCC}/consultations/${userId}`,
    { enabled: enabled && userId !== null, ...DYN },
  );

export const useIssueCertificate = () =>
  useApiMutation<
    { id: string },
    {
      userId: number;
      kind: string;
      result: string;
      validUntil?: string;
      genericRestrictions?: string;
    }
  >((body) => apiClient.post(`${OCC}/certificates`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useCreateConsultation = () =>
  useApiMutation<
    { id: string },
    { userId: number; consultedAt: string; notes: string; referral?: string }
  >((body) => apiClient.post(`${OCC}/consultations`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useUpdateRestrictions = () =>
  useApiMutation<
    unknown,
    { userId: number; genericRestrictions: string; restrictionsUntil?: string }
  >(
    ({ userId, ...body }) =>
      apiClient.patch(`${OCC}/${userId}/restrictions`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useFlagReturnToWork = () =>
  useApiMutation<unknown, number>(
    (userId) => apiClient.post(`${OCC}/${userId}/return-to-work`),
    { invalidateKeys: INVALIDATE },
  );

export const downloadCertificatePdf = (id: string) =>
  downloadFromApi(`${OCC}/certificates/${id}/pdf`, {
    fallbackName: 'ficha-aptidao.pdf',
  });

// ── 10.2 Exames ──
const EX = `${BASE}/exams`;

export const useExamTypes = () =>
  useApiQuery<ExamType[]>(key('exam-types'), `${EX}/types`, {
    params: { includeInactive: true },
    staleTime: STALE_TIME.SEMI_STATIC,
  });

export const useCreateExamType = () =>
  useApiMutation<
    ExamType,
    {
      code: string;
      name: string;
      kind: string;
      periodicityMonths?: number;
      positionIds?: number[];
      riskCategories?: string[];
    }
  >((body) => apiClient.post<ExamType>(`${EX}/types`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useExamKpis = () =>
  useApiQuery<ExamKpis>(key('exam-kpis'), `${EX}/kpis`, DYN);

export const useExams = (params: {
  status?: string;
  overdue?: string;
  page: number;
}) =>
  useApiQuery<Paginated<ExamRow>>(key('exams', params), EX, {
    params: { ...params },
    ...DYN,
  });

export const useDueExams = (enabled: boolean) =>
  useApiQuery<{ data: DueExam[]; total: number }>(
    key('exams-due'),
    `${EX}/due`,
    {
      enabled,
      ...DYN,
    },
  );

export const useCreateExam = () =>
  useApiMutation<
    { id: string },
    {
      userId: number;
      examTypeId: string;
      scheduledAt: string;
      location?: string;
    }
  >((body) => apiClient.post(EX, body), { invalidateKeys: INVALIDATE });

export const useExamAction = () =>
  useApiMutation<unknown, { id: string; action: 'cancel' | 'missed' }>(
    ({ id, action }) => apiClient.post(`${EX}/${id}/${action}`),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useRescheduleExam = () =>
  useApiMutation<unknown, { id: string; scheduledAt: string }>(
    ({ id, ...body }) => apiClient.post(`${EX}/${id}/reschedule`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useCompleteExam = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      fitness: string;
      validUntil?: string;
      genericRestrictions?: string;
      clinicalSummary?: string;
      fileId?: string;
    }
  >(({ id, ...body }) => apiClient.post(`${EX}/${id}/complete`, body), {
    invalidateKeys: INVALIDATE,
  });

export const downloadExamMap = () =>
  downloadFromApi(`${EX}/export`, { fallbackName: 'mapa-exames.csv' });

// ── 10.3 Segurança ──
const SAF = `${BASE}/safety`;

export const useSafetyKpis = (enabled = true) =>
  useApiQuery<SafetyKpis>(key('safety-kpis'), `${SAF}/kpis`, {
    enabled,
    ...DYN,
  });

export const usePolicies = (params: { status?: string; page: number }) =>
  useApiQuery<Paginated<PolicyRow>>(
    key('policies', params),
    `${SAF}/policies`,
    {
      params: { ...params },
      ...DYN,
    },
  );

export const usePendingPolicies = () =>
  useApiQuery<{ id: string; title: string; kind: string; version: number }[]>(
    key('policies-pending'),
    `${SAF}/policies/pending`,
    DYN,
  );

export const usePolicy = (id: string | null) =>
  useApiQuery<PolicyDetail>(key('policy', id), `${SAF}/policies/${id}`, {
    enabled: id !== null,
    ...DYN,
  });

export const usePolicyAcks = (id: string | null, enabled: boolean) =>
  useApiQuery<PolicyAckReport>(
    key('policy-acks', id),
    `${SAF}/policies/${id}/acknowledgements`,
    { enabled: enabled && id !== null, ...DYN },
  );

export const useCreatePolicy = () =>
  useApiMutation<
    PolicyRow,
    {
      code: string;
      title: string;
      kind: string;
      category?: string;
      content: string;
      fileId?: string;
    }
  >((body) => apiClient.post<PolicyRow>(`${SAF}/policies`, body), {
    invalidateKeys: INVALIDATE,
  });

export const usePolicyAction = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      action: 'review' | 'publish' | 'archive' | 'reopen' | 'acknowledge';
    }
  >(({ id, action }) => apiClient.post(`${SAF}/policies/${id}/${action}`), {
    invalidateKeys: INVALIDATE,
  });

export const useNewPolicyVersion = () =>
  useApiMutation<unknown, { id: string; content: string; changeNote?: string }>(
    ({ id, ...body }) => apiClient.post(`${SAF}/policies/${id}/versions`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useInspections = (page: number) =>
  useApiQuery<Paginated<InspectionRow>>(
    key('inspections', page),
    `${SAF}/inspections`,
    { params: { page }, ...DYN },
  );

export const useCreateInspection = () =>
  useApiMutation<
    InspectionRow,
    {
      title: string;
      location?: string;
      plannedAt: string;
      inspectorId: number;
      checklist: { item: string }[];
    }
  >((body) => apiClient.post<InspectionRow>(`${SAF}/inspections`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useInspection = (id: string | null) =>
  useApiQuery<InspectionDetail>(
    key('inspection', id),
    `${SAF}/inspections/${id}`,
    {
      enabled: id !== null,
      ...DYN,
    },
  );

export const useExternalTrainings = (enabled: boolean) =>
  useApiQuery<ExternalTraining[]>(
    key('external-trainings'),
    `${BASE}/training/external`,
    {
      enabled,
      ...DYN,
    },
  );

export const downloadIncidentPhoto = (id: string, fileId: string) =>
  downloadFromApi(`${BASE}/incidents/${id}/photos/${fileId}`, {
    fallbackName: 'fotografia',
  });

export const downloadExamResultFile = (id: string) =>
  downloadFromApi(`${BASE}/exams/${id}/result-file`, {
    fallbackName: 'anexo-clinico',
  });

export const downloadPolicyFile = (id: string, version: number) =>
  downloadFromApi(`${BASE}/safety/policies/${id}/versions/${version}/file`, {
    fallbackName: 'anexo-politica',
  });

export const downloadExternalTrainingFile = (id: string) =>
  downloadFromApi(`${BASE}/training/external/${id}/file`, {
    fallbackName: 'certificado',
  });

export const useCompleteInspection = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      checklist: { item: string; ok?: boolean; note?: string }[];
      findings: {
        description: string;
        severity?: string;
        actionResponsibleId?: number;
        actionDueAt?: string;
      }[];
    }
  >(
    ({ id, ...body }) =>
      apiClient.post(`${SAF}/inspections/${id}/complete`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useEquipment = (enabled: boolean) =>
  useApiQuery<EmergencyEquipment[]>(key('equipment'), `${SAF}/equipment`, {
    enabled,
    ...DYN,
  });

export const useCreateEquipment = () =>
  useApiMutation<
    EmergencyEquipment,
    { kind: string; location: string; nextCheckAt?: string; expiresAt?: string }
  >((body) => apiClient.post<EmergencyEquipment>(`${SAF}/equipment`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useMeetings = (enabled: boolean) =>
  useApiQuery<SafetyMeeting[]>(key('meetings'), `${SAF}/meetings`, {
    enabled,
    ...DYN,
  });

export const useCreateMeeting = () =>
  useApiMutation<
    SafetyMeeting,
    { heldAt: string; title: string; minutes: string; decisions?: string }
  >((body) => apiClient.post<SafetyMeeting>(`${SAF}/meetings`, body), {
    invalidateKeys: INVALIDATE,
  });

// ── 10.4 Acidentes ──
const INC = `${BASE}/incidents`;

export const useIncidentKpis = () =>
  useApiQuery<IncidentKpis>(key('incident-kpis'), `${INC}/kpis`, DYN);

export const useIncidents = (params: {
  status?: string;
  mine?: string;
  page: number;
}) =>
  useApiQuery<Paginated<IncidentSummary>>(key('incidents', params), INC, {
    params: { ...params },
    ...DYN,
  });

export const useIncidentBoard = (enabled: boolean) =>
  useApiQuery<IncidentBoardColumn[]>(key('incident-board'), `${INC}/board`, {
    enabled,
    ...DYN,
  });

export const useIncident = (id: string | null) =>
  useApiQuery<IncidentDetail>(key('incident', id), `${INC}/${id}`, {
    enabled: id !== null,
    ...DYN,
  });

export const useIncidentTimeline = (id: string | null, enabled: boolean) =>
  useApiQuery<TimelineEvent[]>(
    key('incident-timeline', id),
    `${INC}/${id}/timeline`,
    {
      enabled: enabled && id !== null,
      ...DYN,
    },
  );

export const usePendingNotifications = (enabled: boolean) =>
  useApiQuery<PendingNotification[]>(
    key('incident-pending'),
    `${INC}/notifications/pending`,
    { enabled, ...DYN },
  );

export const useCreateIncident = () =>
  useApiMutation<
    { id: string },
    {
      kind: string;
      occurredAt: string;
      location?: string;
      description: string;
      severity?: string;
      immediateMeasures?: string;
      people?: { role: string; userId?: number; externalName?: string }[];
      photoFileIds?: string[];
      latitude?: number;
      longitude?: number;
    }
  >((body) => apiClient.post(INC, body), { invalidateKeys: INVALIDATE });

export const useUpdateIncident = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      injuryNature?: string;
      bodyPart?: string;
      lostDays?: number;
      cost?: string;
      sickLeave?: string;
      returnedAt?: string;
    }
  >(({ id, ...body }) => apiClient.patch(`${INC}/${id}`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useAdvanceIncident = () =>
  useApiMutation<unknown, { id: string; status: string }>(
    ({ id, ...body }) => apiClient.post(`${INC}/${id}/advance`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useUpsertInvestigation = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      responsibleId: number;
      method?: string;
      summary?: string;
      dueAt?: string;
    }
  >(({ id, ...body }) => apiClient.put(`${INC}/${id}/investigation`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useAddCause = () =>
  useApiMutation<
    unknown,
    { id: string; level: string; factor: string; description: string }
  >(
    ({ id, ...body }) =>
      apiClient.post(`${INC}/${id}/investigation/causes`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useCompleteInvestigation = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.post(`${INC}/${id}/investigation/complete`),
    { invalidateKeys: INVALIDATE },
  );

export const useCreateAction = () =>
  useApiMutation<
    CorrectiveAction,
    {
      incidentId?: string;
      findingId?: string;
      title: string;
      responsibleId: number;
      dueAt: string;
    }
  >((body) => apiClient.post<CorrectiveAction>(`${INC}/actions`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useUpdateAction = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      status?: string;
      evidenceNote?: string;
      evidenceFileId?: string;
      effectivenessNote?: string;
    }
  >(({ id, ...body }) => apiClient.patch(`${INC}/actions/${id}`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useUpdateNotification = () =>
  useApiMutation<
    unknown,
    {
      incidentId: string;
      id: string;
      status: string;
      reference?: string;
      proofFileId?: string;
    }
  >(
    ({ incidentId, id, ...body }) =>
      apiClient.patch(`${INC}/${incidentId}/notifications/${id}`, body),
    { invalidateKeys: INVALIDATE },
  );

// ── 10.5 Riscos ──
const RSK = `${BASE}/risks`;

export const useRiskKpis = () =>
  useApiQuery<RiskKpis>(key('risk-kpis'), `${RSK}/kpis`, DYN);

export const useRisks = (params: { level?: string; page: number }) =>
  useApiQuery<Paginated<RiskRow>>(key('risks', params), RSK, {
    params: { ...params },
    ...DYN,
  });

export const useRisk = (id: string | null) =>
  useApiQuery<RiskDetail>(key('risk', id), `${RSK}/${id}`, {
    enabled: id !== null,
    ...DYN,
  });

export const useRiskHeatmap = () =>
  useApiQuery<HeatCell[]>(key('risk-heatmap'), `${RSK}/heatmap`, DYN);

export const useCreateRisk = () =>
  useApiMutation<
    { id: string },
    {
      title: string;
      activity?: string;
      location?: string;
      positionIds?: number[];
      hazards: {
        description: string;
        category: string;
        inherentProb: number;
        inherentSev: number;
        residualProb?: number;
        residualSev?: number;
      }[];
    }
  >((body) => apiClient.post(RSK, body), { invalidateKeys: INVALIDATE });

export const useReviseRisk = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.post(`${RSK}/${id}/revise`, {}),
    { invalidateKeys: INVALIDATE },
  );

export const useAddMeasure = () =>
  useApiMutation<
    unknown,
    { hazardId: string; hierarchy: string; description: string; dueAt?: string }
  >(
    ({ hazardId, ...body }) =>
      apiClient.post(`${RSK}/hazards/${hazardId}/measures`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useUpdateMeasure = () =>
  useApiMutation<unknown, { id: string; status: string }>(
    ({ id, ...body }) => apiClient.patch(`${RSK}/measures/${id}`, body),
    { invalidateKeys: INVALIDATE },
  );

// ── 10.6 EPI ──
const PPE = `${BASE}/ppe`;

export const usePpeKpis = (enabled = true) =>
  useApiQuery<PpeKpis>(key('ppe-kpis'), `${PPE}/kpis`, { enabled, ...DYN });

export const usePpeTypes = () =>
  useApiQuery<PpeType[]>(key('ppe-types'), `${PPE}/types`, {
    params: { includeInactive: true },
    staleTime: STALE_TIME.SEMI_STATIC,
  });

export const useCreatePpeType = () =>
  useApiMutation<
    PpeType,
    {
      code: string;
      name: string;
      category: string;
      lifeMonths?: number;
      unitCost?: string;
      positionIds?: number[];
      riskCategories?: string[];
    }
  >((body) => apiClient.post<PpeType>(`${PPE}/types`, body), {
    invalidateKeys: INVALIDATE,
  });

export const usePpeStock = (enabled: boolean) =>
  useApiQuery<PpeStock[]>(key('ppe-stock'), `${PPE}/stock`, {
    enabled,
    ...DYN,
  });

export const useMovePpeStock = () =>
  useApiMutation<
    unknown,
    {
      typeId: string;
      location: string;
      delta: number;
      reason: string;
      minQuantity?: number;
    }
  >((body) => apiClient.post(`${PPE}/stock/movements`, body), {
    invalidateKeys: INVALIDATE,
  });

export const usePpeAssignments = (params: {
  expiring?: string;
  page: number;
}) =>
  useApiQuery<Paginated<PpeAssignment>>(
    key('ppe-assignments', params),
    `${PPE}/assignments`,
    {
      params: { ...params },
      ...DYN,
    },
  );

export const useMyPpe = () =>
  useApiQuery<PpeMine>(key('ppe-mine'), `${PPE}/mine`, DYN);

export const usePpeMissing = (enabled: boolean) =>
  useApiQuery<PpeMissing>(key('ppe-missing'), `${PPE}/missing`, {
    enabled,
    ...DYN,
  });

export const useAssignPpe = () =>
  useApiMutation<
    unknown,
    {
      userId: number;
      typeId: string;
      size?: string;
      quantity?: number;
      stockLocation?: string;
    }
  >((body) => apiClient.post(`${PPE}/assignments`, body), {
    invalidateKeys: INVALIDATE,
  });

export const usePpeAssignmentAction = () =>
  useApiMutation<unknown, { id: string; action: 'acknowledge' }>(
    ({ id, action }) => apiClient.post(`${PPE}/assignments/${id}/${action}`),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useReturnPpe = () =>
  useApiMutation<unknown, { id: string; status: string; reason: string }>(
    ({ id, ...body }) =>
      apiClient.post(`${PPE}/assignments/${id}/return`, body),
    { invalidateKeys: INVALIDATE },
  );

// ── 10.7 Formação ──
const TRN = `${BASE}/training`;

export const useTrainingKpis = (enabled: boolean) =>
  useApiQuery<TrainingKpis>(key('training-kpis'), `${TRN}/kpis`, {
    enabled,
    ...DYN,
  });

export const useTrainingRequirements = () =>
  useApiQuery<TrainingRequirement[]>(
    key('training-reqs'),
    `${TRN}/requirements`,
    {
      params: { includeInactive: true },
      staleTime: STALE_TIME.SEMI_STATIC,
    },
  );

interface TitledRow {
  id: number;
  title: string;
}

/** Cursos e formações publicados, para escolher num seletor em vez de escrever um ID. */
export const useRequirementSources = (enabled = true) => {
  const courses = useApiQuery<{ data: TitledRow[] }>(
    key('req-source-courses'),
    '/courses',
    {
      params: { limit: 100 },
      staleTime: STALE_TIME.SEMI_STATIC,
      enabled,
    },
  );
  const trainings = useApiQuery<{ data: TitledRow[] }>(
    key('req-source-trainings'),
    '/trainings',
    {
      params: { limit: 100 },
      staleTime: STALE_TIME.SEMI_STATIC,
      enabled,
    },
  );
  return {
    courses: courses.data?.data ?? [],
    trainings: trainings.data?.data ?? [],
    loading: courses.isLoading || trainings.isLoading,
  };
};

export const useCreateRequirement = () =>
  useApiMutation<
    TrainingRequirement,
    {
      name: string;
      courseId?: number;
      trainingId?: number;
      validityMonths?: number;
      blocksAssignment?: boolean;
      positionIds?: number[];
      riskCategories?: string[];
    }
  >(
    (body) => apiClient.post<TrainingRequirement>(`${TRN}/requirements`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useTrainingMatrix = (
  params: { status?: string; page: number },
  enabled: boolean,
) =>
  useApiQuery<TrainingMatrix>(key('training-matrix', params), `${TRN}/matrix`, {
    params: { ...params } as Params,
    enabled,
    ...DYN,
  });

export const useMyTraining = () =>
  useApiQuery<TrainingCell[]>(key('training-mine'), `${TRN}/mine`, DYN);

export const useEnrollNeeded = () =>
  useApiMutation<
    { enrolled: number; skipped: number },
    { requirementId: string }
  >((body) => apiClient.post(`${TRN}/enroll`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useAddExternalTraining = () =>
  useApiMutation<
    unknown,
    {
      requirementId: string;
      userId: number;
      entityName: string;
      completedAt: string;
      validUntil?: string;
      fileId?: string;
    }
  >((body) => apiClient.post(`${TRN}/external`, body), {
    invalidateKeys: INVALIDATE,
  });

// ── 10.8 Bem-estar ──
const WEL = `${BASE}/wellbeing`;

export const useWellbeingKpis = (enabled: boolean) =>
  useApiQuery<WellbeingKpis>(key('wellbeing-kpis'), `${WEL}/kpis`, {
    enabled,
    ...DYN,
  });

export const useWellbeingImpact = (enabled: boolean) =>
  useApiQuery<WellbeingImpactRow[]>(key('wellbeing-impact'), `${WEL}/impact`, {
    enabled,
    ...DYN,
  });

export const useWellbeingPrograms = (page: number) =>
  useApiQuery<Paginated<WellbeingProgram>>(
    key('wellbeing-programs', page),
    `${WEL}/programs`,
    {
      params: { page },
      ...DYN,
    },
  );

export const useCreateProgram = () =>
  useApiMutation<
    WellbeingProgram,
    {
      title: string;
      category: string;
      startsAt: string;
      description?: string;
      capacity?: number;
      budget?: string;
      isCampaign?: boolean;
    }
  >((body) => apiClient.post<WellbeingProgram>(`${WEL}/programs`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useProgramAction = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      action: 'enroll' | 'check-in' | 'announce' | 'cancel';
      score?: number;
    }
  >(
    ({ id, action }) => {
      if (action === 'cancel')
        return apiClient.delete(`${WEL}/programs/${id}/enroll`);
      return apiClient.post(`${WEL}/programs/${id}/${action}`);
    },
    { invalidateKeys: INVALIDATE },
  );

export const useProgramFeedback = () =>
  useApiMutation<unknown, { id: string; score: number; text?: string }>(
    ({ id, ...body }) => apiClient.post(`${WEL}/programs/${id}/feedback`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useSurveys = () =>
  useApiQuery<WellbeingSurvey[]>(key('surveys'), `${WEL}/surveys`, DYN);

export const useCreateSurvey = () =>
  useApiMutation<
    WellbeingSurvey,
    {
      title: string;
      questions: { id: string; text: string; scaleMax: number }[];
    }
  >((body) => apiClient.post<WellbeingSurvey>(`${WEL}/surveys`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useSurveyAction = () =>
  useApiMutation<unknown, { id: string; action: 'open' | 'close' }>(
    ({ id, action }) => apiClient.post(`${WEL}/surveys/${id}/${action}`),
    { invalidateKeys: INVALIDATE },
  );

export const useRespondSurvey = () =>
  useApiMutation<unknown, { id: string; answers: Record<string, number> }>(
    ({ id, answers }) =>
      apiClient.post(`${WEL}/surveys/${id}/respond`, { answers }),
    { invalidateKeys: INVALIDATE },
  );

export const useSurveyResults = (id: string | null) =>
  useApiQuery<SurveyResults>(
    key('survey-results', id),
    `${WEL}/surveys/${id}/results`,
    {
      enabled: id !== null,
      ...DYN,
    },
  );

export const useSupportRequests = (enabled: boolean) =>
  useApiQuery<SupportRequest[]>(key('support'), `${WEL}/support`, {
    enabled,
    ...DYN,
  });

export const useSupportCounts = (enabled: boolean) =>
  useApiQuery<{ open: number; inProgress: number }>(
    key('support-counts'),
    `${WEL}/support/counts`,
    {
      enabled,
      ...DYN,
    },
  );

export const useCreateSupportRequest = () =>
  useApiMutation<unknown, { message: string }>(
    (body) => apiClient.post(`${WEL}/support`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useUpdateSupportRequest = () =>
  useApiMutation<
    unknown,
    { id: string; status?: string; assignToMe?: boolean }
  >(({ id, ...body }) => apiClient.patch(`${WEL}/support/${id}`, body), {
    invalidateKeys: INVALIDATE,
  });

// ── 10.9 Indicadores ──
const IND = `${BASE}/indicators`;

export const useIndicatorDashboard = (params: { from: string; to: string }) =>
  useApiQuery<IndicatorDashboard>(
    key('ind-dashboard', params),
    `${IND}/dashboard`,
    {
      params: { ...params },
      ...DYN,
    },
  );

export const useIndicatorTrend = () =>
  useApiQuery<TrendPoint[]>(key('ind-trend'), `${IND}/trend`, DYN);

export const useIndicatorBreakdown = (params: { from: string; to: string }) =>
  useApiQuery<Breakdown>(key('ind-breakdown', params), `${IND}/breakdown`, {
    params: { ...params },
    ...DYN,
  });

export const useIndicatorPyramid = (params: { from: string; to: string }) =>
  useApiQuery<PyramidLevel[]>(key('ind-pyramid', params), `${IND}/pyramid`, {
    params: { ...params },
    ...DYN,
  });

export const useSnapshots = () =>
  useApiQuery<KpiSnapshot[]>(key('ind-snapshots'), `${IND}/snapshots`, DYN);

export const useCloseMonth = () =>
  useApiMutation<unknown, { period: string }>(
    (body) => apiClient.post(`${IND}/snapshots`, body),
    { invalidateKeys: INVALIDATE },
  );

export const downloadIndicators = (
  format: 'csv' | 'xlsx',
  params: { from: string; to: string },
) =>
  downloadFromApi(`${IND}/export/${format}`, {
    params,
    fallbackName: `indicadores-sst.${format}`,
  });

export const downloadAnnualReport = (year: number) =>
  downloadFromApi(`${IND}/report/annual`, {
    params: { year },
    fallbackName: `relatorio-sst-${year}.pdf`,
  });

// ── Lacunas de ecrã (calendário, perfil do cargo, inspeção de EPI, bloqueio, Payroll) ──
export const useExamCalendar = (range: { from: string; to: string }) =>
  useApiQuery<ExamCalendarEntry[]>(
    key('exams-calendar', range),
    `${EX}/calendar`,
    {
      params: { ...range },
      ...DYN,
    },
  );

export const usePositionProfile = (positionId: number | null) =>
  useApiQuery<PositionRiskProfile>(
    key('position-profile', { positionId }),
    `${OCC}/position-profile/${positionId ?? 0}`,
    { enabled: positionId !== null, ...DYN },
  );

export const useInspectPpe = () =>
  useApiMutation<
    unknown,
    { id: string; result: 'OK' | 'REPLACE' | 'FAIL'; note?: string }
  >(
    ({ id, ...body }) =>
      apiClient.post(`${PPE}/assignments/${id}/inspect`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useTrainingCheck = (userId: number | null) =>
  useApiQuery<RiskPostCheck>(
    key('training-check', { userId }),
    `${TRN}/check/${userId ?? 0}`,
    { enabled: userId !== null, ...DYN },
  );

export const downloadPayrollExport = (range: { from: string; to: string }) =>
  downloadFromApi(`${INC}/payroll-export`, {
    params: range,
    fallbackName: 'baixas-sst-payroll.csv',
  });

// ── Planos de emergência (brigadas, pontos de encontro, contactos, simulacros) ──
const EMG = `${BASE}/safety/emergency`;

export const useEmergencyPlan = (planId: string) =>
  useApiQuery<EmergencyOverview>(
    key('emergency', { planId }),
    `${EMG}/plans/${planId}`,
    DYN,
  );

export const useAddBrigadeMember = () =>
  useApiMutation<
    unknown,
    { planId: string; userId: number; role: string; isDeputy?: boolean }
  >(
    ({ planId, ...body }) =>
      apiClient.post(`${EMG}/plans/${planId}/brigade`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useRemoveBrigadeMember = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${EMG}/brigade/${id}`),
    { invalidateKeys: INVALIDATE },
  );

export const useCreateAssemblyPoint = () =>
  useApiMutation<
    unknown,
    {
      planId: string;
      name: string;
      location: string;
      capacity?: number;
      notes?: string;
    }
  >(
    ({ planId, ...body }) =>
      apiClient.post(`${EMG}/plans/${planId}/points`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useCreateEmergencyContact = () =>
  useApiMutation<
    unknown,
    { planId: string; name: string; phone: string; kind?: string }
  >(
    ({ planId, ...body }) =>
      apiClient.post(`${EMG}/plans/${planId}/contacts`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useRemoveEmergencyContact = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.delete(`${EMG}/contacts/${id}`),
    { invalidateKeys: INVALIDATE },
  );

export const useScheduleDrill = () =>
  useApiMutation<
    EmergencyDrill,
    {
      planId: string;
      title: string;
      scenario?: string;
      location?: string;
      plannedAt: string;
      durationMin?: number;
      departmentId?: number;
    }
  >(
    ({ planId, ...body }) =>
      apiClient.post<EmergencyDrill>(`${EMG}/plans/${planId}/drills`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );

export const useCompleteDrill = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      evacuationSeconds?: number;
      presentCount?: number;
      observations?: string;
    }
  >(({ id, ...body }) => apiClient.post(`${EMG}/drills/${id}/complete`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useCancelDrill = () =>
  useApiMutation<unknown, string>(
    (id) => apiClient.post(`${EMG}/drills/${id}/cancel`),
    { invalidateKeys: INVALIDATE },
  );
