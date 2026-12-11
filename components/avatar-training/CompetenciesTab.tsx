// components/avatar-training/CompetenciesTab.tsx
// Competências (docs/Avatar_Training.md §9): competências demonstradas em
// sessões com avatar e formações recomendadas. O nível oficial vive no módulo
// Competências e só sobe um degrau por sessão aprovada — aqui fica a evidência.

'use client';

import { CalendarDays, Star, Target, TrendingUp } from 'lucide-react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDate } from '@/lib/format';
import { EmptyState } from '@/components/ui/EmptyState';
import { QueryError } from '@/components/ui/QueryError';
import { Skeleton } from '@/components/ui/Skeleton';
import { NavyCard } from '@/components/courses/NavyCard';
import { NAVY_ACCENT } from '@/components/courses/TurmasView';
import { EventBadge } from '@/components/events/EventBadges';
import { CardGrid, PROGRESS_PHOTO } from './cards';
import { DIFFICULTY_LABEL, LEVEL_FIT_LABEL } from './constants';
import type { CompetencyResult, Recommendation } from './types';

const REASON_LABEL: Record<string, string> = {
  COMPETENCY_GAP: 'Lacuna de competência',
  PDI_ACTION: 'Acção de PDI',
  ONBOARDING_TASK: 'Onboarding',
  PERFORMANCE_REVIEW: 'Avaliação de desempenho / 360',
  CAREER_GOAL: 'Plano de carreira',
  LEARNING_PATH: 'Percurso de aprendizagem',
  TRAINING: 'Plano de formação',
};

const MAX_REASONS = 3;

/** Motivos da recomendação: etiqueta curta em cima, explicação por baixo. */
function ReasonList({ reasons }: { reasons: Recommendation['reasons'] }) {
  const shown = reasons.slice(0, MAX_REASONS);
  const extra = reasons.length - shown.length;
  return (
    <div className="w-full rounded-card bg-white/10 px-3 py-2.5 backdrop-blur-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-white/70">
        Porque é recomendada
      </p>
      <ul className="mt-1.5 space-y-2">
        {shown.map((x, i) => (
          <li key={`${x.type}-${i}`} className="flex items-start gap-2.5">
            <Target
              size={14}
              strokeWidth={1.75}
              className="mt-0.5 shrink-0 text-white/80"
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold leading-tight text-white">
                {REASON_LABEL[x.type] ?? x.type}
              </div>
              <div className="text-xs leading-snug text-white/70">
                {x.detail}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {extra > 0 && (
        <p className="mt-2 text-xs text-white/70">
          + {extra} {extra === 1 ? 'outro motivo' : 'outros motivos'}
        </p>
      )}
    </div>
  );
}

export function CompetenciesTab() {
  const results = useApiQuery<{ data: CompetencyResult[]; note: string }>(
    queryKeys.avatarTraining.competencies(),
    '/avatar-training/competencies',
    { staleTime: STALE_TIME.DYNAMIC },
  );
  const recs = useApiQuery<{ data: Recommendation[]; note: string }>(
    queryKeys.avatarTraining.recommendations(),
    '/avatar-training/recommendations',
    { staleTime: STALE_TIME.SEMI_STATIC },
  );

  if (results.error)
    return (
      <QueryError error={results.error} onRetry={() => results.refetch()} />
    );
  if (results.isLoading || !results.data)
    return (
      <Skeleton rows={3} itemClassName="h-14 rounded-card bg-surface-sunken" />
    );

  return (
    <div className="space-y-6">
      <section className="space-y-2">
        <h2 className="font-display text-sm font-semibold text-ink">
          Competências demonstradas
        </h2>
        {results.data.data.length === 0 ? (
          <EmptyState
            title="Sem competências demonstradas"
            description="Aparecem aqui depois de concluir, com aprovação, sessões ligadas a competências."
          />
        ) : (
          <CardGrid>
            {results.data.data.map((r) => (
              <NavyCard
                key={r.id}
                variant="photo"
                image={PROGRESS_PHOTO}
                imagePosition="right center"
                accent={NAVY_ACCENT}
                seed={r.competencyId}
                kicker="Competência demonstrada"
                kickerIcon={Target}
                title={r.competencyName ?? `Competência ${r.competencyId}`}
                subtitle={r.evidence ?? undefined}
                badge={
                  <EventBadge color={r.applied ? '#16A765' : '#6B7280'}>
                    {r.applied ? 'Nível aplicado' : 'Não aplicado'}
                  </EventBadge>
                }
                infos={[
                  { icon: Star, value: String(r.score), label: 'Nota' },
                  {
                    icon: TrendingUp,
                    value:
                      r.levelBefore !== null && r.levelAfter !== null
                        ? `${r.levelBefore} → ${r.levelAfter}`
                        : '—',
                    label: 'Nível',
                  },
                  {
                    icon: CalendarDays,
                    value: formatDate(r.assessedAt),
                    label: 'Avaliada em',
                  },
                ]}
              />
            ))}
          </CardGrid>
        )}
        <p className="font-body text-xs text-ink-faint">{results.data.note}</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-display text-sm font-semibold text-ink">
          Formações recomendadas
        </h2>
        {recs.error ? (
          <QueryError error={recs.error} onRetry={() => recs.refetch()} />
        ) : !recs.data ? (
          <Skeleton
            rows={2}
            itemClassName="h-14 rounded-card bg-surface-sunken"
          />
        ) : recs.data.data.length === 0 ? (
          <EmptyState
            variant="inline"
            title="Sem recomendações neste momento"
          />
        ) : (
          <CardGrid>
            {recs.data.data.map((r) => (
              <NavyCard
                key={r.programId}
                variant="photo"
                image="/images/recomenda2.jpeg"
                imagePosition="right center"
                imageInset="1cm"
                accent={NAVY_ACCENT}
                seed={r.programId}
                title={r.title}
                badge={
                  <>
                    <EventBadge color="#7B5CD6">
                      {DIFFICULTY_LABEL[r.difficulty] ?? r.difficulty}
                    </EventBadge>
                    <EventBadge
                      color={r.levelFit === 'MATCH' ? '#16A765' : '#D97706'}
                    >
                      {LEVEL_FIT_LABEL[r.levelFit]}
                    </EventBadge>
                  </>
                }
                infos={[]}
                footer={<ReasonList reasons={r.reasons} />}
              />
            ))}
          </CardGrid>
        )}
        {recs.data && (
          <p className="font-body text-xs text-ink-faint">{recs.data.note}</p>
        )}
      </section>
    </div>
  );
}
