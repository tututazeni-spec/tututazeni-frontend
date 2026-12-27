// components/recruitment/AiExercisePanel.tsx
// «Gerar exercícios com IA» dentro do construtor de testes: o mesmo gerador da aba
// Exercícios do Tutor de IA (formato, tema e quantidade). Só entrega o conteúdo;
// quem usa decide onde o coloca. Nada é guardado sem o RH rever e gravar o teste.

'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  EXERCISE_COUNTS,
  EXERCISE_TYPES,
  type ExerciseType,
} from '@/components/ai-tutor/exerciseTypes';
import type { GeneratedContent } from '@/components/ai-tutor/types';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { PeriodPills } from '@/components/ui/Pills';
import { useApiMutation } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { useToast } from '@/providers/ToastProvider';

export interface AiExercisePanelProps {
  onGenerated: (type: ExerciseType, content: unknown) => void;
}

export function AiExercisePanel({ onGenerated }: AiExercisePanelProps) {
  const notify = useToast();
  const [type, setType] = useState<ExerciseType>('QUIZ');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState<number>(5);
  const active = EXERCISE_TYPES.find((t) => t.id === type)!;

  const generate = useApiMutation(
    (payload: { type: ExerciseType; topic: string; count: number }) =>
      apiClient.post<GeneratedContent>('/ai-tutor/generate', payload),
    { onError: (e) => notify({ title: e.message, intent: 'danger' }) },
  );

  return (
    <section
      aria-label="Gerar exercícios com IA"
      className="space-y-3 rounded-card border border-brand-line bg-surface p-4"
    >
      <h4 className="flex items-center gap-2 font-display text-base font-bold text-brand">
        <Sparkles size={16} aria-hidden /> Gerar exercícios com IA
      </h4>
      <PeriodPills
        label="Formato"
        options={EXERCISE_TYPES.map((t) => ({ value: t.id, label: t.label }))}
        value={type}
        onChange={setType}
      />
      <FormField label="Tema" htmlFor="ai-topic">
        <Input
          variant="underline"
          id="ai-topic"
          value={topic}
          maxLength={300}
          placeholder="Ex.: Gestão de riscos de crédito"
          onChange={(e) => setTopic(e.target.value)}
        />
      </FormField>
      {active.hasCount && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-body text-xs text-ink-muted">Quantidade:</span>
          <PeriodPills
            label="Quantidade"
            options={EXERCISE_COUNTS.map((n) => ({
              value: n as number,
              label: String(n),
            }))}
            value={count}
            onChange={setCount}
          />
        </div>
      )}
      <Button
        type="button"
        size="sm"
        disabled={!topic.trim()}
        loading={generate.isPending}
        onClick={() =>
          generate.mutate(
            { type, topic: topic.trim(), count },
            { onSuccess: (r) => onGenerated(type, r.content) },
          )
        }
      >
        {generate.isPending
          ? 'A gerar com IA…'
          : `Gerar ${active.label.toLowerCase()}`}
      </Button>
    </section>
  );
}
