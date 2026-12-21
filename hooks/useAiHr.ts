// hooks/useAiHr.ts
// Dados do módulo 16 — IA aplicada ao RH. Uma escrita refresca o módulo inteiro
// (queryKeys.aiHr.all): as abas partilham KPIs e sugestões.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  TalentBiasReport,
  TalentCandidatesResult,
  TalentCompareResult,
  TalentHiddenResult,
  TalentOverview,
  TalentPoolPurpose,
  TalentPoolResult,
  TalentRecentItem,
  TalentSearchResult,
  TalentSuggestionDetail,
  TalentTargetBody,
  TalentTargets,
  RiskConfig,
  RiskOverview,
  RiskPrecisionRow,
  RiskScanResult,
  RiskSignal,
  RiskSignalsFilters,
  RiskSignalsPage,
  RiskStatus,
  WorkforceAnalyzeBody,
  WorkforceAnalyzeResult,
  WorkforceHistoryItem,
  WorkforceLatest,
  WorkforceOverview,
  PerformanceAnalyzeBody,
  PerformanceAnalyzeResult,
  PerformanceBiasReport,
  PerformanceCycleOption,
  PerformanceDraftResult,
  PerformanceGuidePayload,
  PerformanceHistoryItem,
  PerformanceLatest,
  PerformanceOverview,
  PerformancePerson,
  PerformanceSummaryPayload,
  SentimentAnalyzeBody,
  SentimentAnalyzeResult,
  SentimentHistoryItem,
  SentimentLatest,
  SentimentOverview,
  SentimentSurveyOption,
  AiSuggestion,
  AssistantChatBody,
  AssistantChatResult,
  AssistantOverview,
  ConversationDetail,
  ConversationSummary,
  CareerAddToPdiBody,
  BiasReportView,
  DuplicatePair,
  RecruitmentGenerateKind,
  RecruitmentGenerateResult,
  RecruitmentMessagePurpose,
  RecruitmentOrganization,
  RecruitmentOverview,
  DocumentBatchResult,
  DocumentConfirmBody,
  DocumentDetail,
  DocumentFile,
  DocumentListItem,
  DocumentStatus,
  DocumentsOverview,
  CareerAddToPdiResult,
  CareerGenerateResult,
  CareerGuideAudience,
  CareerGuideResult,
  CareerLatest,
  CareerOpportunities,
  CareerOverview,
  CareerPreferences,
  CareerRoleOption,
  CareerSharedResult,
  CareerSimulation,
  CareerTeamMember,
  SkillsCatalogDecisionBody,
  SkillsCatalogGenerateResult,
  SkillsCatalogLatest,
  SkillsExtractBody,
  SkillsExtractResult,
  SkillsLatest,
  SkillsMap,
  SkillsOverview,
  SkillsPeopleSearch,
  SkillsSupported,
  SkillsTeamMember,
  SkillsDecisionBody,
  SkillInferenceItem,
  LearningGenerateResult,
  LearningLatest,
  LearningOverview,
  LearningSupported,
  LearningTeamMember,
  LearningTeamNeeds,
  KnowledgeAskBody,
  KnowledgeAskResult,
  KnowledgeGap,
  KnowledgeOverview,
  KnowledgeSourcesInfo,
  KnowledgeSyncStats,
  KnowledgeSourceType,
} from '@/components/ai-hr/types';

const BASE = '/ai-hr';
const INVALIDATE = [queryKeys.aiHr.all];

// ─── 16.1 AI HR Assistant ───────────────────────────────────────────────

export const useAssistantOverview = () =>
  useApiQuery<AssistantOverview>(
    queryKeys.aiHr.area('assistant-overview'),
    `${BASE}/assistant/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useAssistantConversations = () =>
  useApiQuery<ConversationSummary[]>(
    queryKeys.aiHr.area('assistant-conversations'),
    `${BASE}/assistant/conversations`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useAssistantConversation = (id: string | null) =>
  useApiQuery<ConversationDetail>(
    queryKeys.aiHr.area('assistant-conversation', id),
    `${BASE}/assistant/conversations/${id}`,
    { enabled: id !== null, staleTime: STALE_TIME.REALTIME },
  );

/** Não invalida a conversa aberta: o painel acrescenta a resposta localmente. */
export const useAssistantChat = () =>
  useApiMutation<AssistantChatResult, AssistantChatBody>(
    (body) =>
      apiClient.post<AssistantChatResult>(`${BASE}/assistant/chat`, body),
    {
      invalidateKeys: [
        queryKeys.aiHr.area('assistant-overview'),
        queryKeys.aiHr.area('assistant-conversations'),
        queryKeys.aiHr.area('assistant-conversation'),
      ],
    },
  );

export const useDeleteConversation = () =>
  useApiMutation<{ deleted: number }, string>(
    (id) => apiClient.delete(`${BASE}/assistant/conversations/${id}`),
    { invalidateKeys: INVALIDATE },
  );

export const useDeleteAllConversations = () =>
  useApiMutation<{ deleted: number }, void>(
    () => apiClient.delete(`${BASE}/assistant/conversations`),
    { invalidateKeys: INVALIDATE },
  );

export const useMessageFeedback = () =>
  useApiMutation<
    { id: string; helpful: boolean },
    { id: string; helpful: boolean }
  >(
    ({ id, helpful }) =>
      apiClient.post(`${BASE}/assistant/messages/${id}/feedback`, { helpful }),
    { invalidateKeys: [queryKeys.aiHr.area('assistant-overview')] },
  );

// ─── Sugestões (camada comum) ───────────────────────────────────────────

export type SuggestionDecision =
  | { id: string; decision: 'accept' | 'reject'; reason?: string }
  | {
      id: string;
      decision: 'edit';
      reason?: string;
      payload: Record<string, unknown>;
    };

export const useDecideSuggestion = () =>
  useApiMutation<AiSuggestion, SuggestionDecision>(
    (v) =>
      apiClient.post<AiSuggestion>(
        `${BASE}/suggestions/${v.id}/${v.decision}`,
        v.decision === 'edit'
          ? { reason: v.reason, payload: v.payload }
          : { reason: v.reason },
      ),
    { invalidateKeys: INVALIDATE },
  );

// ─── Governação mínima (activar a funcionalidade; o painel completo vive em Settings) ──

export const useSetAssistantEnabled = () =>
  useApiMutation<unknown, boolean>(
    (enabled) => apiClient.patch(`${BASE}/features/HR_ASSISTANT`, { enabled }),
    { invalidateKeys: INVALIDATE },
  );

// ─── 16.10 AI Knowledge Assistant ───────────────────────────────────────

export const useKnowledgeOverview = () =>
  useApiQuery<KnowledgeOverview>(
    queryKeys.aiHr.area('knowledge-overview'),
    `${BASE}/knowledge/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useKnowledgeAsk = () =>
  useApiMutation<KnowledgeAskResult, KnowledgeAskBody>(
    (body) => apiClient.post<KnowledgeAskResult>(`${BASE}/knowledge/ask`, body),
    { invalidateKeys: [queryKeys.aiHr.area('knowledge-overview')] },
  );

export const useKnowledgeFeedback = () =>
  useApiMutation<
    { id: string; helpful: boolean },
    { id: string; helpful: boolean }
  >(
    ({ id, helpful }) =>
      apiClient.post(`${BASE}/knowledge/messages/${id}/feedback`, { helpful }),
    { invalidateKeys: [queryKeys.aiHr.area('knowledge-overview')] },
  );

/** Prepara o pedido ao atendimento: devolve uma sugestão que o utilizador decide. */
export const useKnowledgeProposeTicket = () =>
  useApiMutation<AiSuggestion, string>(
    (id) =>
      apiClient.post<AiSuggestion>(
        `${BASE}/knowledge/messages/${id}/ticket`,
        {},
      ),
    { invalidateKeys: INVALIDATE },
  );

export const useKnowledgeSources = (enabled: boolean) =>
  useApiQuery<KnowledgeSourcesInfo>(
    queryKeys.aiHr.area('knowledge-sources'),
    `${BASE}/knowledge/sources`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useKnowledgeGaps = (enabled: boolean) =>
  useApiQuery<KnowledgeGap[]>(
    queryKeys.aiHr.area('knowledge-gaps'),
    `${BASE}/knowledge/gaps`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useUpdateKnowledgeSources = () =>
  useApiMutation<
    { stats: KnowledgeSyncStats[] },
    {
      sources?: Partial<Record<KnowledgeSourceType, boolean>>;
      excludeKeywords?: string[];
    }
  >((body) => apiClient.put(`${BASE}/knowledge/sources`, body), {
    invalidateKeys: INVALIDATE,
  });

export const useKnowledgeReindex = () =>
  useApiMutation<{ stats: KnowledgeSyncStats[] }, void>(
    () => apiClient.post(`${BASE}/knowledge/reindex`, {}),
    { invalidateKeys: INVALIDATE },
  );

export const useSetKnowledgeEnabled = () =>
  useApiMutation<unknown, boolean>(
    (enabled) => apiClient.patch(`${BASE}/features/KNOWLEDGE`, { enabled }),
    { invalidateKeys: INVALIDATE },
  );

// ─── 16.3 AI Learning Recommendations ───────────────────────────────────

const LEARN = `${BASE}/learning`;
const LEARN_KEYS = [
  queryKeys.aiHr.area('learning-overview'),
  queryKeys.aiHr.area('learning-latest'),
];

export const useLearningOverview = () =>
  useApiQuery<LearningOverview>(
    queryKeys.aiHr.area('learning-overview'),
    `${LEARN}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useLearningLatest = (enabled: boolean) =>
  useApiQuery<LearningLatest>(
    queryKeys.aiHr.area('learning-latest'),
    `${LEARN}/recommendations/latest`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useGenerateLearning = () =>
  useApiMutation<LearningGenerateResult, { refresh?: boolean }>(
    (body) =>
      apiClient.post<LearningGenerateResult>(`${LEARN}/recommendations`, body),
    { invalidateKeys: LEARN_KEYS },
  );

export const useLearningHide = () =>
  useApiMutation<
    { hidden: string[] },
    { id: string; key: string; restore?: boolean }
  >(
    ({ id, ...body }) =>
      apiClient.post<{ hidden: string[] }>(
        `${LEARN}/suggestions/${id}/hide`,
        body,
      ),
    { invalidateKeys: [queryKeys.aiHr.area('learning-latest')] },
  );

export const useLearningFeedback = () =>
  useApiMutation<unknown, { id: string; helpful: boolean }>(({ id, helpful }) =>
    apiClient.post(`${LEARN}/suggestions/${id}/feedback`, { helpful }),
  );

export const useLearningTeam = (enabled: boolean) =>
  useApiQuery<{ items: LearningTeamMember[] }>(
    queryKeys.aiHr.area('learning-team'),
    `${LEARN}/team`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useLearningSupported = (employeeId: number | null) =>
  useApiQuery<LearningSupported>(
    queryKeys.aiHr.area('learning-supported', employeeId),
    `${LEARN}/team/${employeeId}`,
    { enabled: employeeId !== null, staleTime: STALE_TIME.REALTIME },
  );

export const useLearningTeamNeeds = (enabled: boolean) =>
  useApiQuery<LearningTeamNeeds>(
    queryKeys.aiHr.area('learning-team-needs'),
    `${LEARN}/team-needs`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

// ─── 16.11 AI Career Recommendations ────────────────────────────────────

const CAREER = `${BASE}/career`;
const CAREER_KEYS = [
  queryKeys.aiHr.area('career-overview'),
  queryKeys.aiHr.area('career-latest'),
  queryKeys.aiHr.area('career-opportunities'),
];

export const useCareerOverview = () =>
  useApiQuery<CareerOverview>(
    queryKeys.aiHr.area('career-overview'),
    `${CAREER}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useCareerLatest = (enabled: boolean) =>
  useApiQuery<CareerLatest>(
    queryKeys.aiHr.area('career-latest'),
    `${CAREER}/recommendations/latest`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useUpdateCareerPreferences = () =>
  useApiMutation<
    CareerPreferences,
    { optedIn?: boolean; shareWithManager?: boolean }
  >((body) => apiClient.put<CareerPreferences>(`${CAREER}/preferences`, body), {
    invalidateKeys: CAREER_KEYS,
  });

export const useGenerateCareer = () =>
  useApiMutation<CareerGenerateResult, { refresh?: boolean }>(
    (body) =>
      apiClient.post<CareerGenerateResult>(`${CAREER}/recommendations`, body),
    { invalidateKeys: CAREER_KEYS },
  );

export const useCareerSimulate = () =>
  useApiMutation<CareerSimulation, number>((targetRoleId) =>
    apiClient.post<CareerSimulation>(`${CAREER}/simulate`, { targetRoleId }),
  );

export const useCareerOpportunities = (enabled: boolean) =>
  useApiQuery<CareerOpportunities>(
    queryKeys.aiHr.area('career-opportunities'),
    `${CAREER}/opportunities`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useCareerGuide = () =>
  useApiMutation<
    CareerGuideResult,
    { audience: CareerGuideAudience; employeeId?: number }
  >((body) => apiClient.post<CareerGuideResult>(`${CAREER}/guide`, body));

export const useCareerAddToPdi = () =>
  useApiMutation<CareerAddToPdiResult, CareerAddToPdiBody>(
    ({ id, ...body }) =>
      apiClient.post<CareerAddToPdiResult>(
        `${CAREER}/suggestions/${id}/pdi`,
        body,
      ),
    { invalidateKeys: CAREER_KEYS },
  );

export const useCareerFeedback = () =>
  useApiMutation<unknown, { id: string; helpful: boolean }>(({ id, helpful }) =>
    apiClient.post(`${CAREER}/suggestions/${id}/feedback`, { helpful }),
  );

export const useCareerTeam = (enabled: boolean) =>
  useApiQuery<{ items: CareerTeamMember[] }>(
    queryKeys.aiHr.area('career-team'),
    `${CAREER}/team`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useCareerShared = (employeeId: number | null) =>
  useApiQuery<CareerSharedResult>(
    queryKeys.aiHr.area('career-shared', employeeId),
    `${CAREER}/team/${employeeId}`,
    { enabled: employeeId !== null, staleTime: STALE_TIME.REALTIME },
  );

/** Funções de carreira activas, para o simulador «e se…». */
export const useCareerRoleOptions = (enabled: boolean) =>
  useApiQuery<CareerRoleOption[]>(
    queryKeys.aiHr.area('career-role-options'),
    '/career-plans/roles',
    { enabled, staleTime: STALE_TIME.STATIC },
  );

// ─── 16.9 AI Document Processing ────────────────────────────────────────

const DOCS = `${BASE}/documents`;
const DOC_KEYS = [
  queryKeys.aiHr.area('documents-overview'),
  queryKeys.aiHr.area('documents-list'),
  queryKeys.aiHr.area('documents-detail'),
];

export const useDocumentsOverview = () =>
  useApiQuery<DocumentsOverview>(
    queryKeys.aiHr.area('documents-overview'),
    `${DOCS}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useDocumentExtractions = (status: DocumentStatus | undefined) =>
  useApiQuery<{ items: DocumentListItem[] }>(
    queryKeys.aiHr.area('documents-list', status ?? 'all'),
    `${DOCS}/extractions`,
    { params: status ? { status } : undefined, staleTime: STALE_TIME.DYNAMIC },
  );

export const useDocumentDetail = (id: string | null) =>
  useApiQuery<DocumentDetail>(
    queryKeys.aiHr.area('documents-detail', id),
    `${DOCS}/extractions/${id}`,
    { enabled: id !== null, staleTime: STALE_TIME.REALTIME },
  );

export const useDocumentFile = (id: string | null) =>
  useApiQuery<DocumentFile>(
    queryKeys.aiHr.area('documents-file', id),
    `${DOCS}/extractions/${id}/file`,
    { enabled: id !== null, staleTime: STALE_TIME.STATIC },
  );

/** Carrega o ficheiro (POST /uploads) e extrai; devolve o id da extracção. */
export const useExtractDocument = () =>
  useApiMutation<
    DocumentDetail,
    { fileName: string; dataUrl: string; subjectUserId?: number }
  >(
    async ({ fileName, dataUrl, subjectUserId }) => {
      const up = await apiClient.post<{ id: string }>('/uploads', {
        fileName,
        dataUrl,
        policy: 'DOCUMENT',
        purpose: 'AI_DOCUMENT_EXTRACTION',
      });
      return apiClient.post<DocumentDetail>(`${DOCS}/extractions`, {
        fileId: up.id,
        subjectUserId,
      });
    },
    { invalidateKeys: DOC_KEYS },
  );

/** Lote (RH): carrega todos os ficheiros e processa-os num só pedido. */
export const useExtractDocumentBatch = () =>
  useApiMutation<
    DocumentBatchResult,
    {
      files: { fileName: string; dataUrl: string }[];
      subjectUserId?: number;
    }
  >(
    async ({ files, subjectUserId }) => {
      const ids: string[] = [];
      const failed: DocumentBatchResult['items'] = [];
      for (const f of files) {
        try {
          const up = await apiClient.post<{ id: string }>('/uploads', {
            ...f,
            policy: 'DOCUMENT',
            purpose: 'AI_DOCUMENT_EXTRACTION',
          });
          ids.push(up.id);
        } catch (e) {
          failed.push({
            fileId: f.fileName,
            ok: false,
            error: e instanceof Error ? e.message : 'Falha ao carregar.',
          });
        }
      }
      const r = ids.length
        ? await apiClient.post<DocumentBatchResult>(`${DOCS}/batch`, {
            fileIds: ids,
            subjectUserId,
          })
        : { batchId: '', processed: 0, failed: 0, items: [] };
      return {
        ...r,
        failed: r.failed + failed.length,
        items: [...failed, ...r.items],
      };
    },
    { invalidateKeys: DOC_KEYS },
  );

export const useConfirmDocument = () =>
  useApiMutation<DocumentDetail, DocumentConfirmBody>(
    ({ id, ...body }) =>
      apiClient.post<DocumentDetail>(`${DOCS}/extractions/${id}/confirm`, body),
    { invalidateKeys: DOC_KEYS },
  );

export const useRejectDocument = () =>
  useApiMutation<DocumentDetail, { id: string; reason?: string }>(
    ({ id, reason }) =>
      apiClient.post<DocumentDetail>(`${DOCS}/extractions/${id}/reject`, {
        reason,
      }),
    { invalidateKeys: DOC_KEYS },
  );

export const useRevealDocumentField = () =>
  useApiMutation<{ id: string; value: string | null }, string>((fieldId) =>
    apiClient.post(`${DOCS}/fields/${fieldId}/reveal`, {}),
  );

// ─── 16.2 AI Recruitment ────────────────────────────────────────────────

const REC = `${BASE}/recruitment`;
const REC_KEYS = [
  queryKeys.aiHr.area('recruitment-overview'),
  queryKeys.aiHr.area('recruitment-bias'),
];

export const useRecruitmentOverview = () =>
  useApiQuery<RecruitmentOverview>(
    queryKeys.aiHr.area('recruitment-overview'),
    `${REC}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useSetRecruitmentEnabled = () =>
  useApiMutation<unknown, boolean>(
    (enabled) => apiClient.patch(`${BASE}/features/RECRUITMENT`, { enabled }),
    { invalidateKeys: INVALIDATE },
  );

export const useGenerateBiasReport = () =>
  useApiMutation<BiasReportView, void>(
    () => apiClient.post<BiasReportView>(`${REC}/bias`, {}),
    { invalidateKeys: REC_KEYS },
  );

export const useRecruitmentGenerate = () =>
  useApiMutation<
    RecruitmentGenerateResult,
    { kind: RecruitmentGenerateKind; vacancyId: string }
  >((body) =>
    apiClient.post<RecruitmentGenerateResult>(`${REC}/generate`, body),
  );

export const useRecruitmentMessageDraft = () =>
  useApiMutation<
    RecruitmentGenerateResult,
    { applicationId: string; purpose: RecruitmentMessagePurpose }
  >((body) =>
    apiClient.post<RecruitmentGenerateResult>(`${REC}/message-draft`, body),
  );

export const useRecruitmentInterviewSummary = () =>
  useApiMutation<RecruitmentGenerateResult, { interviewId: string }>((body) =>
    apiClient.post<RecruitmentGenerateResult>(`${REC}/interview-summary`, body),
  );

export const useRecruitmentOrganization = (vacancyId: string | null) =>
  useApiQuery<RecruitmentOrganization>(
    queryKeys.aiHr.area('recruitment-organization', vacancyId),
    `${REC}/vacancies/${vacancyId}/organization`,
    { enabled: vacancyId !== null, staleTime: STALE_TIME.DYNAMIC },
  );

export const useRecruitmentDuplicates = (enabled: boolean) =>
  useApiQuery<{ items: DuplicatePair[]; note: string }>(
    queryKeys.aiHr.area('recruitment-duplicates'),
    `${REC}/duplicates`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

// ─── 16.5 AI Skills Intelligence ────────────────────────────────────────

const SKILLS = `${BASE}/skills`;
const SKILLS_KEYS = [
  queryKeys.aiHr.area('skills-overview'),
  queryKeys.aiHr.area('skills-latest'),
  queryKeys.aiHr.area('skills-team'),
  queryKeys.aiHr.area('skills-map'),
];

export const useSkillsOverview = () =>
  useApiQuery<SkillsOverview>(
    queryKeys.aiHr.area('skills-overview'),
    `${SKILLS}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useSkillsLatest = (enabled: boolean) =>
  useApiQuery<SkillsLatest>(
    queryKeys.aiHr.area('skills-latest'),
    `${SKILLS}/inferences/latest`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useSkillsExtract = () =>
  useApiMutation<SkillsExtractResult, SkillsExtractBody>(
    (body) => apiClient.post<SkillsExtractResult>(`${SKILLS}/extract`, body),
    { invalidateKeys: SKILLS_KEYS },
  );

export const useSkillsDecision = () =>
  useApiMutation<
    { item: SkillInferenceItem; pending: number },
    SkillsDecisionBody
  >(
    ({ id, skillId, employeeId, ...body }) =>
      apiClient.post<{ item: SkillInferenceItem; pending: number }>(
        employeeId === undefined
          ? `${SKILLS}/inferences/${id}/items/${skillId}/decision`
          : `${SKILLS}/team/${employeeId}/inferences/${id}/items/${skillId}/decision`,
        body,
      ),
    {
      invalidateKeys: [...SKILLS_KEYS, queryKeys.aiHr.area('skills-supported')],
    },
  );

export const useSkillsFeedback = () =>
  useApiMutation<unknown, { id: string; helpful: boolean }>(({ id, helpful }) =>
    apiClient.post(`${SKILLS}/inferences/${id}/feedback`, { helpful }),
  );

export const useSkillsTeam = (enabled: boolean) =>
  useApiQuery<{ items: SkillsTeamMember[] }>(
    queryKeys.aiHr.area('skills-team'),
    `${SKILLS}/team`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useSkillsSupported = (employeeId: number | null) =>
  useApiQuery<SkillsSupported>(
    queryKeys.aiHr.area('skills-supported', employeeId),
    `${SKILLS}/team/${employeeId}`,
    { enabled: employeeId !== null, staleTime: STALE_TIME.REALTIME },
  );

export const useSkillsMap = (enabled: boolean) =>
  useApiQuery<SkillsMap>(queryKeys.aiHr.area('skills-map'), `${SKILLS}/map`, {
    enabled,
    staleTime: STALE_TIME.DYNAMIC,
  });

export const useSkillsSearch = (
  skill: string,
  minLevel: number | null,
  enabled: boolean,
) => {
  const qs = new URLSearchParams({ skill });
  if (minLevel !== null) qs.set('minLevel', String(minLevel));
  return useApiQuery<SkillsPeopleSearch>(
    queryKeys.aiHr.area('skills-search', `${skill}|${minLevel}`),
    `${SKILLS}/search?${qs.toString()}`,
    { enabled, staleTime: STALE_TIME.REALTIME },
  );
};

export const useSkillsCatalogLatest = (enabled: boolean) =>
  useApiQuery<SkillsCatalogLatest>(
    queryKeys.aiHr.area('skills-catalog'),
    `${SKILLS}/catalog-suggestions/latest`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useSkillsCatalogGenerate = () =>
  useApiMutation<SkillsCatalogGenerateResult, { refresh?: boolean }>(
    (body) =>
      apiClient.post<SkillsCatalogGenerateResult>(
        `${SKILLS}/catalog-suggestions`,
        body,
      ),
    { invalidateKeys: [queryKeys.aiHr.area('skills-catalog')] },
  );

export const useSkillsCatalogDecision = () =>
  useApiMutation<unknown, SkillsCatalogDecisionBody>(
    ({ id, key, ...body }) =>
      apiClient.post(
        `${SKILLS}/catalog-suggestions/${id}/items/${encodeURIComponent(key)}/decision`,
        body,
      ),
    {
      invalidateKeys: [
        queryKeys.aiHr.area('skills-catalog'),
        queryKeys.aiHr.area('skills-map'),
      ],
    },
  );

// ─── 16.8 AI Sentiment Analysis ─────────────────────────────────────────

const SENTIMENT = `${BASE}/sentiment`;
const SENTIMENT_KEYS = [
  queryKeys.aiHr.area('sentiment-overview'),
  queryKeys.aiHr.area('sentiment-latest'),
  queryKeys.aiHr.area('sentiment-history'),
];

export const useSentimentOverview = () =>
  useApiQuery<SentimentOverview>(
    queryKeys.aiHr.area('sentiment-overview'),
    `${SENTIMENT}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useSentimentLatest = (enabled: boolean) =>
  useApiQuery<SentimentLatest>(
    queryKeys.aiHr.area('sentiment-latest'),
    `${SENTIMENT}/latest`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useSentimentSurveys = (enabled: boolean) =>
  useApiQuery<{ items: SentimentSurveyOption[] }>(
    queryKeys.aiHr.area('sentiment-surveys'),
    `${SENTIMENT}/surveys`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useSentimentHistory = (day: string, enabled: boolean) =>
  useApiQuery<{ items: SentimentHistoryItem[] }>(
    queryKeys.aiHr.area('sentiment-history', day),
    day ? `${SENTIMENT}/history?day=${day}` : `${SENTIMENT}/history`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useSentimentAnalyze = () =>
  useApiMutation<SentimentAnalyzeResult, SentimentAnalyzeBody>(
    (body) =>
      apiClient.post<SentimentAnalyzeResult>(`${SENTIMENT}/analyze`, body),
    { invalidateKeys: SENTIMENT_KEYS },
  );

export const useSentimentFeedback = () =>
  useApiMutation<unknown, { id: string; helpful: boolean }>(({ id, helpful }) =>
    apiClient.post(`${SENTIMENT}/analyses/${id}/feedback`, { helpful }),
  );

// ─── 16.4 AI Performance Insights ───────────────────────────────────────

const PERFORMANCE = `${BASE}/performance-insights`;
const PERFORMANCE_KEYS = [
  queryKeys.aiHr.area('performance-overview'),
  queryKeys.aiHr.area('performance-latest'),
  queryKeys.aiHr.area('performance-history'),
];

export const usePerformanceOverview = () =>
  useApiQuery<PerformanceOverview>(
    queryKeys.aiHr.area('performance-overview'),
    `${PERFORMANCE}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const usePerformanceLatest = (enabled: boolean) =>
  useApiQuery<PerformanceLatest>(
    queryKeys.aiHr.area('performance-latest'),
    `${PERFORMANCE}/latest`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const usePerformanceHistory = (enabled: boolean) =>
  useApiQuery<{ items: PerformanceHistoryItem[] }>(
    queryKeys.aiHr.area('performance-history'),
    `${PERFORMANCE}/history`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const usePerformanceCycles = (enabled: boolean) =>
  useApiQuery<{ items: PerformanceCycleOption[] }>(
    queryKeys.aiHr.area('performance-cycles'),
    `${PERFORMANCE}/cycles`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const usePerformancePeople = (q: string, enabled: boolean) =>
  useApiQuery<{ items: PerformancePerson[] }>(
    queryKeys.aiHr.area('performance-people', q),
    `${PERFORMANCE}/people?q=${encodeURIComponent(q)}`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const usePerformanceBiasReports = (enabled: boolean) =>
  useApiQuery<{ items: PerformanceBiasReport[] }>(
    queryKeys.aiHr.area('performance-bias-reports'),
    `${PERFORMANCE}/bias-reports`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const usePerformanceAnalyze = () =>
  useApiMutation<PerformanceAnalyzeResult, PerformanceAnalyzeBody>(
    (body) =>
      apiClient.post<PerformanceAnalyzeResult>(`${PERFORMANCE}/analyze`, body),
    { invalidateKeys: PERFORMANCE_KEYS },
  );

interface PerformancePersonBody {
  userId: number;
  cycleId?: number;
}

export const usePerformanceFeedbackSummary = () =>
  useApiMutation<
    PerformanceDraftResult<PerformanceSummaryPayload>,
    PerformancePersonBody
  >((body) =>
    apiClient.post<PerformanceDraftResult<PerformanceSummaryPayload>>(
      `${PERFORMANCE}/feedback-summary`,
      body,
    ),
  );

export const usePerformanceConversationGuide = () =>
  useApiMutation<
    PerformanceDraftResult<PerformanceGuidePayload>,
    PerformancePersonBody
  >((body) =>
    apiClient.post<PerformanceDraftResult<PerformanceGuidePayload>>(
      `${PERFORMANCE}/conversation-guide`,
      body,
    ),
  );

export const usePerformanceFeedback = () =>
  useApiMutation<unknown, { id: string; helpful: boolean }>(({ id, helpful }) =>
    apiClient.post(`${PERFORMANCE}/suggestions/${id}/feedback`, { helpful }),
  );

// ─── 16.7 AI Workforce Analytics ────────────────────────────────────────

const WORKFORCE = `${BASE}/workforce-analytics`;
const WORKFORCE_KEYS = [
  queryKeys.aiHr.area('workforce-overview'),
  queryKeys.aiHr.area('workforce-latest'),
  queryKeys.aiHr.area('workforce-history'),
];

export const useWorkforceOverview = () =>
  useApiQuery<WorkforceOverview>(
    queryKeys.aiHr.area('workforce-overview'),
    `${WORKFORCE}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useWorkforceLatest = (enabled: boolean) =>
  useApiQuery<WorkforceLatest>(
    queryKeys.aiHr.area('workforce-latest'),
    `${WORKFORCE}/latest`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useWorkforceHistory = (enabled: boolean) =>
  useApiQuery<{ items: WorkforceHistoryItem[] }>(
    queryKeys.aiHr.area('workforce-history'),
    `${WORKFORCE}/history`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useWorkforceDepartments = (enabled: boolean) =>
  useApiQuery<{ items: { id: number; name: string }[]; minGroupSize: number }>(
    queryKeys.aiHr.area('workforce-departments'),
    `${WORKFORCE}/departments`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useWorkforceAnalyze = () =>
  useApiMutation<WorkforceAnalyzeResult, WorkforceAnalyzeBody>(
    (body) =>
      apiClient.post<WorkforceAnalyzeResult>(`${WORKFORCE}/analyze`, body),
    { invalidateKeys: WORKFORCE_KEYS },
  );

// ─── 16.12 AI Risk Detection ────────────────────────────────────────────

const RISK = `${BASE}/risk-detection`;
const RISK_KEYS = [
  queryKeys.aiHr.area('risk-overview'),
  queryKeys.aiHr.area('risk-signals'),
  queryKeys.aiHr.area('risk-precision'),
];

export const useRiskOverview = () =>
  useApiQuery<RiskOverview>(
    queryKeys.aiHr.area('risk-overview'),
    `${RISK}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useRiskSignals = (f: RiskSignalsFilters, enabled: boolean) => {
  const qs = new URLSearchParams();
  if (f.status) qs.set('status', f.status);
  if (f.category) qs.set('category', f.category);
  if (f.severity) qs.set('severity', f.severity);
  qs.set('page', String(f.page ?? 1));
  return useApiQuery<RiskSignalsPage>(
    queryKeys.aiHr.area('risk-signals', f),
    `${RISK}/signals?${qs.toString()}`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );
};

export const useRiskSignal = (id: string | null) =>
  useApiQuery<{ signal: RiskSignal }>(
    queryKeys.aiHr.area('risk-signal', id),
    `${RISK}/signals/${id ?? ''}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.DYNAMIC },
  );

export const useRiskPrecision = (enabled: boolean) =>
  useApiQuery<{ items: RiskPrecisionRow[] }>(
    queryKeys.aiHr.area('risk-precision'),
    `${RISK}/precision`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useRiskConfig = (enabled: boolean) =>
  useApiQuery<RiskConfig>(
    queryKeys.aiHr.area('risk-config'),
    `${RISK}/config`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useRiskScan = () =>
  useApiMutation<RiskScanResult, void>(
    () => apiClient.post<RiskScanResult>(`${RISK}/scan`, {}),
    { invalidateKeys: [...RISK_KEYS, queryKeys.aiHr.area('risk-signal')] },
  );

interface RiskReviewBody {
  id: string;
  toStatus: RiskStatus;
  comment?: string;
  evidence?: string;
}

export const useRiskReview = () =>
  useApiMutation<unknown, RiskReviewBody>(
    ({ id, ...body }) => apiClient.post(`${RISK}/signals/${id}/review`, body),
    { invalidateKeys: [...RISK_KEYS, queryKeys.aiHr.area('risk-signal')] },
  );

export const useRiskAssign = () =>
  useApiMutation<unknown, { id: string; assigneeId: number }>(
    ({ id, assigneeId }) =>
      apiClient.patch(`${RISK}/signals/${id}/assign`, { assigneeId }),
    { invalidateKeys: [...RISK_KEYS, queryKeys.aiHr.area('risk-signal')] },
  );

export const useRiskConfigUpdate = () =>
  useApiMutation<
    unknown,
    { sensitivity?: Record<string, string>; disabled?: string[] }
  >((body) => apiClient.patch(`${RISK}/config`, body), {
    invalidateKeys: [queryKeys.aiHr.area('risk-config')],
  });

// ─── 16.6 AI Talent Intelligence ─────────────────────────────────────────
const TALENT = `${BASE}/talent`;
const TALENT_KEYS = [
  queryKeys.aiHr.area('talent-overview'),
  queryKeys.aiHr.area('talent-recent'),
  queryKeys.aiHr.area('talent-suggestion'),
];

export const useTalentOverview = () =>
  useApiQuery<TalentOverview>(
    queryKeys.aiHr.area('talent-overview'),
    `${TALENT}/overview`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

export const useTalentTargets = (enabled: boolean) =>
  useApiQuery<TalentTargets>(
    queryKeys.aiHr.area('talent-targets'),
    `${TALENT}/targets`,
    { enabled, staleTime: STALE_TIME.STATIC },
  );

export const useTalentRecent = (enabled: boolean) =>
  useApiQuery<{ items: TalentRecentItem[] }>(
    queryKeys.aiHr.area('talent-recent'),
    `${TALENT}/suggestions/recent`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useTalentSuggestion = (id: string | null) =>
  useApiQuery<TalentSuggestionDetail>(
    queryKeys.aiHr.area('talent-suggestion', id),
    `${TALENT}/suggestions/${id ?? ''}`,
    { enabled: Boolean(id), staleTime: STALE_TIME.REALTIME },
  );

export const useTalentCandidates = () =>
  useApiMutation<
    TalentCandidatesResult,
    { target: TalentTargetBody; departmentId?: number; refresh?: boolean }
  >(
    (body) =>
      apiClient.post<TalentCandidatesResult>(`${TALENT}/candidates`, body),
    {
      invalidateKeys: TALENT_KEYS,
    },
  );

export const useTalentCompare = () =>
  useApiMutation<
    TalentCompareResult | { ok: false; status: string; message: string },
    { target: TalentTargetBody; userIds: number[] }
  >((body) => apiClient.post(`${TALENT}/compare`, body));

export const useTalentHidden = (
  departmentId: number | null,
  enabled: boolean,
) =>
  useApiQuery<TalentHiddenResult>(
    queryKeys.aiHr.area('talent-hidden', departmentId),
    `${TALENT}/hidden${departmentId ? `?departmentId=${departmentId}` : ''}`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useTalentPool = () =>
  useApiMutation<
    TalentPoolResult,
    {
      purpose: TalentPoolPurpose;
      skillIds: number[];
      minLevel?: number;
      departmentId?: number;
    }
  >((body) => apiClient.post<TalentPoolResult>(`${TALENT}/pools`, body), {
    invalidateKeys: TALENT_KEYS,
  });

export const useTalentSearch = (
  skill: string,
  minLevel: number | null,
  availableOnly: boolean,
  enabled: boolean,
) => {
  const qs = new URLSearchParams({ skill });
  if (minLevel !== null) qs.set('minLevel', String(minLevel));
  if (availableOnly) qs.set('availableOnly', 'true');
  return useApiQuery<TalentSearchResult>(
    queryKeys.aiHr.area(
      'talent-search',
      `${skill}|${minLevel}|${availableOnly}`,
    ),
    `${TALENT}/search?${qs.toString()}`,
    { enabled, staleTime: STALE_TIME.REALTIME },
  );
};

export const useTalentDecision = () =>
  useApiMutation<
    unknown,
    {
      id: string;
      userId: number;
      action: 'SHORTLIST' | 'DISMISS';
      reason?: string;
    }
  >(
    ({ id, userId, ...body }) =>
      apiClient.post(
        `${TALENT}/suggestions/${id}/items/${userId}/decision`,
        body,
      ),
    { invalidateKeys: TALENT_KEYS },
  );

export const useTalentBiasReports = (enabled: boolean) =>
  useApiQuery<{ items: TalentBiasReport[] }>(
    queryKeys.aiHr.area('talent-bias'),
    `${TALENT}/bias-reports`,
    { enabled, staleTime: STALE_TIME.DYNAMIC },
  );

export const useTalentBiasGenerate = () =>
  useApiMutation<TalentBiasReport, void>(
    () => apiClient.post<TalentBiasReport>(`${TALENT}/bias-reports`, {}),
    { invalidateKeys: [queryKeys.aiHr.area('talent-bias'), ...TALENT_KEYS] },
  );
