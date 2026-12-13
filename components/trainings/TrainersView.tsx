// components/trainings/TrainersView.tsx
// Separador "Formadores" (docs/trainings-detalhado.md pt.7) — registo de
// formadores internos e externos, distinto do catálogo de Users. Mesmo
// padrão de plans/PlansView.tsx: lista + modal de criação/edição partilhado.

'use client';

import { useState } from 'react';
import {
  Building2,
  Mail,
  Pencil,
  Plus,
  Trash2,
  UserCog,
  type LucideIcon,
} from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { INVERT_ON_HOVER } from './buttonStyles';
import { TRAINER_TYPE_LABEL } from './constants';
import type { Trainer } from './types';
import { TrainerCard } from './TrainerCard';
import { TrainerDetailModal } from './TrainerDetailModal';
import { TrainerFormModal } from './TrainerFormModal';

interface TrainersResponse {
  data: Trainer[];
  total: number;
}

export function TrainersView() {
  const confirm = useConfirm();
  const toast = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [editTrainer, setEditTrainer] = useState<Trainer | null>(null);
  const [viewTrainer, setViewTrainer] = useState<Trainer | null>(null);

  const { data, isLoading } = useApiQuery<TrainersResponse>(
    queryKeys.trainingTrainers.list({ limit: 100 }),
    '/training-trainers',
    { params: { limit: 100 }, staleTime: STALE_TIME.DYNAMIC },
  );

  const invalidateKeys = [queryKeys.trainingTrainers.all];
  const remove = useApiMutation(
    (id: number) => apiClient.delete(`/training-trainers/${id}`),
    {
      invalidateKeys,
      onSuccess: () =>
        toast({ title: 'Formador eliminado.', intent: 'success' }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  async function onRemove(t: Trainer) {
    const ok = await confirm({
      title: `Eliminar "${t.name}"?`,
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (ok) remove.mutate(t.id);
  }

  if (isLoading) return <Skeleton rows={3} />;

  const list = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button className={INVERT_ON_HOVER} onClick={() => setShowCreate(true)}>
          <Plus size={14} strokeWidth={1.75} />
          Novo formador
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="Sem formadores registados"
          description="Regista formadores internos ou externos para os atribuir a formações e turmas."
        />
      ) : (
        <div className="grid auto-rows-fr grid-cols-1 gap-4 lg:grid-cols-2">
          {list.map((t) => {
            const deleting = remove.isPending && remove.variables === t.id;
            const info = [
              { icon: UserCog, text: TRAINER_TYPE_LABEL[t.type] },
              t.entity ? { icon: Building2, text: t.entity } : null,
              t.email ? { icon: Mail, text: t.email } : null,
            ].filter((m): m is { icon: LucideIcon; text: string } => !!m);
            const subtitle =
              t.specialties.length > 0
                ? t.specialties.join(', ')
                : t.trainingAreas.join(', ');
            const btn =
              'flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-[#0F1F3D]/60 text-white transition-colors hover:bg-white hover:text-[#0F1F3D] disabled:opacity-50';
            return (
              <TrainerCard
                key={t.id}
                name={t.name}
                photoUrl={t.photoUrl ?? t.user?.avatarUrl}
                subtitle={subtitle || undefined}
                info={info}
                inactive={t.status !== 'ACTIVE'}
                onOpen={() => setViewTrainer(t)}
                actions={
                  <>
                    <button
                      type="button"
                      aria-label={`Editar ${t.name}`}
                      onClick={() => setEditTrainer(t)}
                      className={btn}
                    >
                      <Pencil size={14} strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Eliminar ${t.name}`}
                      disabled={deleting}
                      onClick={() => onRemove(t)}
                      className={btn}
                    >
                      <Trash2 size={14} strokeWidth={1.75} />
                    </button>
                  </>
                }
              />
            );
          })}
        </div>
      )}

      {showCreate && (
        <TrainerFormModal
          trainer={null}
          onClose={() => setShowCreate(false)}
          onSuccess={() =>
            toast({ title: 'Formador criado.', intent: 'success' })
          }
        />
      )}
      {viewTrainer && (
        <TrainerDetailModal
          trainer={viewTrainer}
          onClose={() => setViewTrainer(null)}
          onEdit={(t) => {
            setViewTrainer(null);
            setEditTrainer(t);
          }}
        />
      )}
      {editTrainer && (
        <TrainerFormModal
          trainer={editTrainer}
          onClose={() => setEditTrainer(null)}
          onSuccess={() =>
            toast({ title: 'Formador actualizado.', intent: 'success' })
          }
        />
      )}
    </div>
  );
}
