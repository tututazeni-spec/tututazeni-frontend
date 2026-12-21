// components/health-safety/TrainingBlockCheck.tsx
// Aviso de bloqueio de postos de risco (10.7): escolhe-se um colaborador e vê-se se pode ocupar um
// posto de risco. Em falta → aviso (ou bloqueio, conforme a configuração do módulo).
'use client';

import { useState } from 'react';
import { AlertCard } from '@/components/ui/AlertCard';
import { Card } from '@/components/ui/Card';
import { QueryBoundary } from '@/components/ui/QueryBoundary';
import { useTrainingCheck } from '@/hooks/useHealthSafety';
import { TRAINING_STATUS } from './constants';
import { UserField, type DirectoryUser } from './HsParts';

export function TrainingBlockCheck() {
  const [user, setUser] = useState<DirectoryUser | null>(null);
  const check = useTrainingCheck(user ? Number(user.id) : null);
  return (
    <Card className="space-y-3 p-4">
      <div>
        <h3 className="font-display text-sm font-bold text-ink">
          Pode ocupar um posto de risco?
        </h3>
        <p className="font-body text-xs text-ink-muted">
          Verifica se o colaborador tem em dia a formação obrigatória que
          bloqueia a atribuição.
        </p>
      </div>
      <UserField
        label="Colaborador"
        htmlFor="tbc-user"
        value={user}
        onChange={setUser}
      />
      {user && (
        <QueryBoundary
          query={check}
          errorTitle="Não foi possível verificar o colaborador"
        >
          {(r) =>
            r.ok ? (
              <AlertCard
                variant="success"
                compact
                title="Formação obrigatória em dia"
                message="Pode ocupar postos de risco."
              />
            ) : (
              <AlertCard
                variant={r.blocking ? 'danger' : 'warning'}
                compact
                title={
                  r.blocking
                    ? 'Não pode ocupar postos de risco'
                    : 'Formação obrigatória em falta'
                }
                message={
                  r.blocking
                    ? 'A atribuição está bloqueada até a formação ficar válida.'
                    : 'Recomenda-se regularizar a formação antes de atribuir o posto.'
                }
                detail={r.missing
                  .map(
                    (m) =>
                      `${m.name} (${TRAINING_STATUS[m.status]?.label ?? m.status})`,
                  )
                  .join(' · ')}
              />
            )
          }
        </QueryBoundary>
      )}
    </Card>
  );
}
