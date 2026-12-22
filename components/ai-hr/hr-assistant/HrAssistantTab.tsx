// components/ai-hr/hr-assistant/HrAssistantTab.tsx
// 16.1 AI HR Assistant: KPIs, histórico privado de conversas e painel de chat com quatro modos
// (consultar, redigir, resumir, próximos passos). A IA sugere, o humano decide: as acções que o
// assistente propõe aparecem como AiSuggestionCard e nunca são executadas por ele.

'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  MessageSquare,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import {
  useAssistantChat,
  useAssistantConversation,
  useAssistantConversations,
  useAssistantOverview,
  useDecideSuggestion,
  useDeleteAllConversations,
  useDeleteConversation,
  useMessageFeedback,
  useSetAssistantEnabled,
} from '@/hooks/useAiHr';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button, IconButton } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { KpiCard } from '@/components/ui/KpiCard';
import { HoursStat } from '@/components/ui/HoursStat';
import { PeriodPills } from '@/components/ui/Pills';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';
import { AiBadge } from '../core/AiBadge';
import { AiSuggestionCard } from '../core/AiSuggestionCard';
import {
  ACTION_LABELS,
  BLOCK_LABELS,
  EXAMPLE_QUESTIONS,
  MODE_OPTIONS,
} from '../constants';
import type {
  AiSuggestion,
  AssistantKpis,
  AssistantMode,
  ConversationMessage,
} from '../types';

function formatMinutes(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
}

function Kpis({ k }: { k: AssistantKpis }) {
  const scope = k.scope === 'organization' ? 'toda a organização' : 'as suas';
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
      <KpiCard
        icon={MessageSquare}
        label="Conversas"
        value={k.conversations}
        sub={`Últimos ${k.windowDays} dias · ${scope}`}
      />
      <KpiCard
        icon={Bot}
        label="Tarefas assistidas"
        value={k.assistedTasks}
        sub="Respostas dadas"
      />
      <KpiCard
        icon={Sparkles}
        label="Sugestões aceites"
        value={`${k.suggestionsAccepted}/${k.suggestionsDecided}`}
        sub="Aceites / decididas"
      />
      <HoursStat
        label="Tempo poupado"
        value={formatMinutes(k.estimatedMinutesSaved)}
        sub="Estimativa"
      />
      <KpiCard
        icon={ThumbsUp}
        label="Satisfação"
        value={k.satisfactionPct === null ? '—' : `${k.satisfactionPct}%`}
        sub={
          k.ratedAnswers
            ? `${k.ratedAnswers} respostas avaliadas`
            : 'Sem avaliações'
        }
      />
    </div>
  );
}

interface ShownMessage extends ConversationMessage {
  action?: AiSuggestion | null;
}

export function HrAssistantTab() {
  const overview = useAssistantOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar o assistente de RH"
    >
      {(o) => (
        <div className="space-y-5">
          <Kpis k={o.kpis} />
          {!o.enabled ? (
            <Disabled killSwitch={o.killSwitch} canGovern={o.canGovern} />
          ) : (
            <Workspace
              retentionDays={o.conversationRetentionDays}
              tools={o.tools.length}
            />
          )}
        </div>
      )}
    </QueryBoundary>
  );
}

function Disabled({
  killSwitch,
  canGovern,
}: {
  killSwitch: boolean;
  canGovern: boolean;
}) {
  const toast = useToast();
  const enable = useSetAssistantEnabled();
  const [confirm, setConfirm] = useState(false);

  if (killSwitch) {
    return (
      <AlertCard
        variant="danger"
        title="IA desactivada pelo administrador"
        message="O interruptor de emergência está ligado. O assistente volta a funcionar quando o administrador o desligar."
      />
    );
  }
  return (
    <>
      <AlertCard
        variant="info"
        title="Assistente de RH ainda não activo"
        message={
          canGovern
            ? 'Todas as funcionalidades de IA começam desactivadas. Active-o quando tiver lido o aviso de impacto.'
            : 'Peça ao administrador ou ao RH para o activar.'
        }
        actionLabel={canGovern ? 'Activar assistente' : undefined}
        onAction={canGovern ? () => setConfirm(true) : undefined}
      />
      {confirm && (
        <ConfirmDialog
          title="Activar o assistente de RH?"
          message="O assistente envia as perguntas (com nomes e contactos substituídos por marcadores) e resultados agregados ao fornecedor de IA configurado. Nunca envia dados clínicos, denúncias, disciplinares, sindicais ou credenciais, e nunca decide sobre pessoas. Tudo fica registado em auditoria."
          confirmLabel="Activar"
          onCancel={() => setConfirm(false)}
          onConfirm={() =>
            enable.mutate(true, {
              onSuccess: () => {
                setConfirm(false);
                toast({ title: 'Assistente activado', intent: 'success' });
              },
            })
          }
        />
      )}
    </>
  );
}

function Workspace({
  retentionDays,
  tools,
}: {
  retentionDays: number;
  tools: number;
}) {
  const toast = useToast();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<AssistantMode>('ASK');
  const [text, setText] = useState('');
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [failure, setFailure] = useState<{
    title: string;
    message: string;
  } | null>(null);
  // Acções propostas nesta sessão, por id da resposta que as originou.
  const [actions, setActions] = useState<Record<string, AiSuggestion>>({});
  const [confirmDelete, setConfirmDelete] = useState<
    { kind: 'one'; id: string } | { kind: 'all' } | null
  >(null);
  const endRef = useRef<HTMLDivElement>(null);

  const list = useAssistantConversations();
  const detail = useAssistantConversation(activeId);
  const chat = useAssistantChat();
  const feedback = useMessageFeedback();
  const decide = useDecideSuggestion();
  const delOne = useDeleteConversation();
  const delAll = useDeleteAllConversations();

  const current = MODE_OPTIONS.find((m) => m.value === mode) ?? MODE_OPTIONS[0];
  const messages: ShownMessage[] = (detail.data?.messages ?? []).map((m) => ({
    ...m,
    action: actions[m.id] ?? null,
  }));

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length, pendingText]);

  const send = (override?: string) => {
    const message = (override ?? text).trim();
    if (message.length < 2 || chat.isPending) return;
    setFailure(null);
    setPendingText(message);
    chat.mutate(
      {
        conversationId: activeId ?? undefined,
        mode,
        message,
      },
      {
        onSuccess: (res) => {
          setPendingText(null);
          if (!res.ok) {
            setFailure({
              title: BLOCK_LABELS[res.status] ?? 'Não foi possível responder',
              message: res.message,
            });
            return;
          }
          setText('');
          setActiveId(res.conversationId);
          const proposed = res.action;
          if (proposed) {
            setActions((prev) => ({ ...prev, [res.message.id]: proposed }));
          }
        },
        onError: () => {
          setPendingText(null);
          setFailure({
            title: 'IA temporariamente indisponível',
            message:
              'Pode continuar a trabalhar sem ela. Tente de novo daqui a pouco.',
          });
        },
      },
    );
  };

  const rate = (id: string, helpful: boolean) =>
    feedback.mutate(
      { id, helpful },
      { onSuccess: () => void detail.refetch() },
    );

  const decideAction = (
    messageId: string,
    s: AiSuggestion,
    v:
      | { decision: 'accept' | 'reject'; reason?: string }
      | { decision: 'edit'; reason?: string; payload: Record<string, unknown> },
  ) =>
    decide.mutate(
      { id: s.id, ...v },
      {
        onSuccess: (updated) => {
          setActions((prev) => ({ ...prev, [messageId]: updated }));
          toast({
            title:
              v.decision === 'reject'
                ? 'Sugestão rejeitada'
                : 'Decisão registada',
            description:
              v.decision === 'reject'
                ? undefined
                : 'A sugestão ficou registada; nada foi aplicado automaticamente.',
            intent: 'success',
          });
        },
      },
    );

  const runDelete = () => {
    if (!confirmDelete) return;
    const done = () => {
      toast({ title: 'Conversa apagada', intent: 'success' });
      setConfirmDelete(null);
    };
    if (confirmDelete.kind === 'all') {
      delAll.mutate(undefined, {
        onSuccess: () => {
          setActiveId(null);
          done();
        },
      });
    } else {
      const { id } = confirmDelete;
      delOne.mutate(id, {
        onSuccess: () => {
          if (activeId === id) setActiveId(null);
          done();
        },
      });
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <aside className="space-y-3 lg:col-span-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">
            As minhas conversas
          </h3>
          <Button
            size="sm"
            intent="secondary"
            onClick={() => {
              setActiveId(null);
              setFailure(null);
            }}
          >
            Nova conversa
          </Button>
        </div>
        <QueryBoundary
          query={list}
          errorTitle="Não foi possível carregar as conversas"
        >
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                variant="inline"
                icon={MessageSquare}
                title="Ainda sem conversas"
                description="As suas conversas são privadas e só você as vê."
              />
            ) : (
              <ul className="space-y-1">
                {rows.map((c) => (
                  <li key={c.id} className="group flex items-center gap-1">
                    <Button
                      intent="ghost"
                      onClick={() => {
                        setActiveId(c.id);
                        setFailure(null);
                      }}
                      className={cn(
                        'h-auto min-w-0 flex-1 flex-col items-start justify-start border px-3 py-2 text-left text-sm font-normal',
                        c.id === activeId
                          ? 'border-brand bg-brand-soft text-brand'
                          : 'border-border bg-surface text-ink hover:bg-surface-sunken',
                      )}
                    >
                      <span className="block truncate font-medium">
                        {c.title ?? 'Conversa'}
                      </span>
                      <span className="text-xs text-ink-muted">
                        {c._count.messages} mensagens ·{' '}
                        {new Date(c.updatedAt).toLocaleDateString('pt-PT')}
                      </span>
                    </Button>
                    <IconButton
                      intent="ghostDanger"
                      size="compact"
                      icon={Trash2}
                      label={`Apagar conversa ${c.title ?? ''}`}
                      onClick={() =>
                        setConfirmDelete({ kind: 'one', id: c.id })
                      }
                    />
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
        {(list.data?.length ?? 0) > 0 && (
          <Button
            size="sm"
            intent="ghostDanger"
            onClick={() => setConfirmDelete({ kind: 'all' })}
          >
            Apagar todas as conversas
          </Button>
        )}
        <p className="text-xs text-ink-muted">
          As conversas são apagadas automaticamente ao fim de {retentionDays}{' '}
          dias.
        </p>
      </aside>

      <section className="space-y-3 lg:col-span-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PeriodPills
            label="Modo do assistente"
            options={MODE_OPTIONS.map((m) => ({
              value: m.value,
              label: m.label,
            }))}
            value={mode}
            onChange={setMode}
          />
          <AiBadge label="Respostas geradas por IA" />
        </div>

        <div
          className="min-h-[320px] space-y-4 rounded-card border border-border bg-surface p-4"
          aria-live="polite"
        >
          {messages.length === 0 && !pendingText ? (
            <div className="space-y-3">
              <EmptyState
                variant="inline"
                icon={Bot}
                title="Como posso ajudar?"
                description={
                  mode === 'ASK'
                    ? `Pergunte sobre dados e processos de RH que pode ver (${tools} ${tools === 1 ? 'consulta disponível' : 'consultas disponíveis'}).`
                    : 'Descreva o que precisa; o resultado é um rascunho para si editar.'
                }
              />
              {mode === 'ASK' && (
                <div className="flex flex-wrap justify-center gap-2">
                  {EXAMPLE_QUESTIONS.map((q) => (
                    <Button
                      key={q}
                      size="sm"
                      intent="secondary"
                      className="rounded-pill"
                      onClick={() => send(q)}
                    >
                      {q}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {messages.map((m) => (
                <Bubble
                  key={m.id}
                  m={m}
                  onRate={rate}
                  onDecide={(s, v) => decideAction(m.id, s, v)}
                  deciding={decide.isPending}
                />
              ))}
              {pendingText && (
                <>
                  <Bubble
                    m={{
                      id: 'pending-user',
                      role: 'user',
                      content: pendingText,
                      sources: null,
                      helpful: null,
                      createdAt: '',
                    }}
                  />
                  <p className="text-xs text-ink-muted">A pensar…</p>
                </>
              )}
            </>
          )}
          <div ref={endRef} />
        </div>

        {failure && (
          <AlertCard
            variant="warning"
            title={failure.title}
            message={failure.message}
            onDismiss={() => setFailure(null)}
          />
        )}

        <div className="space-y-2">
          <Textarea
            aria-label="Mensagem para o assistente"
            rows={mode === 'SUMMARIZE' ? 6 : 3}
            maxLength={8000}
            className="w-full"
            placeholder={current.placeholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) send();
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-ink-muted">
              Não escreva dados clínicos, denúncias, processos disciplinares ou
              credenciais. O assistente apoia, não decide sobre pessoas.
            </p>
            <Button
              loading={chat.isPending}
              disabled={text.trim().length < 2}
              onClick={() => send()}
            >
              Enviar
            </Button>
          </div>
        </div>
      </section>

      {confirmDelete && (
        <ConfirmDialog
          destructive
          title={
            confirmDelete.kind === 'all'
              ? 'Apagar todas as conversas?'
              : 'Apagar esta conversa?'
          }
          message="Esta acção não pode ser desfeita."
          confirmLabel="Apagar"
          onCancel={() => setConfirmDelete(null)}
          onConfirm={runDelete}
        />
      )}
    </div>
  );
}

function Bubble({
  m,
  onRate,
  onDecide,
  deciding = false,
}: {
  m: ShownMessage;
  onRate?: (id: string, helpful: boolean) => void;
  onDecide?: (
    s: AiSuggestion,
    v:
      | { decision: 'accept' | 'reject'; reason?: string }
      | { decision: 'edit'; reason?: string; payload: Record<string, unknown> },
  ) => void;
  deciding?: boolean;
}) {
  const mine = m.role === 'user';
  return (
    <div className={cn('flex gap-2', mine && 'flex-row-reverse')}>
      <span
        aria-hidden
        className={cn(
          'mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
          mine ? 'bg-surface-sunken text-ink-muted' : 'bg-brand text-white',
        )}
      >
        {mine ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </span>
      <div className={cn('max-w-[85%] space-y-2', mine && 'items-end')}>
        <div
          className={cn(
            'whitespace-pre-wrap rounded-panel px-4 py-2.5 text-sm',
            mine ? 'bg-brand text-white' : 'bg-surface-sunken text-ink',
          )}
        >
          {m.content}
        </div>
        {!mine && (
          <>
            {m.sources && m.sources.length > 0 && (
              <p className="text-xs text-ink-muted">
                <span className="font-semibold">Fontes: </span>
                {m.sources.join(' · ')}
              </p>
            )}
            {onRate && (
              <div className="flex items-center gap-1">
                <IconButton
                  intent="ghost"
                  size="xs"
                  icon={ThumbsUp}
                  label="Resposta útil"
                  aria-pressed={m.helpful === true}
                  onClick={() => onRate(m.id, true)}
                  className={cn(m.helpful === true && 'text-success-ink')}
                />
                <IconButton
                  intent="ghost"
                  size="xs"
                  icon={ThumbsDown}
                  label="Resposta pouco útil"
                  aria-pressed={m.helpful === false}
                  onClick={() => onRate(m.id, false)}
                  className={cn(m.helpful === false && 'text-danger-ink')}
                />
              </div>
            )}
            {m.action && onDecide && (
              <AiSuggestionCard
                suggestion={m.action}
                kindLabel={ACTION_LABELS[m.action.kind]}
                busy={deciding}
                onAccept={(reason) =>
                  onDecide(m.action as AiSuggestion, {
                    decision: 'accept',
                    reason,
                  })
                }
                onEdit={(payload, reason) =>
                  onDecide(m.action as AiSuggestion, {
                    decision: 'edit',
                    payload,
                    reason,
                  })
                }
                onReject={(reason) =>
                  onDecide(m.action as AiSuggestion, {
                    decision: 'reject',
                    reason,
                  })
                }
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
