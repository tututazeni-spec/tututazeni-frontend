// components/trainings/MyTrainingsView.tsx
// Separador "As minhas formações" — inscrições filtráveis por
// estado. Dados próprios + apresentação. Extraído de
// app/(platform)/trainings/page.tsx.

'use client';

import { useState } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { PeriodPills } from '@/components/ui/Pills';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { EventBadge } from '@/components/events/EventBadges';
import { PARTICIPANT_CFG } from './constants';
import { PARTICIPANT_COLOR } from './trainingTones';
import { SessionJoinButton } from './SessionJoinButton';
import { TrainingCard } from './TrainingCard';
import type { MyTrainingEntry, ParticipantStatus } from './types';

const FILTER_OPTIONS: { value: ParticipantStatus | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  ...(['REGISTERED', 'ATTENDED', 'COMPLETED', 'WAITLIST'] as const).map(
    (s) => ({ value: s, label: PARTICIPANT_CFG[s].label }),
  ),
];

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
      <PeriodPills
        label="Estado da inscrição"
        className="mb-5"
        idleClassName="text-black"
        options={FILTER_OPTIONS}
        value={filter}
        onChange={setFilter}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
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
