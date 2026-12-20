// components/ai-hr/core/AiSuggestionCard.tsx
// Componente comum a todas as abas de IA (módulo 16, 0.2.1): indica claramente «Sugestão de IA»,
// mostra justificação, grau de confiança e limitações, e dá as acções Aceitar · Editar · Rejeitar
// (motivo opcional). Sem lógica de negócio: quem o usa decide o que cada decisão faz.

'use client';

import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';
import { AiBadge } from './AiBadge';
import type { AiSuggestion, AiSuggestionStatus } from '../types';

const STATUS_LABEL: Record<AiSuggestionStatus, string> = {
  PROPOSED: 'Por decidir',
  ACCEPTED: 'Aceite',
  EDITED: 'Aceite com edição',
  REJECTED: 'Rejeitada',
  EXPIRED: 'Expirada',
};

export function confidenceLabel(c: number): string {
  if (c >= 0.75) return 'Confiança alta';
  if (c >= 0.5) return 'Confiança média';
  return 'Confiança baixa';
}

export interface AiSuggestionCardProps {
  suggestion: AiSuggestion;
  /** Rótulo curto do tipo de sugestão (ex.: «Criar tarefa»). */
  kindLabel?: string;
  busy?: boolean;
  onAccept: (reason?: string) => void;
  onEdit: (payload: Record<string, unknown>, reason?: string) => void;
  onReject: (reason?: string) => void;
}

export function AiSuggestionCard({
  suggestion,
  kindLabel,
  busy = false,
  onAccept,
  onEdit,
  onReject,
}: AiSuggestionCardProps) {
  const initialText =
    typeof suggestion.payload.description === 'string'
      ? suggestion.payload.description
      : '';
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(initialText);
  const [reason, setReason] = useState('');
  const decided = suggestion.status !== 'PROPOSED';
  const pct = Math.round(suggestion.confidence * 100);

  return (
    <div className="rounded-card border border-brand-line bg-surface p-4 shadow-resting">
      <div className="flex flex-wrap items-center gap-2">
        <AiBadge />
        {kindLabel && (
          <span className="text-xs font-semibold text-ink-muted">
            {kindLabel}
          </span>
        )}
        <span
          className="ml-auto text-xs text-ink-muted"
          title={`${pct}% de confiança estimada pelo modelo`}
        >
          {confidenceLabel(suggestion.confidence)}
        </span>
      </div>

      <h4 className="mt-2 text-sm font-semibold text-ink">
        {suggestion.title}
      </h4>

      {editing ? (
        <Textarea
          aria-label="Descrição da sugestão"
          className="mt-2 w-full"
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      ) : (
        initialText && (
          <p className="mt-1 whitespace-pre-wrap text-sm text-ink">
            {initialText}
          </p>
        )
      )}

      <p className="mt-2 text-xs text-ink-muted">
        <span className="font-semibold">Porquê: </span>
        {suggestion.rationale}
      </p>
      {suggestion.limitations && (
        <p className="mt-1 text-xs text-ink-muted">
          <span className="font-semibold">Limitações: </span>
          {suggestion.limitations}
        </p>
      )}

      {decided ? (
        <p
          className={cn(
            'mt-3 text-xs font-semibold',
            suggestion.status === 'REJECTED' || suggestion.status === 'EXPIRED'
              ? 'text-ink-muted'
              : 'text-success-ink',
          )}
        >
          {STATUS_LABEL[suggestion.status]}
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          <Input
            type="text"
            aria-label="Motivo (opcional)"
            placeholder="Motivo (opcional)"
            maxLength={1000}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                editing
                  ? onEdit(
                      { ...suggestion.payload, description: text },
                      reason || undefined,
                    )
                  : onAccept(reason || undefined)
              }
            >
              <Check className="h-4 w-4" aria-hidden />
              {editing ? 'Guardar e aceitar' : 'Aceitar'}
            </Button>
            {!editing && (
              <Button
                size="sm"
                intent="secondary"
                disabled={busy}
                onClick={() => setEditing(true)}
              >
                <Pencil className="h-4 w-4" aria-hidden />
                Editar
              </Button>
            )}
            <Button
              size="sm"
              intent="ghost"
              disabled={busy}
              onClick={() => onReject(reason || undefined)}
            >
              <X className="h-4 w-4" aria-hidden />
              Rejeitar
            </Button>
          </div>
          <p className="text-[11px] text-ink-muted">
            Aceitar regista a sua decisão; nada é aplicado automaticamente.
          </p>
        </div>
      )}
    </div>
  );
}
