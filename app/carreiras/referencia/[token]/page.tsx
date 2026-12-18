'use client';

// Questionário de referência profissional (link único enviado ao referente). As respostas são
// confidenciais e usadas só no processo de recrutamento.

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { careersFetch } from '@/lib/careersApi';
import { PublicShell } from '@/components/recruitment/public/PublicShell';
import type { PublicReferenceForm } from '@/components/recruitment/types';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Skeleton } from '@/components/ui/Skeleton';
import { Textarea } from '@/components/ui/Textarea';

const CHOICE_LABEL: Record<string, string> = {
  YES: 'Sim',
  RESERVATIONS: 'Com reservas',
  NO: 'Não',
};

export default function ReferenceFormPage() {
  const { token } = useParams<{ token: string }>();
  const path = `/references/${encodeURIComponent(token)}`;
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const form = useQuery({
    queryKey: ['careers', 'reference', token],
    queryFn: () => careersFetch<PublicReferenceForm>(path),
    retry: false,
  });
  const submit = useMutation({
    mutationFn: () => {
      const rehire = answers.rehire as
        'YES' | 'RESERVATIONS' | 'NO' | undefined;
      return careersFetch(path, {
        method: 'POST',
        body: { answers, ...(rehire ? { rehire } : {}) },
      });
    },
    onSuccess: () => setDone(true),
    onError: (e: Error) => setError(e.message),
  });

  if (form.isError) {
    return (
      <PublicShell>
        <EmptyState
          icon={Lock}
          title="Pedido indisponível"
          description="Este link não é válido ou já expirou."
        />
      </PublicShell>
    );
  }
  if (done) {
    return (
      <PublicShell>
        <div
          role="status"
          className="rounded-card border border-border bg-surface p-6 text-center"
        >
          <CheckCircle2
            className="mx-auto text-success"
            size={36}
            aria-hidden
          />
          <h1 className="mt-3 font-display text-xl font-bold text-ink">
            Obrigado pela sua resposta
          </h1>
        </div>
      </PublicShell>
    );
  }

  const f = form.data;
  return (
    <PublicShell>
      {!f ? (
        <Skeleton
          rows={1}
          itemClassName="h-48 w-full rounded-card bg-surface-sunken"
        />
      ) : (
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError('');
            if (Object.values(answers).every((v) => !v.trim()))
              return setError('Responda a pelo menos uma pergunta.');
            submit.mutate();
          }}
        >
          <h1 className="font-display text-2xl font-bold text-ink">
            Referência profissional
          </h1>
          <p className="font-body text-sm text-ink-muted">
            {f.candidateFirstName} indicou-o/a como referência. As suas
            respostas são confidenciais.
          </p>
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink"
            >
              <AlertCircle size={16} strokeWidth={1.75} />
              {error}
            </div>
          )}
          {f.questions.map((q) => (
            <FormField key={q.id} label={q.text} htmlFor={`rf-${q.id}`}>
              {q.type === 'CHOICE' ? (
                <select
                  id={`rf-${q.id}`}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 font-body text-sm text-field-ink"
                  value={answers[q.id] ?? ''}
                  onChange={(e) =>
                    setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                  }
                >
                  <option value="">— Selecionar —</option>
                  {q.options?.map((o) => (
                    <option key={o} value={o}>
                      {CHOICE_LABEL[o] ?? o}
                    </option>
                  ))}
                </select>
              ) : (
                <Textarea
                  id={`rf-${q.id}`}
                  rows={3}
                  className="w-full"
                  maxLength={2000}
                  value={answers[q.id] ?? ''}
                  onChange={(e) =>
                    setAnswers((a) => ({ ...a, [q.id]: e.target.value }))
                  }
                />
              )}
            </FormField>
          ))}
          <Button type="submit" disabled={submit.isPending}>
            {submit.isPending ? 'A enviar…' : 'Enviar respostas'}
          </Button>
        </form>
      )}
    </PublicShell>
  );
}
