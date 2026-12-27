// components/live-classes/MaterialsView.tsx
// Separador "Materiais" (docs/aulas-ao-vivo.md secção 11) — agrega os
// materiais ligados às aulas (LiveClass.materialDocumentIds) e às sessões
// (LiveClassSession.materialDocumentIds, "materiais específicos da sessão")
// contra o repositório da Biblioteca (Document), mesmo padrão de FK "solta"
// que o resto do módulo já usa para isto (ver live-classes.service.ts#listMaterials).

'use client';

import { useState } from 'react';
import {
  ExternalLink,
  FileText,
  HardDrive,
  Link2,
  Plus,
  Tag,
  Trash2,
} from 'lucide-react';
import { keepPreviousData } from '@tanstack/react-query';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { STALE_TIME } from '@/lib/queryClient';
import { formatDateTime } from '@/lib/format';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { ROW_BTN_OUTLINE, RowCard } from './RowCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import type { LiveClass, MaterialRow, PaginatedMeta } from './types';

function formatFileSize(bytes: number | null) {
  if (!bytes) return '—';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface PickedMaterial {
  id: number | string;
  title: string;
  source: 'DOCUMENT' | 'LIBRARY';
}

function AddMaterialModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [liveClassId, setLiveClassId] = useState('');
  const [sessionId, setSessionId] = useState('');
  const [docSearch, setDocSearch] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<PickedMaterial | null>(null);

  const { data: classesData } = useApiQuery<{ data: LiveClass[] }>(
    queryKeys.liveClasses.list({ limit: 100 }),
    '/live-classes',
    { params: { limit: 100 }, staleTime: STALE_TIME.DYNAMIC },
  );
  const classItems = (classesData?.data ?? []).map((c) => ({
    value: String(c.id),
    label: c.topic,
  }));

  const { data: sessions } = useApiQuery<{ id: number; seq: number }[]>(
    queryKeys.liveClasses.sessions(Number(liveClassId)),
    `/live-classes/${liveClassId}/sessions`,
    { staleTime: STALE_TIME.DYNAMIC, enabled: !!liveClassId },
  );
  const sessionItems = [
    { value: '', label: 'Material da aula (não de uma sessão específica)' },
    ...(sessions ?? []).map((s) => ({
      value: String(s.id),
      label: `Sessão ${s.seq}`,
    })),
  ];

  const term = docSearch.trim();
  const canSearch = term.length >= 2;
  // Pesquisa nas duas fontes: Repositório (/documents) e Biblioteca de conteúdos (/library/items).
  const { data: docResults } = useApiQuery<{
    data: { id: number; title: string }[];
  }>(['documents-picker', term], '/documents', {
    params: { search: term, limit: 10 },
    staleTime: STALE_TIME.DYNAMIC,
    enabled: canSearch,
  });
  const { data: libResults } = useApiQuery<{
    data: { id: string; title: string }[];
  }>(['library-picker', term], '/library/items', {
    params: { search: term, limit: 10 },
    staleTime: STALE_TIME.DYNAMIC,
    enabled: canSearch,
  });
  const results: PickedMaterial[] = [
    ...(docResults?.data ?? []).map((d) => ({
      id: d.id,
      title: d.title,
      source: 'DOCUMENT' as const,
    })),
    ...(libResults?.data ?? []).map((d) => ({
      id: d.id,
      title: d.title,
      source: 'LIBRARY' as const,
    })),
  ];

  const add = useApiMutation(
    (doc: PickedMaterial) => {
      const body =
        doc.source === 'LIBRARY'
          ? { libraryItemId: String(doc.id) }
          : { documentId: Number(doc.id) };
      return sessionId
        ? apiClient.post(
            `/live-classes/${liveClassId}/sessions/${sessionId}/materials`,
            body,
          )
        : apiClient.post(`/live-classes/${liveClassId}/materials`, body);
    },
    {
      invalidateKeys: [queryKeys.liveClasses.all],
      onSuccess: () => {
        toast({ title: 'Material associado.', intent: 'success' });
        onClose();
      },
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  return (
    <Modal open onOpenChange={(open) => !open && onClose()}>
      <ModalContent title="Adicionar material">
        <div className="mt-4 space-y-4">
          <FormField label="Aula" htmlFor="mat-class">
            <Select
              items={classItems}
              value={liveClassId}
              onValueChange={(v) => {
                setLiveClassId(v);
                setSessionId('');
              }}
              placeholder="Escolher aula…"
              className="w-full"
            />
          </FormField>
          {liveClassId && (
            <FormField label="Âmbito" htmlFor="mat-session">
              <Select
                items={sessionItems}
                value={sessionId}
                onValueChange={setSessionId}
                className="w-full"
              />
            </FormField>
          )}
          <FormField
            label="Documento do Repositório ou da Biblioteca"
            htmlFor="mat-doc"
          >
            <Input
              variant="underline"
              id="mat-doc"
              placeholder="Pesquisar por título…"
              value={selectedDoc ? selectedDoc.title : docSearch}
              onChange={(e) => {
                setSelectedDoc(null);
                setDocSearch(e.target.value);
              }}
              className="w-full"
            />
            {!selectedDoc && canSearch && (
              <div className="mt-1 max-h-40 overflow-y-auto rounded-control border border-border">
                {results.length === 0 ? (
                  <EmptyState variant="inline" title="Sem resultados" />
                ) : (
                  results.map((d) => (
                    <button
                      key={`${d.source}-${d.id}`}
                      type="button"
                      onClick={() => setSelectedDoc(d)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left font-body text-sm text-ink hover:bg-surface-sunken"
                    >
                      <span className="truncate">{d.title}</span>
                      <span className="shrink-0 text-xs text-ink-faint">
                        {d.source === 'LIBRARY' ? 'Biblioteca' : 'Repositório'}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </FormField>
        </div>
        <div className="mt-6 flex gap-3 border-t border-border pt-4">
          <Button
            intent="secondary"
            className="flex-1 justify-center"
            onClick={onClose}
          >
            Cancelar
          </Button>
          <Button
            className="flex-1 justify-center"
            disabled={!liveClassId || !selectedDoc}
            loading={add.isPending}
            onClick={() => selectedDoc && add.mutate(selectedDoc)}
          >
            Associar
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}

export function MaterialsView({ canManage }: { canManage: boolean }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const params = { page, limit: 20, ...(search ? { search } : {}) };
  const { data, isLoading } = useApiQuery<PaginatedMeta<MaterialRow>>(
    queryKeys.liveClasses.materials(params),
    '/live-classes/materials',
    {
      params,
      staleTime: STALE_TIME.DYNAMIC,
      placeholderData: keepPreviousData,
    },
  );
  const rows = data?.data ?? [];
  const totalPages = data?.meta.totalPages ?? 1;

  const remove = useApiMutation(
    (ref: {
      liveClassId: number;
      sessionId: number | null;
      documentId: number | string;
      source: 'DOCUMENT' | 'LIBRARY';
    }) => {
      const seg = ref.source === 'LIBRARY' ? 'library-materials' : 'materials';
      return apiClient.delete(
        ref.sessionId
          ? `/live-classes/${ref.liveClassId}/sessions/${ref.sessionId}/${seg}/${ref.documentId}`
          : `/live-classes/${ref.liveClassId}/${seg}/${ref.documentId}`,
      );
    },
    {
      invalidateKeys: [queryKeys.liveClasses.all],
      onSuccess: () =>
        toast({ title: 'Material removido.', intent: 'success' }),
      onError: (e) => toast({ title: e.message, intent: 'danger' }),
    },
  );

  async function onRemove(
    row: MaterialRow,
    ref: MaterialRow['referencedBy'][number],
  ) {
    const ok = await confirm({
      title: `Remover "${row.document.title}" de "${ref.topic}"?`,
      confirmLabel: 'Remover',
      destructive: true,
    });
    if (ok)
      remove.mutate({
        liveClassId: ref.liveClassId,
        sessionId: ref.sessionId,
        documentId: row.document.id,
        source: row.source,
      });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Input
          variant="underline"
          placeholder="Pesquisar materiais…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="min-w-[160px] flex-1"
        />
        {canManage && (
          <Button size="sm" onClick={() => setShowAdd(true)}>
            <Plus size={14} strokeWidth={1.75} />
            Adicionar material
          </Button>
        )}
      </div>

      {isLoading ? (
        <Skeleton rows={4} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Sem materiais"
          description="Os materiais aparecem aqui quando são associados a uma aula ou sessão (Etapa 5 do assistente, ou 'Adicionar material')."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {rows.map((row) => (
            <RowCard
              navy
              key={`${row.source}-${row.document.id}`}
              name={row.document.category}
              icon={FileText}
              title={row.document.title}
              subtitle={`${formatFileSize(row.document.fileSize)} · ${formatDateTime(row.document.createdAt)}`}
              badge={
                row.referencedBy.length > 0 ? (
                  <span className="flex flex-wrap gap-1.5">
                    {row.referencedBy.map((ref) => (
                      <span
                        key={`${ref.liveClassId}-${ref.sessionId ?? 0}`}
                        className="inline-flex items-center gap-1 rounded-full bg-[#0F1F3D]/10 px-3 py-1 text-xs font-semibold text-[#0F1F3D]"
                      >
                        {ref.topic}
                        {ref.sessionSeq ? ` · Sessão ${ref.sessionSeq}` : ''}
                        {canManage && (
                          <IconButton
                            icon={Trash2}
                            label={`Remover de ${ref.topic}`}
                            intent="ghostDanger"
                            size="xs"
                            className="ml-1"
                            type="button"
                            onClick={() => onRemove(row, ref)}
                          />
                        )}
                      </span>
                    ))}
                  </span>
                ) : undefined
              }
              infos={[
                { icon: Tag, value: row.document.category, label: 'Categoria' },
                {
                  icon: HardDrive,
                  value: formatFileSize(row.document.fileSize),
                  label: 'Tamanho',
                },
                {
                  icon: Link2,
                  value: String(row.referencedBy.length),
                  label: 'Aulas/sessões',
                },
              ]}
              actions={
                <a
                  href={row.document.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className={ROW_BTN_OUTLINE}
                  aria-label="Abrir ficheiro"
                  title="Abrir ficheiro"
                >
                  <ExternalLink size={14} strokeWidth={1.75} />
                  Abrir
                </a>
              }
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button
            intent="ghost"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            ← Anterior
          </Button>
          <span className="py-2 px-3 text-sm text-ink-muted">
            {page} / {totalPages}
          </span>
          <Button
            intent="ghost"
            size="sm"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Seguinte →
          </Button>
        </div>
      )}

      {showAdd && <AddMaterialModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}
