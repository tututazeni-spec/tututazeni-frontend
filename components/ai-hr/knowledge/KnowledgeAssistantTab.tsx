// components/ai-hr/knowledge/KnowledgeAssistantTab.tsx
// 16.10 AI Knowledge Assistant: pesquisa em linguagem natural nos documentos internos que o
// utilizador pode ver. Cada resposta mostra as fontes (documento, secção, versão e ligação); sem
// base suficiente o assistente diz que não sabe e oferece preparar um pedido ao atendimento.
// Administração e RH escolhem as fontes indexadas e vêem as perguntas sem resposta.

'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Clock,
  HelpCircle,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
  User as UserIcon,
} from 'lucide-react';
import {
  useDecideSuggestion,
  useKnowledgeAsk,
  useKnowledgeFeedback,
  useKnowledgeGaps,
  useKnowledgeOverview,
  useKnowledgeProposeTicket,
  useKnowledgeReindex,
  useKnowledgeSources,
  useSetKnowledgeEnabled,
  useUpdateKnowledgeSources,
} from '@/hooks/useAiHr';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button, IconButton } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { KpiCard } from '@/components/ui/KpiCard';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { Textarea } from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';
import { AiBadge } from '../core/AiBadge';
import { AiSuggestionCard } from '../core/AiSuggestionCard';
import { ACTION_LABELS, BLOCK_LABELS } from '../constants';
import type {
  AiSuggestion,
  KnowledgeCitation,
  KnowledgeKpis,
  KnowledgeReply,
  KnowledgeSourceType,
} from '../types';

const EXAMPLES: readonly string[] = [
  'Quantos dias de férias tenho direito por ano?',
  'Como peço uma licença?',
  'Quais são as regras do teletrabalho?',
];

interface Turn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  reply?: KnowledgeReply;
  helpful?: boolean | null;
  ticket?: AiSuggestion | null;
}

function Kpis({ k }: { k: KnowledgeKpis }) {
  const scope = k.scope === 'organization' ? 'toda a organização' : 'as suas';
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <KpiCard
        icon={CheckCircle2}
        label="Perguntas respondidas"
        value={k.answered}
        sub={`Últimos ${k.windowDays} dias · ${scope}`}
      />
      <KpiCard
        icon={ThumbsUp}
        label="Respostas úteis"
        value={k.helpfulPct === null ? '—' : `${k.helpfulPct}%`}
        sub={
          k.ratedAnswers
            ? `${k.ratedAnswers} respostas avaliadas`
            : 'Sem avaliações'
        }
      />
      <KpiCard
        icon={HelpCircle}
        label="Sem resposta"
        value={k.unanswered}
        sub="Lacunas nos documentos"
      />
      <KpiCard
        icon={Clock}
        label="Pedidos evitados"
        value={k.ticketsAvoided}
        sub="Respostas marcadas úteis"
      />
    </div>
  );
}

export function KnowledgeAssistantTab() {
  const overview = useKnowledgeOverview();
  return (
    <QueryBoundary
      query={overview}
      errorTitle="Não foi possível carregar o assistente de conhecimento"
    >
      {(o) => (
        <div className="space-y-5">
          <Kpis k={o.kpis} />
          {!o.enabled ? (
            <Disabled killSwitch={o.killSwitch} canGovern={o.canGovern} />
          ) : (
            <Chat />
          )}
          {o.canGovern && <Governance />}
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
  const enable = useSetKnowledgeEnabled();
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
        title="Assistente de conhecimento ainda não activo"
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
          title="Activar o assistente de conhecimento?"
          message="O assistente envia a pergunta e excertos de documentos internos a que o utilizador já tem acesso ao fornecedor de IA configurado (nomes e contactos substituídos por marcadores). Nunca indexa conteúdo disciplinar, denúncias, dados clínicos ou pareceres privilegiados. Tudo fica registado em auditoria."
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

function Chat() {
  const toast = useToast();
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const [failure, setFailure] = useState<{
    title: string;
    message: string;
  } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const ask = useKnowledgeAsk();
  const feedback = useKnowledgeFeedback();
  const propose = useKnowledgeProposeTicket();
  const decide = useDecideSuggestion();

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [turns.length, ask.isPending]);

  const patchTurn = (id: string, patch: Partial<Turn>) =>
    setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const send = (override?: string) => {
    const question = (override ?? text).trim();
    if (question.length < 3 || ask.isPending) return;
    setFailure(null);
    setTurns((prev) => [
      ...prev,
      { id: `u-${prev.length}`, role: 'user', text: question },
    ]);
    setText('');
    ask.mutate(
      { conversationId: conversationId ?? undefined, question },
      {
        onSuccess: (res) => {
          if (!res.ok) {
            setFailure({
              title: BLOCK_LABELS[res.status] ?? 'Não foi possível responder',
              message: res.message,
            });
            return;
          }
          setConversationId(res.conversationId);
          setTurns((prev) => [
            ...prev,
            {
              id: res.message.id,
              role: 'assistant',
              text: res.message.content,
              reply: res.message,
              helpful: null,
              ticket: null,
            },
          ]);
        },
        onError: () =>
          setFailure({
            title: 'IA temporariamente indisponível',
            message:
              'Pode continuar a trabalhar sem ela. Tente de novo daqui a pouco.',
          }),
      },
    );
  };

  const rate = (id: string, helpful: boolean) =>
    feedback.mutate(
      { id, helpful },
      {
        onSuccess: () => {
          patchTurn(id, { helpful });
          toast({ title: 'Obrigado pela avaliação', intent: 'success' });
        },
      },
    );

  const openTicket = (id: string) =>
    propose.mutate(id, {
      onSuccess: (s) => patchTurn(id, { ticket: s }),
    });

  const decideTicket = (
    turnId: string,
    s: AiSuggestion,
    decision: 'accept' | 'reject',
    reason?: string,
  ) =>
    decide.mutate(
      { id: s.id, decision, reason },
      {
        onSuccess: (updated) => {
          patchTurn(turnId, { ticket: updated });
          toast({
            title:
              decision === 'accept' ? 'Pedido registado' : 'Pedido rejeitado',
            intent: 'success',
          });
        },
      },
    );

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-muted">
          Só pesquisa em documentos a que tem acesso. Cada resposta indica a
          fonte; se não houver base suficiente, o assistente di-lo.
        </p>
        <div className="flex items-center gap-2">
          <AiBadge label="Respostas geradas por IA" />
          {turns.length > 0 && (
            <Button
              size="sm"
              intent="secondary"
              onClick={() => {
                setTurns([]);
                setConversationId(null);
                setFailure(null);
              }}
            >
              Nova conversa
            </Button>
          )}
        </div>
      </div>

      <div
        className="min-h-[300px] space-y-4 rounded-card border border-border bg-surface p-4"
        aria-live="polite"
      >
        {turns.length === 0 ? (
          <div className="space-y-3">
            <EmptyState
              variant="inline"
              icon={BookOpen}
              title="O que quer saber?"
              description="Pergunte sobre políticas, manuais, procedimentos e regulamentos da empresa."
            />
            <div className="flex flex-wrap justify-center gap-2">
              {EXAMPLES.map((q) => (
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
          </div>
        ) : (
          turns.map((t) => (
            <Bubble
              key={t.id}
              turn={t}
              onRate={rate}
              onTicket={openTicket}
              ticketBusy={propose.isPending || decide.isPending}
              onDecide={decideTicket}
            />
          ))
        )}
        {ask.isPending && (
          <p className="text-sm text-ink-muted">A pesquisar nos documentos…</p>
        )}
        <div ref={endRef} />
      </div>

      {failure && (
        <AlertCard
          variant="warning"
          title={failure.title}
          message={failure.message}
        />
      )}

      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={2}
          maxLength={1000}
          aria-label="A sua pergunta"
          placeholder="Ex.: Quais são as regras para pedir férias?"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={text.trim().length < 3 || ask.isPending}
          >
            Perguntar
          </Button>
        </div>
      </form>
    </section>
  );
}

function Citation({ c }: { c: KnowledgeCitation }) {
  return (
    <li className="rounded-control border border-border bg-surface p-2 text-xs">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold text-ink">
          [{c.n}] {c.title}
        </span>
        <span className="text-ink-muted">
          {c.sourceLabel}
          {c.section ? ` · ${c.section}` : ''}
          {c.version ? ` · ${c.version}` : ''}
        </span>
        {c.outdated && (
          <span className="rounded-pill bg-warning-subtle px-2 py-0.5 font-semibold text-warning-ink">
            Revisão em atraso
          </span>
        )}
        <Link href={c.link} className="ml-auto text-primary hover:underline">
          Abrir fonte
        </Link>
      </div>
      <p className="mt-1 line-clamp-2 text-ink-muted">{c.excerpt}</p>
    </li>
  );
}

function Bubble({
  turn,
  onRate,
  onTicket,
  onDecide,
  ticketBusy,
}: {
  turn: Turn;
  onRate: (id: string, helpful: boolean) => void;
  onTicket: (id: string) => void;
  onDecide: (
    turnId: string,
    s: AiSuggestion,
    decision: 'accept' | 'reject',
    reason?: string,
  ) => void;
  ticketBusy: boolean;
}) {
  const mine = turn.role === 'user';
  const reply = turn.reply;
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
      <div className="max-w-[85%] space-y-2">
        <div
          className={cn(
            'whitespace-pre-wrap rounded-panel px-4 py-2.5 text-sm',
            mine ? 'bg-brand text-white' : 'bg-surface-sunken text-ink',
          )}
        >
          {turn.text}
        </div>
        {reply && reply.citations.length > 0 && (
          <ul className="space-y-1.5" aria-label="Fontes da resposta">
            {reply.citations.map((c) => (
              <Citation key={`${c.sourceType}-${c.sourceId}-${c.n}`} c={c} />
            ))}
          </ul>
        )}
        {reply && (
          <div className="flex flex-wrap items-center gap-1">
            {reply.answered && (
              <>
                <IconButton
                  intent="ghost"
                  size="xs"
                  icon={ThumbsUp}
                  label="Resposta útil"
                  aria-pressed={turn.helpful === true}
                  onClick={() => onRate(turn.id, true)}
                  className={cn(turn.helpful === true && 'text-success-ink')}
                />
                <IconButton
                  intent="ghost"
                  size="xs"
                  icon={ThumbsDown}
                  label="Resposta pouco útil"
                  aria-pressed={turn.helpful === false}
                  onClick={() => onRate(turn.id, false)}
                  className={cn(turn.helpful === false && 'text-danger-ink')}
                />
              </>
            )}
            {(!reply.answered || turn.helpful === false) && !turn.ticket && (
              <Button
                size="sm"
                intent="secondary"
                disabled={ticketBusy}
                onClick={() => onTicket(turn.id)}
              >
                Pedir ajuda ao atendimento de RH
              </Button>
            )}
          </div>
        )}
        {turn.ticket && (
          <AiSuggestionCard
            suggestion={turn.ticket}
            kindLabel={ACTION_LABELS[turn.ticket.kind]}
            busy={ticketBusy}
            onAccept={(reason) =>
              onDecide(turn.id, turn.ticket as AiSuggestion, 'accept', reason)
            }
            onEdit={(_payload, reason) =>
              onDecide(turn.id, turn.ticket as AiSuggestion, 'accept', reason)
            }
            onReject={(reason) =>
              onDecide(turn.id, turn.ticket as AiSuggestion, 'reject', reason)
            }
          />
        )}
      </div>
    </div>
  );
}

function Governance() {
  const toast = useToast();
  const sources = useKnowledgeSources(true);
  const gaps = useKnowledgeGaps(true);
  const update = useUpdateKnowledgeSources();
  const reindex = useKnowledgeReindex();
  const [keywords, setKeywords] = useState<string | null>(null);

  const toggle = (type: KnowledgeSourceType, enabled: boolean) =>
    update.mutate(
      { sources: { [type]: enabled } },
      {
        onSuccess: () =>
          toast({
            title: enabled ? 'Fonte activada' : 'Fonte desactivada',
            intent: 'success',
          }),
      },
    );

  return (
    <section className="space-y-4 rounded-card border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">
          Fontes indexadas e lacunas
        </h3>
        <Button
          size="sm"
          intent="secondary"
          disabled={reindex.isPending}
          onClick={() =>
            reindex.mutate(undefined, {
              onSuccess: () =>
                toast({ title: 'Índice actualizado', intent: 'success' }),
            })
          }
        >
          <RefreshCw className="mr-1 h-3.5 w-3.5" aria-hidden />
          Reindexar agora
        </Button>
      </div>

      <QueryBoundary
        query={sources}
        errorTitle="Não foi possível carregar as fontes"
      >
        {(info) => (
          <div className="space-y-3">
            <ul className="divide-y divide-border">
              {info.sources.map((s) => (
                <li
                  key={s.type}
                  className="flex flex-wrap items-center gap-3 py-2 text-sm"
                >
                  <label className="flex min-w-0 flex-1 items-center gap-2">
                    <Checkbox
                      checked={s.enabled}
                      disabled={update.isPending}
                      onChange={(e) => toggle(s.type, e.target.checked)}
                    />
                    <span className="font-medium text-ink">{s.label}</span>
                  </label>
                  <span className="text-xs text-ink-muted">
                    {s.documents} documentos · {s.chunks} excertos
                    {s.lastIndexedAt
                      ? ` · indexado em ${new Date(s.lastIndexedAt).toLocaleString('pt-PT')}`
                      : ''}
                  </span>
                </li>
              ))}
            </ul>
            <div className="space-y-1">
              <label
                htmlFor="kb-exclude"
                className="text-xs font-semibold text-ink"
              >
                Palavras que excluem um documento (separadas por vírgula)
              </label>
              <div className="flex gap-2">
                <Input
                  id="kb-exclude"
                  className="min-w-0 flex-1"
                  value={keywords ?? info.excludeKeywords.join(', ')}
                  onChange={(e) => setKeywords(e.target.value)}
                />
                <Button
                  size="sm"
                  disabled={keywords === null || update.isPending}
                  onClick={() =>
                    update.mutate(
                      {
                        excludeKeywords: (keywords ?? '')
                          .split(',')
                          .map((k) => k.trim())
                          .filter(Boolean),
                      },
                      {
                        onSuccess: () => {
                          setKeywords(null);
                          toast({
                            title: 'Exclusões guardadas',
                            intent: 'success',
                          });
                        },
                      },
                    )
                  }
                >
                  Guardar
                </Button>
              </div>
              <p className="text-xs text-ink-muted">
                Conteúdo disciplinar, denúncias, dados clínicos e pareceres
                privilegiados já ficam sempre de fora.
              </p>
            </div>
          </div>
        )}
      </QueryBoundary>

      <div className="space-y-2">
        <h4 className="text-sm font-semibold text-ink">
          Perguntas sem resposta (últimos 90 dias)
        </h4>
        <QueryBoundary
          query={gaps}
          errorTitle="Não foi possível carregar as lacunas"
        >
          {(rows) =>
            rows.length === 0 ? (
              <EmptyState
                variant="inline"
                icon={CheckCircle2}
                title="Sem lacunas"
                description="Todas as perguntas tiveram resposta nos documentos."
              />
            ) : (
              <ul className="divide-y divide-border text-sm">
                {rows.map((g) => (
                  <li
                    key={g.question}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="min-w-0 truncate text-ink">
                      {g.question}
                    </span>
                    <span className="shrink-0 text-xs text-ink-muted">
                      {g.times}×
                    </span>
                  </li>
                ))}
              </ul>
            )
          }
        </QueryBoundary>
      </div>
    </section>
  );
}
