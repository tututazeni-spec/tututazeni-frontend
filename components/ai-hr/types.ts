// components/ai-hr/types.ts
// Tipos do módulo 16 — IA aplicada ao RH. Espelham as respostas de src/ai-hr/ no backend.

export type AiHrTabId = 'hr-assistant' | 'knowledge';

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

// ─── 16.10 AI Knowledge Assistant ───────────────────────────────────────

export type KnowledgeSourceType = 'KNOWLEDGE_ARTICLE' | 'LIBRARY' | 'DOCUMENT';

export interface KnowledgeKpis {
  windowDays: number;
  scope: 'organization' | 'self';
  answered: number;
  unanswered: number;
  helpfulPct: number | null;
  ratedAnswers: number;
  ticketsAvoided: number;
  estimatedMinutesSaved: number;
}

export interface KnowledgeSourceFlag {
  type: KnowledgeSourceType;
  label: string;
  enabled: boolean;
}

export interface KnowledgeOverview {
  enabled: boolean;
  killSwitch: boolean;
  canUse: boolean;
  canGovern: boolean;
  sources: KnowledgeSourceFlag[];
  kpis: KnowledgeKpis;
}

export interface KnowledgeCitation {
  n: number;
  sourceType: KnowledgeSourceType;
  sourceId: string;
  sourceLabel: string;
  title: string;
  section: string | null;
  version: string | null;
  link: string;
  excerpt: string;
  outdated: boolean;
}

export interface KnowledgeReply {
  id: string;
  role: 'assistant';
  content: string;
  answered: boolean;
  confidence: number;
  citations: KnowledgeCitation[];
  createdAt: string;
}

export type KnowledgeAskResult =
  | { ok: true; conversationId: string; message: KnowledgeReply }
  | { ok: false; status: string; message: string };

export interface KnowledgeAskBody {
  conversationId?: string;
  question: string;
}

export interface KnowledgeSourceStats {
  type: KnowledgeSourceType;
  label: string;
  enabled: boolean;
  documents: number;
  chunks: number;
  lastIndexedAt: string | null;
}

export interface KnowledgeSourcesInfo {
  excludeKeywords: string[];
  sources: KnowledgeSourceStats[];
}

export interface KnowledgeGap {
  question: string;
  times: number;
  lastAskedAt: string | null;
}

export interface KnowledgeSyncStats {
  type: KnowledgeSourceType;
  scanned: number;
  indexed: number;
  unchanged: number;
  skipped: number;
  removed: number;
}
