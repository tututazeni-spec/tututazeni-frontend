// components/ai-hr/types.ts
// Tipos do módulo 16 — IA aplicada ao RH. Espelham as respostas de src/ai-hr/ no backend.

export type AiHrTabId = 'hr-assistant';

export type AssistantMode = 'ASK' | 'DRAFT' | 'SUMMARIZE' | 'TASKS';

export type AiSuggestionStatus =
  'PROPOSED' | 'ACCEPTED' | 'EDITED' | 'REJECTED' | 'EXPIRED';

export interface AiSuggestion {
  id: string;
  feature: string;
  kind: string;
  title: string;
  payload: Record<string, unknown>;
  rationale: string;
  /** 0–1 */
  confidence: number;
  dataCategories: string[];
  limitations: string | null;
  status: AiSuggestionStatus;
  createdAt: string;
}

export interface AssistantTool {
  name: string;
  description: string;
}

export interface AssistantKpis {
  windowDays: number;
  scope: 'organization' | 'self';
  conversations: number;
  assistedTasks: number;
  suggestionsAccepted: number;
  suggestionsDecided: number;
  estimatedMinutesSaved: number;
  satisfactionPct: number | null;
  ratedAnswers: number;
}

export interface AssistantOverview {
  enabled: boolean;
  killSwitch: boolean;
  canChat: boolean;
  canGovern: boolean;
  conversationRetentionDays: number;
  modes: AssistantMode[];
  tools: AssistantTool[];
  kpis: AssistantKpis;
}

export interface ConversationSummary {
  id: string;
  title: string | null;
  updatedAt: string;
  _count: { messages: number };
}

export interface ConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources: string[] | null;
  helpful: boolean | null;
  createdAt: string;
}

export interface ConversationDetail {
  id: string;
  title: string | null;
  messages: ConversationMessage[];
}

export interface AssistantReply {
  id: string;
  role: 'assistant';
  content: string;
  sources: string[];
  confidence: number;
  createdAt: string;
}

export type AssistantChatResult =
  | {
      ok: true;
      conversationId: string;
      message: AssistantReply;
      action: AiSuggestion | null;
    }
  | { ok: false; status: string; message: string };

export interface AssistantChatBody {
  conversationId?: string;
  mode: AssistantMode;
  message: string;
}
