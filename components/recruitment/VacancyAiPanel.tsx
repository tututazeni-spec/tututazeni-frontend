// components/recruitment/VacancyAiPanel.tsx
// Apoio de IA ao nível da vaga: analisar em lote, ranking por pontuação (a corrigida pelo
// recrutador prevalece) e sugestões do banco de talentos. Só ADMIN/RH.

'use client';

import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  useRanking,
  useScreeningAction,
  useSuggestions,
} from '@/hooks/useRecruitment';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';

export function VacancyAiPanel({ vacancyId }: { vacancyId: string }) {
  const notify = useToast();
  const [open, setOpen] = useState(false);
  const ranking = useRanking(vacancyId, open);
  const suggestions = useSuggestions(vacancyId, open);
  const act = useScreeningAction();

  return (
    <section
      className="rounded-card border border-border bg-surface p-3"
      aria-label="Apoio de IA à vaga"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 font-body text-sm font-semibold text-ink"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <Sparkles size={14} aria-hidden /> Triagem e sugestões (IA)
        </button>
        {open && (
          <Button
            size="xs"
            intent="secondary"
            type="button"
            disabled={act.isPending}
            onClick={() =>
              act.mutate(
                { kind: 'batch', vacancyId },
                {
                  onSuccess: (r) =>
                    notify({
                      title: `Análise iniciada para ${(r as { started: number }).started} candidatura(s)`,
                      intent: 'success',
                    }),
                  onError: (e) =>
                    notify({
                      title: e.message || 'Não foi possível iniciar a análise',
                      intent: 'danger',
                    }),
                },
              )
            }
          >
            Analisar candidaturas sem análise
          </Button>
        )}
      </div>

      {open && (
        <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div>
            <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Ranking por pontuação
            </h4>
            {(ranking.data?.length ?? 0) === 0 ? (
              <p className="mt-1 font-body text-sm text-ink-muted">
                Ainda sem análises concluídas.
              </p>
            ) : (
              <ol className="mt-2 space-y-1">
                {ranking.data?.map((r, i) => (
                  <li
                    key={r.screeningId}
                    className="flex items-center gap-2 font-body text-sm text-ink"
                  >
                    <span className="w-5 text-ink-muted">{i + 1}.</span>
                    <span className="min-w-0 flex-1 truncate">
                      {r.candidate.fullName}
                    </span>
                    <span className="rounded-pill bg-info-subtle px-2 py-0.5 text-xs font-semibold text-info-ink">
                      {r.effectiveScore}
                      {r.overriddenScore !== null ? ' (corrigida)' : ''}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <div>
            <h4 className="font-body text-xs font-semibold uppercase tracking-wide text-ink-muted">
              Sugestões do banco de talentos
            </h4>
            {(suggestions.data?.length ?? 0) === 0 ? (
              <p className="mt-1 font-body text-sm text-ink-muted">
                Sem candidatos compatíveis (defina competências na vaga).
              </p>
            ) : (
              <ul className="mt-2 space-y-1">
                {suggestions.data?.map((s) => (
                  <li key={s.id} className="font-body text-sm text-ink">
                    <strong>{s.fullName}</strong> · {s.match}% ·{' '}
                    <span className="text-ink-muted">
                      {s.matched.join(', ')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
