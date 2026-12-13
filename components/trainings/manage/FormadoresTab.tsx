// components/trainings/manage/FormadoresTab.tsx
// Separador "Formadores" (docs/trainings-detalhado.md pt.11 — formador
// principal, formadores adicionais, sessões atribuídas, horas). O schema
// não tem um TrainingSession.instructorId (a sessão herda sempre o(s)
// formador(es) da Training — ver comentário em Training.classDescription),
// por isso "sessões atribuídas/horas" é o total da formação, igual para o
// principal e para os adicionais, não uma repartição por pessoa.

'use client';

import { CalendarClock, Clock, Users } from 'lucide-react';
import { TrainerCard } from '../TrainerCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { fmtHours } from '../utils';
import type { Training } from '../types';

interface FormadoresTabProps {
  training: Training;
}

function scheduledHours(training: Training): number {
  const sessions = training.sessions ?? [];
  if (sessions.length === 0) return training.workloadHours ?? 0;
  return (
    Math.round(
      (sessions.reduce((s, sess) => s + sess.durationMinutes, 0) / 60) * 10,
    ) / 10
  );
}

export function FormadoresTab({ training }: FormadoresTabProps) {
  const hours = scheduledHours(training);
  const sessionsCount = training._count.sessions;
  const principal = training.instructor
    ? {
        name: training.instructor.fullName,
        avatarUrl: training.instructor.avatarUrl,
        sub: training.instructor.position?.name ?? 'Interno',
      }
    : training.externalInstructor
      ? {
          name: training.externalInstructor.name,
          avatarUrl:
            training.externalInstructor.photoUrl ??
            training.externalInstructor.user?.avatarUrl ??
            null,
          sub: training.externalInstructor.entity ?? 'Externo',
        }
      : null;

  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-3 font-display text-xl font-extrabold text-[#0F1F3D]">
          Formador principal
        </h3>
        {principal ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <TrainerCard
              name={principal.name}
              photoUrl={principal.avatarUrl}
              subtitle={principal.sub}
              info={[
                { icon: CalendarClock, text: `${sessionsCount} sessões` },
                { icon: Clock, text: `${fmtHours(hours)} horas` },
              ]}
            />
          </div>
        ) : (
          <EmptyState
            icon={Users}
            title="Sem formador principal atribuído"
            description="Atribua um formador interno ou externo na edição da formação."
          />
        )}
      </div>

      <div>
        <h3 className="mb-3 font-display text-xl font-extrabold text-[#0F1F3D]">
          Formadores adicionais
        </h3>
        {(training.coInstructors ?? []).length === 0 ? (
          <EmptyState
            title="Sem formadores adicionais"
            description="Formadores de apoio associados a esta formação aparecem aqui."
          />
        ) : (
          <div className="grid auto-rows-fr grid-cols-1 gap-4 lg:grid-cols-2">
            {(training.coInstructors ?? []).map((c) => (
              <TrainerCard
                key={c.id}
                name={c.user.fullName}
                photoUrl={c.user.avatarUrl}
                badge="Apoio"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
