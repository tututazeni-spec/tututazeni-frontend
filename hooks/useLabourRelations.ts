// hooks/useLabourRelations.ts
// Dados do módulo 11 — Relações Laborais (docs/relacoes-laborais-disciplinar.md).
// Toda a invalidação passa por queryKeys.labourRelations.all.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  CreateFollowUpBody,
  CreateInfractionBody,
  CreateOccurrenceBody,
  CreateSanctionBody,
  LrInfractionType,
  LrOccurrenceBoard,
  LrOccurrenceDetail,
  LrOccurrenceFilters,
  LrOccurrenceFollowUp,
  LrOccurrenceKpis,
  LrOccurrenceList,
  LrOccurrenceParticipant,
  LrOccurrenceSummary,
  LrOccurrenceType,
  LrSanctionType,
  LrSettings,
  LrSettingsPatch,
  LrTimelineEvent,
  TriageBody,
  CreateDisciplinaryBody,
  DecideBody,
  DeliverChargeBody,
  FinalReportBody,
  IssueChargeBody,
  LrDisciplinaryDocument,
  LrProposal,
  ResolveAppealBody,
  ResolveProposalBody,
  SubmitResponseBody,
  LrDocumentKind,
  CreateDiligenceBody,
  CreateEvidenceBody,
  CreateHearingBody,
  LrDeadline,
  LrDiligence,
  LrDisciplinaryDetail,
  LrDisciplinaryFilters,
  LrDisciplinaryKpis,
  LrDisciplinaryList,
  LrDisciplinarySummary,
  LrEvidence,
  LrHearing,
  LrOpinion,
  LrRecidivism,
  LrSuspension,
  LrUploadedFile,
  PreliminaryBody,
  ProposeSuspensionBody,
  UpdateHearingBody,
} from '@/components/labour-relations/types';

const BASE = '/labour-relations';
const INVALIDATE = [queryKeys.labourRelations.all];

export const useLrSettings = (enabled = true) =>
  useApiQuery<LrSettings>(
    queryKeys.labourRelations.area('settings'),
    `${BASE}/settings`,
    { enabled, staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useUpdateLrSettings = () =>
  useApiMutation<LrSettings, LrSettingsPatch>(
    (body) => apiClient.patch<LrSettings>(`${BASE}/settings`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useLrInfractions = () =>
  useApiQuery<LrInfractionType[]>(
    queryKeys.labourRelations.area('infractions'),
    `${BASE}/catalogs/infractions`,
    { params: { includeInactive: true }, staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useCreateLrInfraction = () =>
  useApiMutation<LrInfractionType, CreateInfractionBody>(
    (body) =>
      apiClient.post<LrInfractionType>(`${BASE}/catalogs/infractions`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useToggleLrInfraction = () =>
  useApiMutation<LrInfractionType, { id: string; isActive: boolean }>(
    ({ id, isActive }) =>
      apiClient.patch<LrInfractionType>(`${BASE}/catalogs/infractions/${id}`, {
        isActive,
      }),
    { invalidateKeys: INVALIDATE },
  );

export const useLrSanctions = () =>
  useApiQuery<LrSanctionType[]>(
    queryKeys.labourRelations.area('sanctions'),
    `${BASE}/catalogs/sanctions`,
    { params: { includeInactive: true }, staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useCreateLrSanction = () =>
  useApiMutation<LrSanctionType, CreateSanctionBody>(
    (body) =>
      apiClient.post<LrSanctionType>(`${BASE}/catalogs/sanctions`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useToggleLrSanction = () =>
  useApiMutation<LrSanctionType, { id: string; isActive: boolean }>(
    ({ id, isActive }) =>
      apiClient.patch<LrSanctionType>(`${BASE}/catalogs/sanctions/${id}`, {
        isActive,
      }),
    { invalidateKeys: INVALIDATE },
  );

// ── 11.3 Ocorrências ──
const OCC = `${BASE}/occurrences`;

export const useLrOccurrenceTypes = () =>
  useApiQuery<LrOccurrenceType[]>(
    queryKeys.labourRelations.area('occurrence-types'),
    `${OCC}/types`,
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

export const useLrOccurrenceKpis = () =>
  useApiQuery<LrOccurrenceKpis>(
    queryKeys.labourRelations.area('occurrence-kpis'),
    `${OCC}/kpis`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrences = (filters: LrOccurrenceFilters) =>
  useApiQuery<LrOccurrenceList>(
    queryKeys.labourRelations.area('occurrences', filters),
    OCC,
    { params: { ...filters }, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrenceBoard = (
  filters: Omit<LrOccurrenceFilters, 'status' | 'page'>,
  enabled: boolean,
) =>
  useApiQuery<LrOccurrenceBoard>(
    queryKeys.labourRelations.area('occurrence-board', filters),
    `${OCC}/board`,
    { params: { ...filters }, enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrenceQueue = (enabled: boolean) =>
  useApiQuery<LrOccurrenceSummary[]>(
    queryKeys.labourRelations.area('occurrence-queue'),
    `${OCC}/queue`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrence = (id: string) =>
  useApiQuery<LrOccurrenceDetail>(
    queryKeys.labourRelations.area('occurrence', id),
    `${OCC}/${id}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrOccurrenceTimeline = (id: string) =>
  useApiQuery<LrTimelineEvent[]>(
    queryKeys.labourRelations.area('occurrence-timeline', id),
    `${OCC}/${id}/timeline`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useCreateLrOccurrence = () =>
  useApiMutation<LrOccurrenceDetail, CreateOccurrenceBody>(
    (body) => apiClient.post<LrOccurrenceDetail>(OCC, body),
    { invalidateKeys: INVALIDATE },
  );

export const useTriageLrOccurrence = (id: string) =>
  useApiMutation<LrOccurrenceDetail, TriageBody>(
    (body) => apiClient.post<LrOccurrenceDetail>(`${OCC}/${id}/triage`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useResolveLrOccurrence = (id: string) =>
  useApiMutation<LrOccurrenceDetail, { notes: string }>(
    (body) => apiClient.post<LrOccurrenceDetail>(`${OCC}/${id}/resolve`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useVoidLrOccurrence = (id: string) =>
  useApiMutation<LrOccurrenceDetail, { reason: string }>(
    (body) => apiClient.post<LrOccurrenceDetail>(`${OCC}/${id}/void`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useAddLrFollowUp = (id: string) =>
  useApiMutation<LrOccurrenceFollowUp, CreateFollowUpBody>(
    (body) =>
      apiClient.post<LrOccurrenceFollowUp>(`${OCC}/${id}/follow-ups`, body),
    { invalidateKeys: INVALIDATE },
  );

export const useUpdateLrFollowUp = (id: string) =>
  useApiMutation<
    LrOccurrenceFollowUp,
    { followUpId: string; done?: boolean; outcome?: string }
  >(
    ({ followUpId, ...body }) =>
      apiClient.patch<LrOccurrenceFollowUp>(
        `${OCC}/${id}/follow-ups/${followUpId}`,
        body,
      ),
    { invalidateKeys: INVALIDATE },
  );

export const useMarkLrParticipantInformed = (id: string) =>
  useApiMutation<LrOccurrenceParticipant, string>(
    (participantId) =>
      apiClient.post<LrOccurrenceParticipant>(
        `${OCC}/${id}/participants/${participantId}/informed`,
        {},
      ),
    { invalidateKeys: INVALIDATE },
  );

// ── 11.2 Processos disciplinares ──
const DIS = `${BASE}/disciplinary`;

export const useLrDisciplinaryKpis = (enabled = true) =>
  useApiQuery<LrDisciplinaryKpis>(
    queryKeys.labourRelations.area('disciplinary-kpis'),
    `${DIS}/kpis`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrDisciplinaryList = (filters: LrDisciplinaryFilters) =>
  useApiQuery<LrDisciplinaryList>(
    queryKeys.labourRelations.area('disciplinary', filters),
    DIS,
    { params: { ...filters }, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrDisciplinaryQueue = (enabled: boolean) =>
  useApiQuery<LrDisciplinarySummary[]>(
    queryKeys.labourRelations.area('disciplinary-queue'),
    `${DIS}/queue`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrDisciplinaryCase = (id: string) =>
  useApiQuery<LrDisciplinaryDetail>(
    queryKeys.labourRelations.area('disciplinary-case', id),
    `${DIS}/${id}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrDisciplinaryTimeline = (id: string, enabled = true) =>
  useApiQuery<LrTimelineEvent[]>(
    queryKeys.labourRelations.area('disciplinary-timeline', id),
    `${DIS}/${id}/timeline`,
    { enabled, staleTime: STALE_TIME.DYNAMIC, meta: { silent: true } },
  );

export const useLrDisciplinaryDeadlines = (id: string, enabled = true) =>
  useApiQuery<LrDeadline[]>(
    queryKeys.labourRelations.area('disciplinary-deadlines', id),
    `${DIS}/${id}/deadlines`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLrDisciplinaryRecidivism = (id: string, enabled: boolean) =>
  useApiQuery<LrRecidivism>(
    queryKeys.labourRelations.area('disciplinary-recidivism', id),
    `${DIS}/${id}/recidivism`,
    { enabled, staleTime: STALE_TIME.DYNAMIC, meta: { silent: true } },
  );

export const useCreateLrDisciplinary = () =>
  useApiMutation<LrDisciplinarySummary, CreateDisciplinaryBody>(
    (body) => apiClient.post<LrDisciplinarySummary>(DIS, body),
    { invalidateKeys: INVALIDATE },
  );

/** Ação POST sobre um processo (`/disciplinary/:id/<path>`); a resposta depende da ação. */
function useDisciplinaryPost<TBody, TRes = LrDisciplinaryDetail>(
  id: string,
  path: string,
) {
  return useApiMutation<TRes, TBody>(
    (body) => apiClient.post<TRes>(`${DIS}/${id}/${path}`, body ?? {}),
    { invalidateKeys: INVALIDATE },
  );
}

export const useStartLrAnalysis = (id: string) =>
  useDisciplinaryPost<undefined>(id, 'start-analysis');
export const usePreliminaryLrDisciplinary = (id: string) =>
  useDisciplinaryPost<PreliminaryBody>(id, 'preliminary');
export const useAssignLrInstructor = (id: string) =>
  useDisciplinaryPost<{ userId: number }>(id, 'instructor');
export const useAssignLrDecisionMaker = (id: string) =>
  useDisciplinaryPost<{ userId: number }>(id, 'decision-maker');
export const useAddLrDiligence = (id: string) =>
  useDisciplinaryPost<CreateDiligenceBody, LrDiligence>(id, 'diligences');
export const useAddLrEvidence = (id: string) =>
  useDisciplinaryPost<CreateEvidenceBody, LrEvidence>(id, 'evidences');
export const useVoidLrEvidence = (id: string) =>
  useApiMutation<LrEvidence, { evidenceId: string; reason: string }>(
    ({ evidenceId, reason }) =>
      apiClient.post<LrEvidence>(`${DIS}/${id}/evidences/${evidenceId}/void`, {
        reason,
      }),
    { invalidateKeys: INVALIDATE },
  );
export const useAddLrHearing = (id: string) =>
  useDisciplinaryPost<CreateHearingBody, LrHearing>(id, 'hearings');
export const useUpdateLrHearing = (id: string) =>
  useApiMutation<LrHearing, { hearingId: string } & UpdateHearingBody>(
    ({ hearingId, ...body }) =>
      apiClient.post<LrHearing>(`${DIS}/${id}/hearings/${hearingId}`, body),
    { invalidateKeys: INVALIDATE },
  );
export const useAddLrOpinion = (id: string) =>
  useDisciplinaryPost<{ text: string; fileUrl?: string }, LrOpinion>(
    id,
    'opinions',
  );
export const useProposeLrSuspension = (id: string) =>
  useDisciplinaryPost<ProposeSuspensionBody, LrSuspension>(id, 'suspensions');
export const useResolveLrSuspension = (id: string) =>
  useApiMutation<LrSuspension, { suspensionId: string; approve: boolean }>(
    ({ suspensionId, approve }) =>
      apiClient.post<LrSuspension>(
        `${DIS}/${id}/suspensions/${suspensionId}/resolve`,
        { approve },
      ),
    { invalidateKeys: INVALIDATE },
  );
export const useEndLrSuspension = (id: string) =>
  useApiMutation<LrSuspension, string>(
    (suspensionId) =>
      apiClient.post<LrSuspension>(
        `${DIS}/${id}/suspensions/${suspensionId}/end`,
        {},
      ),
    { invalidateKeys: INVALIDATE },
  );

type DeadlineAction =
  | { deadlineId: string; action: 'pause'; reason: string }
  | { deadlineId: string; action: 'resume' }
  | { deadlineId: string; action: 'extend'; newDueAt: string; reason: string };

export const useLrDeadlineAction = (id: string) =>
  useApiMutation<LrDeadline, DeadlineAction>(
    ({ deadlineId, action, ...body }) =>
      apiClient.post<LrDeadline>(
        `${DIS}/${id}/deadlines/${deadlineId}/${action}`,
        body,
      ),
    { invalidateKeys: INVALIDATE },
  );

/** Carrega um ficheiro para o armazenamento (finalidade das provas disciplinares). */
export const useUploadLrEvidenceFile = () =>
  useApiMutation<LrUploadedFile, { fileName: string; dataUrl: string }>(
    (body) =>
      apiClient.post<LrUploadedFile>('/uploads', {
        ...body,
        policy: 'EVIDENCE',
        purpose: 'LR_DISCIPLINARY_EVIDENCE',
      }),
    {},
  );

// ── 11.2 — Parte 2 ──
export const useIssueLrCharge = (id: string) =>
  useDisciplinaryPost<IssueChargeBody>(id, 'charge');
export const useDeliverLrCharge = (id: string) =>
  useDisciplinaryPost<DeliverChargeBody>(id, 'charge/deliver');
export const useAcknowledgeLrCharge = (id: string) =>
  useDisciplinaryPost<undefined>(id, 'charge/acknowledge');
export const useSubmitLrResponse = (id: string) =>
  useDisciplinaryPost<SubmitResponseBody>(id, 'response');
export const useLrFinalReport = (id: string) =>
  useDisciplinaryPost<FinalReportBody>(id, 'final-report');
export const useDecideLrDisciplinary = (id: string) =>
  useDisciplinaryPost<DecideBody>(id, 'decision');
export const useCommunicateLrDecision = (id: string) =>
  useDisciplinaryPost<undefined>(id, 'decision/communicate');
export const useFileLrAppeal = (id: string) =>
  useDisciplinaryPost<{ grounds: string }>(id, 'appeal');
export const useResolveLrAppeal = (id: string) =>
  useDisciplinaryPost<ResolveAppealBody>(id, 'appeal/resolve');
export const useCloseLrDisciplinary = (id: string) =>
  useDisciplinaryPost<undefined>(id, 'close');
export const useArchiveLrDisciplinary = (id: string) =>
  useDisciplinaryPost<{ reason: string }>(id, 'archive');
export const useVoidLrDisciplinary = (id: string) =>
  useDisciplinaryPost<{ reason: string }>(id, 'void');

export const useLrDisciplinaryProposals = (id: string, enabled: boolean) =>
  useApiQuery<LrProposal[]>(
    queryKeys.labourRelations.area('disciplinary-proposals', id),
    `${DIS}/${id}/proposals`,
    { enabled, staleTime: STALE_TIME.DYNAMIC, meta: { silent: true } },
  );

export const useResolveLrProposal = (id: string) =>
  useApiMutation<LrProposal, ResolveProposalBody>(
    ({ proposalId, ...body }) =>
      apiClient.post<LrProposal>(
        `${DIS}/${id}/proposals/${proposalId}/resolve`,
        body,
      ),
    { invalidateKeys: INVALIDATE },
  );

const DOCS = `${BASE}/disciplinary-documents`;

export const useLrDisciplinaryDocuments = (id: string) =>
  useApiQuery<LrDisciplinaryDocument[]>(
    queryKeys.labourRelations.area('disciplinary-documents', id),
    `${DOCS}/cases/${id}`,
    { staleTime: STALE_TIME.DYNAMIC, meta: { silent: true } },
  );

export const useGenerateLrDocument = (id: string) =>
  useApiMutation<
    LrDisciplinaryDocument,
    { kind: LrDocumentKind; hearingId?: string }
  >(
    (body) =>
      apiClient.post<LrDisciplinaryDocument>(`${DOCS}/cases/${id}`, body),
    {
      invalidateKeys: INVALIDATE,
    },
  );
