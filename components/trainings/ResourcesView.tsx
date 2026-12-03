// components/trainings/ResourcesView.tsx
// Separador "Recursos & Logística" (docs/trainings-detalhado.md pt.8) —
// salas e recursos/equipamento (um único modelo, TrainingResource.kind — ver
// schema.prisma), com reservas activas por turma/sessão.

'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui/Table';
import { INVERT_ON_HOVER } from './buttonStyles';
import { RESOURCE_KIND_LABEL, RESOURCE_STATUS_CFG } from './constants';
import type { TrainingResourceItem } from './types';
import { ResourceDetailModal } from './ResourceDetailModal';
import { ResourceFormModal } from './ResourceFormModal';

interface ResourcesResponse {
  data: TrainingResourceItem[];
  total: number;
}

export function ResourcesView() {
  const confirm = useConfirm();
  const toast = useToast();
  const [showCreate, setShowCreate] = useState(false);
  const [editResource, setEditResource] = useState<TrainingResourceItem | null>(
    null,
  );
  const [viewResource, setViewResource] = useState<TrainingResourceItem | null>(
    null,
  );

  const { data, isLoading } = useApiQuery<ResourcesResponse>(
    queryKeys.trainingResources.list({ limit: 100 }),
    '/training-resources',
    { params: { limit: 100 }, staleTime: STALE_TIME.DYNAMIC },
  );

  const invalidateKeys = [queryKeys.trainingResources.all];
  const remove = useApiMutation(
    (id: number) => apiClient.delete(`/training-resources/${id}`),
    {
      invalidateKeys,
      onSuccess: () =>
        toast({ title: 'Recurso eliminado.', intent: 'success' }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  async function onRemove(r: TrainingResourceItem) {
    const ok = await confirm({
      title: `Eliminar "${r.name}"?`,
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (ok) remove.mutate(r.id);
  }

  if (isLoading) return <Skeleton rows={3} />;

  const list = data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button className={INVERT_ON_HOVER} onClick={() => setShowCreate(true)}>
          <Plus size={14} strokeWidth={1.75} />
          Nova sala / recurso
        </Button>
      </div>

      {list.length === 0 ? (
        <EmptyState
          title="Sem salas ou recursos"
          description="Regista salas, equipamento e outros recursos para os reservar em turmas e sessões."
        />
      ) : (
        <Table>
          <TableHead>
            <tr>
              <TableHeaderCell>Nome</TableHeaderCell>
              <TableHeaderCell>Tipo</TableHeaderCell>
              <TableHeaderCell>Localização</TableHeaderCell>
              <TableHeaderCell>Capacidade</TableHeaderCell>
              <TableHeaderCell>Quantidade</TableHeaderCell>
              <TableHeaderCell>Reservas activas</TableHeaderCell>
              <TableHeaderCell>Estado</TableHeaderCell>
              <TableHeaderCell className="text-right">Acções</TableHeaderCell>
            </tr>
          </TableHead>
          <TableBody>
            {list.map((r) => {
              const deleting = remove.isPending && remove.variables === r.id;
              return (
                <TableRow
                  key={r.id}
                  tabIndex={0}
                  onClick={() => setViewResource(r)}
                  onKeyDown={(e) => {
                    if (e.target === e.currentTarget && e.key === 'Enter')
                      setViewResource(r);
                  }}
                  className="cursor-pointer hover:bg-transparent"
                >
                  <TableCell className="font-body text-sm font-semibold text-black">
                    {r.name}
                  </TableCell>
                  <TableCell className="font-body text-sm text-black">
                    {RESOURCE_KIND_LABEL[r.kind]}
                  </TableCell>
                  <TableCell className="font-body text-sm text-black">
                    {r.location || '—'}
                  </TableCell>
                  <TableCell className="font-body text-sm text-black">
                    {r.capacity ?? '—'}
                  </TableCell>
                  <TableCell className="font-body text-sm text-black">
                    {r.kind !== 'ROOM' ? r.quantity : '—'}
                  </TableCell>
                  <TableCell className="font-body text-sm text-black">
                    {r._count ? r._count.bookings : '—'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-body text-sm text-black">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          r.status === 'AVAILABLE'
                            ? 'bg-emerald-500'
                            : 'bg-gray-400'
                        }`}
                      />
                      {RESOURCE_STATUS_CFG[r.status].label}
                    </span>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        aria-label={`Editar ${r.name}`}
                        onClick={() => setEditResource(r)}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-brand-ink)] text-[var(--color-brand-ink)] transition-colors hover:bg-[var(--color-brand-ink)] hover:text-white"
                      >
                        <Pencil size={16} strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar ${r.name}`}
                        disabled={deleting}
                        onClick={() => onRemove(r)}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-brand-ink)] text-[var(--color-brand-ink)] transition-colors hover:bg-[var(--color-brand-ink)] hover:text-white disabled:opacity-50"
                      >
                        <Trash2 size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {showCreate && (
        <ResourceFormModal
          resource={null}
          onClose={() => setShowCreate(false)}
          onSuccess={() =>
            toast({ title: 'Recurso criado.', intent: 'success' })
          }
        />
      )}
      {viewResource && (
        <ResourceDetailModal
          resource={viewResource}
          onClose={() => setViewResource(null)}
          onEdit={(r) => {
            setViewResource(null);
            setEditResource(r);
          }}
        />
      )}
      {editResource && (
        <ResourceFormModal
          resource={editResource}
          onClose={() => setEditResource(null)}
          onSuccess={() =>
            toast({ title: 'Recurso actualizado.', intent: 'success' })
          }
        />
      )}
    </div>
  );
}
