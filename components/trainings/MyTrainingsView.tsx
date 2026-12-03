// components/trainings/MyTrainingsView.tsx
// Separador "As minhas formações" — inscrições filtráveis por
// estado. Dados próprios + apresentação. Extraído de
// app/(platform)/trainings/page.tsx.

'use client';

import { useState } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { EventBadge } from '@/components/events/EventBadges';
import { PARTICIPANT_CFG } from './constants';
import { SessionJoinButton } from './SessionJoinButton';
import { TrainingCard } from './TrainingCard';
import type { MyTrainingEntry, ParticipantStatus } from './types';

// Cor sólida de cada estado de inscrição (letra branca).
const PARTICIPANT_COLOR: Record<ParticipantStatus, string> = {
  WAITLIST: '#64748B',
  PENDING_APPROVAL: '#F28C28',
  REGISTERED: '#1267B8',
  ATTENDED: '#16A765',
  ABSENT: '#C23A52',
  CANCELLED: '#64748B',
  REJECTED: '#C23A52',
  COMPLETED: '#16A765',
};

interface MyTrainingsViewProps {
  onSelect: (id: number) => void;
}

export function MyTrainingsView({ onSelect }: MyTrainingsViewProps) {
  const [filter, setFilter] = useState<ParticipantStatus | ''>('');

  const { data = [], isLoading: loading } = useApiQuery<MyTrainingEntry[]>(
    queryKeys.trainings.my(),
    '/trainings/my',
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const filtered = filter ? data.filter((d) => d.status === filter) : data;

  if (loading)
    return (
      <Skeleton
        rows={4}
        wrapperClassName="space-y-3"
        itemClassName="skeleton-shimmer h-16 rounded-card"
      />
    );

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        {(['', 'REGISTERED', 'ATTENDED', 'COMPLETED', 'WAITLIST'] as const).map(
          (s) => (
            <Button
              key={s}
              size="sm"
              intent={filter === s ? 'primary' : 'secondary'}
              className="border-brand"
              onClick={() => setFilter(s)}
            >
              {s === '' ? 'Todos' : PARTICIPANT_CFG[s].label}
            </Button>
          ),
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((entry) => {
          const training = entry.session?.training;
          if (!training) return null;
          return (
            <TrainingCard
              key={entry.id}
              training={training}
              onClick={() => onSelect(training.id)}
              footer={
                entry.session && entry.joinOpensAt && entry.joinClosesAt ? (
                  <SessionJoinButton
                    trainingId={training.id}
                    sessionId={entry.session.id}
                    modality={entry.session.modality}
                    meetingUrl={entry.session.meetingUrl}
                    courseId={training.courseId ?? null}
                    status={entry.status}
                    joinedAt={entry.joinedAt}
                    opensAt={entry.joinOpensAt}
                    closesAt={entry.joinClosesAt}
                  />
                ) : undefined
              }
              mine={{
                badge: (
                  <EventBadge
                    color={PARTICIPANT_COLOR[entry.status] ?? '#64748B'}
                  >
                    {PARTICIPANT_CFG[entry.status]?.label ?? entry.status}
                  </EventBadge>
                ),
                sessionDate: entry.session?.sessionDate ?? null,
                finalScore: entry.finalScore,
              }}
            />
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full">
            <EmptyState
              title="Sem treinamentos neste estado"
              description="Não há inscrições que correspondam ao filtro seleccionado."
            />
          </div>
        )}
      </div>
    </div>
  );
}
