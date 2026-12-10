// components/content-library/CorporateDocsTab.tsx
// Separador "Documentos Corporativos" (docs/biblioteca.md) — normas,
// políticas, circulares, ordens de serviço, leis & regulamentos,
// procedimentos & manuais, formulários & modelos. Reaproveita tal e qual o
// módulo document-repository (rotas /documents/*, já com fluxo de
// aprovação/versionamento/confirmação de leitura) — só a apresentação é
// nova: filtros rápidos (Todos/Não lidos/Obrigatórios/Recentes/Favoritos/Em
// vigor/Expirados/Arquivo) + chips de categoria restritos ao subconjunto
// "documento corporativo" do DocCategoryType (a Sidebar de
// components/documents/ continua a mostrar as 25 categorias, para a página
// completa /documents — aqui mostramos só as relevantes a este separador).

'use client';

import { useState } from 'react';
import { CheckCircle2, FileText, Plus } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/DropdownMenu';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '@/providers/ConfirmProvider';
import { RECYCLE_BIN_KEY } from './RecycleBinPanel';
import { apiClient } from '@/lib/apiClient';
import { reportError } from '@/lib/errorReporting';
import { useToast } from '@/providers/ToastProvider';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { CATEGORY_CONFIG } from '@/components/documents/constants';
import { DetailDrawer } from '@/components/documents/DetailDrawer';
import { DocCard } from '@/components/documents/DocCard';
import {
  useConfirmRead,
  useDocuments,
  useFavoriteDocuments,
  usePendingReads,
  useRecentDocuments,
} from '@/components/documents/hooks';
import { openFile } from '@/components/courses-learn/fileSrc';
import { UploadModal } from '@/components/documents/UploadModal';
import { type Document, type DocFilters } from '@/components/documents/types';
import { CorporateDocsHero, type QuickFilter } from './CorporateDocsHero';
import { ADMIN_RH_GESTOR_ROLES } from '@/lib/roles';
import { formatDateNumeric } from '@/lib/format';

const AUTHOR_ROLES: readonly string[] = ADMIN_RH_GESTOR_ROLES;

export function CorporateDocsTab() {
  const notify = useToast();
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [category, setCategory] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [showUpload, setShowUpload] = useState(false);

  const statusFilterMap: Partial<Record<QuickFilter, DocFilters['status']>> = {
    active: 'ACTIVE',
    expired: 'EXPIRED',
    archived: 'ARCHIVED',
  };

  const filters: DocFilters = {
    search: '',
    category,
    sensitivity: '',
    tag: '',
    expiringSoon: false,
    status: statusFilterMap[quickFilter] ?? '',
    requiresReadConfirmation: quickFilter === 'mandatory',
  };

  const usingList =
    quickFilter !== 'unread' &&
    quickFilter !== 'recent' &&
    quickFilter !== 'favorites';
  const {
    data: listData,
    loading: listLoading,
    refetch,
  } = useDocuments(filters);
  const { data: pending, loading: pendingLoading } = usePendingReads();
  const { data: recent, loading: recentLoading } = useRecentDocuments();
  const { data: favorites, loading: favLoading } = useFavoriteDocuments();
  const confirmRead = useConfirmRead();

  const canAuthor = useHasRole(AUTHOR_ROLES);
  const isAdmin = useHasRole(['ADMIN']);
  const confirm = useConfirm();
  const qc = useQueryClient();

  const handleDelete = async (doc: Document) => {
    const ok = await confirm({
      title: 'Apagar documento?',
      message: `"${doc.title}" vai para a reciclagem e fica 30 dias antes de ser apagado de vez. Pode restaurá-lo no separador Repositório.`,
      confirmLabel: 'Apagar',
      destructive: true,
    });
    if (!ok) return;
    try {
      await apiClient.delete(`/documents/${doc.id}`, {
        body: { reason: 'Apagado para a reciclagem' },
      });
      notify({
        title: 'Documento enviado para a reciclagem',
        intent: 'success',
      });
      refetch();
      void qc.invalidateQueries({ queryKey: [...RECYCLE_BIN_KEY] });
    } catch (e) {
      reportError(e, { source: 'CorporateDocsTab.handleDelete' });
      notify({
        title: e instanceof Error ? e.message : String(e),
        intent: 'danger',
      });
    }
  };

  const handleDownload = async (doc: Document) => {
    try {
      const result = await apiClient.get<{ fileUrl: string }>(
        `/documents/${doc.id}/download`,
      );
      openFile(result.fileUrl);
    } catch (e) {
      reportError(e, { source: 'CorporateDocsTab.handleDownload' });
      notify({
        title: e instanceof Error ? e.message : String(e),
        intent: 'danger',
      });
    }
  };

  const docsToShow: Document[] =
    quickFilter === 'recent'
      ? recent
      : quickFilter === 'favorites'
        ? favorites
        : (listData?.data ?? []);
  const loading =
    quickFilter === 'recent'
      ? recentLoading
      : quickFilter === 'favorites'
        ? favLoading
        : listLoading;

  return (
    <div className="space-y-5">
      <CorporateDocsHero
        canAuthor={canAuthor}
        quickFilter={quickFilter}
        onQuickFilter={setQuickFilter}
        pendingCount={pending.length}
        showCategories={usingList}
        category={category}
        onCategory={setCategory}
        onNew={() => setShowUpload(true)}
      />

      {/* Conteúdo */}
      {quickFilter === 'unread' ? (
        pendingLoading ? (
          <Skeleton rows={4} />
        ) : pending.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="Tudo lido"
            description="Não tem leituras obrigatórias pendentes."
          />
        ) : (
          <div className="space-y-2">
            {pending.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-card border border-border bg-surface p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {p.title}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge intent={CATEGORY_CONFIG[p.category].intent}>
                      {CATEGORY_CONFIG[p.category].label}
                    </Badge>
                    {p.deadline && (
                      <span
                        className={`text-xs ${p.overdue ? 'text-danger' : 'text-ink-faint'}`}
                      >
                        {p.overdue ? 'Prazo expirado: ' : 'Prazo: '}
                        {formatDateNumeric(p.deadline)}
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => confirmRead.mutate(p.id)}
                  loading={confirmRead.isPending}
                >
                  <CheckCircle2 size={14} strokeWidth={1.75} /> Confirmar
                  leitura
                </Button>
              </div>
            ))}
          </div>
        )
      ) : loading ? (
        <Skeleton
          rows={8}
          wrapperClassName="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4"
          itemClassName="h-56 rounded-panel bg-surface-sunken"
        />
      ) : docsToShow.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Nenhum documento encontrado"
          description="Não há documentos para o filtro seleccionado."
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {docsToShow.map((d) => (
            <DocCard
              key={d.id}
              doc={d}
              onView={setSelectedDoc}
              onDownload={handleDownload}
              onDelete={isAdmin ? handleDelete : undefined}
            />
          ))}
        </div>
      )}

      {selectedDoc && (
        <DetailDrawer
          doc={selectedDoc}
          onClose={() => setSelectedDoc(null)}
          onDownload={handleDownload}
        />
      )}

      {showUpload && (
        <UploadModal onClose={() => setShowUpload(false)} onSuccess={refetch} />
      )}
    </div>
  );
}
