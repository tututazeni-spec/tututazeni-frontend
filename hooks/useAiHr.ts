// hooks/useAiHr.ts
// Dados do módulo 16 — IA aplicada ao RH. Uma escrita refresca o módulo inteiro
// (queryKeys.aiHr.all): as abas partilham KPIs e sugestões.

import { useApiMutation, useApiQuery } from './useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import type {
  AiSuggestion,
  AssistantChatBody,
  AssistantChatResult,
  AssistantOverview,
  ConversationDetail,
  ConversationSummary,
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
