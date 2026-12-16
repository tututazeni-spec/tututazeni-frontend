// components/competencies/ModelDetailModal.tsx
// Detalhe de um modelo de competências — mostra os campos do modelo e
// gere as competências incluídas (docs/módulo_competencies.md §4, Fase
// 2). Leitura aberta a qualquer utilizador autenticado (GET
// /competencies/models/:id não tem @Roles); gestão de itens e
// eliminação só ADMIN/RH, espelhando @Roles(ADMIN, RH) no backend.

'use client';

import { useState } from 'react';
import type { CSSProperties } from 'react';
import { AlertCircle, MoreHorizontal, Trash2 } from 'lucide-react';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { CATEGORY_CFG } from './constants';
import { ModelBanner, modelBackground } from './ModelBanner';
import { useCompetencyOptions } from './modelFormData';
import type { CompetencyModelDetail } from './types';
import { Checkbox } from '@/components/ui/Checkbox';
import { EmptyState } from '@/components/ui/EmptyState';

export interface ModelDetailModalProps {
  modelId: number;
  canManage: boolean;
  onEdit: () => void;
  onClose: () => void;
}

export function ModelDetailModal({
  modelId,
  canManage,
  onEdit,
  onClose,
}: ModelDetailModalProps) {
  const confirm = useConfirm();
  const toast = useToast();

  const { data, isLoading, error } = useApiQuery<CompetencyModelDetail>(
    queryKeys.competencies.modelDetail(modelId),
    `/competencies/models/${modelId}`,
    { staleTime: STALE_TIME.DYNAMIC },
  );

  const invalidateKeys = [
    queryKeys.competencies.all,
    queryKeys.competencies.modelDetail(modelId),
  ];
  const toastError = (e: Error) =>
    toast({ title: e.message, intent: 'danger' });

  const removeModel = useApiMutation(
    () => apiClient.delete(`/competencies/models/${modelId}`),
    {
      invalidateKeys,
      onSuccess: () => {
        toast({ title: 'Modelo eliminado.', intent: 'success' });
        onClose();
      },
      onError: toastError,
    },
  );

  const removeItem = useApiMutation(
    (competencyId: number) =>
      apiClient.delete(`/competencies/models/${modelId}/items/${competencyId}`),
    {
      invalidateKeys,
      onSuccess: () =>
        toast({ title: 'Competência removida do modelo.', intent: 'success' }),
      onError: toastError,
    },
  );

  async function onDeleteModel() {
    const ok = await confirm({
      title: `Eliminar "${data?.name}"?`,
      message:
        'Esta acção é irreversível. Remova primeiro as competências associadas.',
      confirmLabel: 'Eliminar',
      destructive: true,
    });
    if (ok) removeModel.mutate(undefined);
  }

  async function onRemoveItem(competencyId: number, name: string) {
    const ok = await confirm({
      title: `Remover "${name}" do modelo?`,
      confirmLabel: 'Remover',
      destructive: true,
    });
    if (ok) removeItem.mutate(competencyId);
  }

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent
        title={data?.name ?? 'Modelo de competências'}
        hideHeading
        navyClose
        className="max-h-[90vh] max-w-4xl overflow-y-auto p-0 [&>button[aria-label=Fechar]]:z-20 [&>button[aria-label=Fechar]]:rounded-full [&>button[aria-label=Fechar]]:bg-[#0F1F3D] [&>button[aria-label=Fechar]]:p-1.5 [&>button[aria-label=Fechar]]:shadow-md"
        style={
          {
            background: modelBackground(),
            '--detail-label': '#0F1F3D',
            '--color-brand-ink': '#0F1F3D',
            '--color-brand': '#0F1F3D',
            '--color-brand-hover': '#0F1F3D',
            '--color-brand-active': '#0F1F3D',
          } as CSSProperties
        }
      >
        {isLoading ? (
          <div className="p-6">
            <Skeleton rows={5} />
          </div>
        ) : error || !data ? (
          <div className="m-6 flex items-center gap-2 rounded-card bg-danger-subtle p-3 text-sm text-danger-ink">
            <AlertCircle size={16} strokeWidth={1.75} />
            Não foi possível carregar o modelo.
          </div>
        ) : (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Mais ações"
                  className="absolute right-[3.25rem] top-4 z-20 rounded-full bg-[#0F1F3D] p-1.5 text-white shadow-md hover:bg-[#1A3F8F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <MoreHorizontal size={18} strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={onClose}>Fechar</DropdownMenuItem>
                {canManage && (
                  <DropdownMenuItem onSelect={onEdit}>Editar</DropdownMenuItem>
                )}
                {canManage && (
                  <DropdownMenuItem
                    disabled={removeModel.isPending || data.items.length > 0}
                    onSelect={onDeleteModel}
                    className="text-danger"
                  >
                    Apagar
                    {data.items.length > 0 && (
                      <span className="mt-0.5 block text-xs text-ink-faint">
                        Remova primeiro as competências associadas.
                      </span>
                    )}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            <ModelBanner
              model={data}
              itemNames={data.items.map((i) => i.competency.name)}
            />

            <div className="mx-5 mb-6 space-y-4 border-t border-[#0F1F3D]/10 pt-4 md:mx-8">
              <div>
                <h3 className="mb-2 font-body text-xs font-semibold uppercase tracking-wide text-ink-label">
                  Competências incluídas ({data.items.length})
                </h3>
                {data.items.length === 0 ? (
                  <EmptyState
                    variant="inline"
                    title="Nenhuma competência associada a este modelo"
                  />
                ) : (
                  <div className="overflow-hidden rounded-card border border-border">
                    {data.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 border-b border-border px-3 py-2 last:border-0"
                      >
                        <div className="flex-1">
                          <div className="font-body text-sm font-medium text-ink">
                            {item.competency.name}
                          </div>
                          <StatusBadge
                            value={item.competency.category}
                            map={CATEGORY_CFG}
                          />
                        </div>
                        <span className="font-body text-xs text-ink-muted">
                          nível {item.expectedLevel} · peso {item.weight}
                        </span>
                        {item.isMandatory && (
                          <span className="rounded bg-warning-subtle px-1.5 py-0.5 font-body text-xs text-warning-ink">
                            Obrigatória
                          </span>
                        )}
                        {item.isCritical && (
                          <span className="rounded bg-danger-subtle px-1.5 py-0.5 font-body text-xs text-danger-ink">
                            Crítica
                          </span>
                        )}
                        {canManage && (
                          <IconButton
                            icon={Trash2}
                            label="Remover competência do modelo"
                            intent="ghostDanger"
                            size="xs"
                            type="button"
                            onClick={() =>
                              onRemoveItem(
                                item.competencyId,
                                item.competency.name,
                              )
                            }
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {canManage && (
                  <AddItemForm
                    modelId={modelId}
                    existingIds={data.items.map((i) => i.competencyId)}
                  />
                )}
              </div>
            </div>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

function AddItemForm({
  modelId,
  existingIds,
}: {
  modelId: number;
  existingIds: number[];
}) {
  const toast = useToast();
  const { options: allOptions, loading } = useCompetencyOptions();
  const options = allOptions.filter(
    (o) => !existingIds.includes(parseInt(o.value, 10)),
  );

  const [competencyId, setCompetencyId] = useState('');
  const [expectedLevel, setExpectedLevel] = useState('3');
  const [weight, setWeight] = useState('1');
  const [isMandatory, setIsMandatory] = useState(false);
  const [isCritical, setIsCritical] = useState(false);

  const invalidateKeys = [
    queryKeys.competencies.all,
    queryKeys.competencies.modelDetail(modelId),
  ];

  const add = useApiMutation(
    (body: Record<string, unknown>) =>
      apiClient.post(`/competencies/models/${modelId}/items`, body),
    {
      invalidateKeys,
      onSuccess: () => {
        toast({
          title: 'Competência adicionada ao modelo.',
          intent: 'success',
        });
        setCompetencyId('');
        setExpectedLevel('3');
        setWeight('1');
        setIsMandatory(false);
        setIsCritical(false);
      },
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  const canAdd = competencyId.length > 0 && expectedLevel.length > 0;

  return (
    <div className="mt-3 rounded-card border border-dashed border-border p-4">
      <div className="mb-3 font-body text-xs font-semibold uppercase tracking-wide text-ink-label">
        Adicionar competência
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Competência" htmlFor="mi-competency">
          <Select
            items={options}
            value={competencyId || undefined}
            onValueChange={setCompetencyId}
            placeholder={loading ? 'A carregar…' : 'Selecionar'}
            disabled={loading}
            className="w-full"
          />
        </FormField>
        <FormField label="Nível esperado (1-5)" htmlFor="mi-level">
          <Input
            id="mi-level"
            type="number"
            min={1}
            max={5}
            value={expectedLevel}
            onChange={(e) => setExpectedLevel(e.target.value)}
            className="w-full"
          />
        </FormField>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <FormField label="Peso" htmlFor="mi-weight">
          <Input
            id="mi-weight"
            type="number"
            min={0}
            step="0.1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="w-24"
          />
        </FormField>
        <label className="mt-6 flex items-center gap-2 text-sm text-ink-muted">
          <Checkbox
            checked={isMandatory}
            onChange={(e) => setIsMandatory(e.target.checked)}
          />
          Obrigatória
        </label>
        <label className="mt-6 flex items-center gap-2 text-sm text-ink-muted">
          <Checkbox
            checked={isCritical}
            onChange={(e) => setIsCritical(e.target.checked)}
          />
          Crítica
        </label>
        <Button
          size="sm"
          className="ml-auto mt-6"
          disabled={!canAdd}
          loading={add.isPending}
          onClick={() =>
            add.mutate({
              competencyId: parseInt(competencyId, 10),
              expectedLevel: parseInt(expectedLevel, 10),
              weight: weight ? parseFloat(weight) : 1,
              isMandatory,
              isCritical,
            })
          }
        >
          Adicionar
        </Button>
      </div>
    </div>
  );
}
