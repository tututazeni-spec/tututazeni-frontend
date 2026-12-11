// components/content-library/ContentCard.tsx
// Cartão de conteúdo (grid completo ou variante compacta). Extraído de
// app/(platform)/content-library/page.tsx.

'use client';

import { Lift } from '@/components/ui/Lift';
import type { ComponentProps } from 'react';

import Image from 'next/image';
import {
  Bookmark,
  CheckCircle,
  Clock,
  Download,
  Eye,
  Play,
  Star,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useHasRole } from '@/hooks/useCurrentRole';
import { useConfirm } from '@/providers/ConfirmProvider';
import { queryKeys } from '@/lib/queryKeys';
import { RECYCLE_BIN_KEY } from './RecycleBinPanel';
import { apiClient, ApiError } from '@/lib/apiClient';
import { reportError } from '@/lib/errorReporting';
import { useToast } from '@/providers/ToastProvider';
import { Card, CardBody } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import {
  FORMAT_BANNER_CLS,
  FORMAT_BANNER_FALLBACK,
  FORMAT_CLS,
  FORMAT_CLS_FALLBACK,
  FORMAT_ICON,
  formatLabel,
  LEVEL_CLS,
  levelLabel,
} from './constants';
import { downloadContent, openContent, resolveContentUrl } from './inlineFile';
import { ContentViewerModal, canViewInPlatform } from './ContentViewerModal';
import type { Content } from './types';

export interface ContentCardProps {
  content: Content;
  onBookmark?: (id: number) => void;
  compact?: boolean;
}

export function ContentCard(props: ComponentProps<typeof ContentCardBody>) {
  return (
    <Lift className="h-full [&>*]:h-full">
      <ContentCardBody {...props} />
    </Lift>
  );
}

function ContentCardBody({
  content,
  onBookmark,
  compact = false,
}: ContentCardProps) {
  const Icon = FORMAT_ICON[content.type] ?? FORMAT_ICON.DEFAULT;
  const progress = content.progress?.progress ?? 0;
  const notify = useToast();
  const isAdmin = useHasRole(['ADMIN']);
  const confirm = useConfirm();
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);
  const qc = useQueryClient();

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await confirm({
      title: 'Apagar conteúdo?',
      message: `"${content.title}" vai para a reciclagem e fica 30 dias antes de ser apagado de vez. Pode restaurá-lo no separador Repositório.`,
      confirmLabel: 'Apagar',
      destructive: true,
    });
    if (!ok) return;
    try {
      await apiClient.delete(`/content-library/${content.id}`);
      notify({
        title: 'Conteúdo enviado para a reciclagem',
        intent: 'success',
      });
      void qc.invalidateQueries({
        queryKey: [...queryKeys.contentLibrary.all],
      });
      void qc.invalidateQueries({ queryKey: [...RECYCLE_BIN_KEY] });
    } catch (err) {
      // 404 = já foi apagado (cartão desatualizado): só refresca a lista.
      if (err instanceof ApiError && err.status === 404) {
        notify({
          title: 'Este conteúdo já tinha sido apagado',
          intent: 'info',
        });
        void qc.invalidateQueries({
          queryKey: [...queryKeys.contentLibrary.all],
        });
        void qc.invalidateQueries({ queryKey: [...RECYCLE_BIN_KEY] });
        return;
      }
      reportError(err, { source: 'ContentCard.handleDelete' });
      notify({ title: 'Não foi possível apagar', intent: 'danger' });
    }
  };

  const canDownload =
    (content.type === 'PDF' || content.type === 'PRESENTATION') &&
    (!!content.url || !!content.hasInlineFile);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await downloadContent(content);
    } catch (err) {
      reportError(err, { source: 'ContentCard.handleDownload' });
      notify({ title: 'Não foi possível descarregar', intent: 'danger' });
    }
  };

  const handleBookmark = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await apiClient.patch(`/content-library/${content.id}/bookmark`, {});
      onBookmark?.(content.id);
    } catch (err) {
      reportError(err, { source: 'ContentCard.handleBookmark' });
      notify({ title: 'Não foi possível guardar', intent: 'danger' });
    }
  };

  const handleView = async () => {
    await apiClient
      .patch(`/content-library/${content.id}/view`, {})
      .catch((err) => reportError(err, { source: 'ContentCard.handleView' }));
    if (canViewInPlatform(content.type)) {
      try {
        const url = await resolveContentUrl(content);
        if (url) {
          setViewerUrl(url);
          return;
        }
      } catch (err) {
        reportError(err, { source: 'ContentCard.openViewer' });
      }
    }
    await openContent(content).catch((err) =>
      reportError(err, { source: 'ContentCard.openContent' }),
    );
  };

  // Wrapper clicável implementado com div própria (role="button" + tabIndex +
  // onKeyDown manual) em vez do `Card` da fundação com `interactive` — bug
  // conhecido (ver plano de rollout), mesmo padrão de micro-learning/MicroCard.tsx.
  if (compact)
    return (
      <>
        <div
          onClick={handleView}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleView();
            }
          }}
          className="flex cursor-pointer items-center gap-3 rounded-card border border-border bg-surface p-3 shadow-resting transition-shadow duration-150 hover:shadow-hover"
        >
          <div
            className={`shrink-0 rounded-control p-2 ${FORMAT_CLS[content.type] ?? FORMAT_CLS_FALLBACK}`}
          >
            <Icon size={16} strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-body text-sm font-medium text-ink">
              {content.title}
            </p>
            <p className="font-body text-micro text-ink-faint">
              {content.durationMin ? `${content.durationMin} min` : ''}{' '}
              {content.level ? `· ${levelLabel(content.level)}` : ''}
            </p>
            {progress > 0 && (
              <ProgressBar value={progress} className="mt-1 h-1" />
            )}
          </div>
          {progress === 100 && (
            <CheckCircle
              size={14}
              strokeWidth={1.75}
              className="shrink-0 text-success"
            />
          )}
          {canDownload && (
            <button
              onClick={handleDownload}
              aria-label="Descarregar ficheiro"
              title="Descarregar"
              className="shrink-0 rounded-full p-1.5 text-ink-muted transition-colors hover:bg-surface-sunken"
            >
              <Download size={16} strokeWidth={1.75} />
            </button>
          )}
        </div>
        <ContentViewerModal
          title={content.title}
          format={content.type}
          url={viewerUrl}
          onClose={() => setViewerUrl(null)}
        />
      </>
    );

  return (
    <>
      <Card className="group cursor-pointer overflow-hidden transition-shadow hover:shadow-hover">
        {/* Thumbnail */}
        <div
          className={`relative flex h-36 items-center justify-center ${FORMAT_BANNER_CLS[content.type] ?? FORMAT_BANNER_FALLBACK}`}
          onClick={handleView}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleView();
            }
          }}
        >
          {content.thumbnailUrl ? (
            <Image
              src={content.thumbnailUrl}
              alt={content.title}
              fill
              className="object-cover"
            />
          ) : (
            <Icon size={32} strokeWidth={1.75} className="text-white" />
          )}
          {/* Overlay */}
          <div className="absolute inset-0 flex items-center justify-center bg-ink/20 opacity-0 transition-opacity group-hover:opacity-100">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface/90 shadow-elevated">
              <Play size={18} strokeWidth={1.75} className="ml-0.5 text-ink" />
            </div>
          </div>
          {/* Badges */}
          <div className="absolute left-2 top-2 flex gap-1">
            {content.mandatory && (
              <span className="rounded bg-danger px-1.5 py-0.5 font-body text-micro font-bold text-canvas">
                OBRIG.
              </span>
            )}
            {content.hasCertification && (
              <span className="rounded bg-accent px-1.5 py-0.5 font-body text-micro font-bold text-canvas">
                CERT.
              </span>
            )}
            {content.isMicrolearning && (
              <span className="rounded bg-info px-1.5 py-0.5 font-body text-micro font-bold text-canvas">
                MICRO
              </span>
            )}
          </div>
          {canDownload && (
            <button
              onClick={handleDownload}
              aria-label="Descarregar ficheiro"
              title="Descarregar"
              className={`absolute top-2 rounded-full bg-surface/80 p-1.5 transition-colors hover:bg-surface ${isAdmin ? 'right-[4.5rem]' : 'right-10'}`}
            >
              <Download
                size={14}
                strokeWidth={1.75}
                className="text-ink-muted"
              />
            </button>
          )}
          {isAdmin && (
            <button
              onClick={handleDelete}
              aria-label="Apagar conteúdo"
              className="absolute right-10 top-2 rounded-full bg-surface/80 p-1.5 transition-colors hover:bg-surface"
            >
              <Trash2 size={14} strokeWidth={1.75} className="text-danger" />
            </button>
          )}
          <button
            onClick={handleBookmark}
            aria-label={
              content.isBookmarked ? 'Remover dos guardados' : 'Guardar'
            }
            className="absolute right-2 top-2 rounded-full bg-surface/80 p-1.5 transition-colors hover:bg-surface"
          >
            <Bookmark
              size={14}
              strokeWidth={1.75}
              className={
                content.isBookmarked
                  ? 'fill-accent text-accent'
                  : 'text-ink-muted'
              }
            />
          </button>
          {/* Progress bar on thumbnail bottom — cor mono da fundação; o
            estado "concluído" que a cor original comunicava passa para o
            ícone de confirmação adjacente. */}
          {progress > 0 && (
            <div className="absolute bottom-0 left-0 right-0 flex items-center gap-1 bg-ink/10 px-1 py-0.5">
              <ProgressBar value={progress} className="h-1" />
              {progress === 100 && (
                <CheckCircle
                  size={14}
                  strokeWidth={1.75}
                  className="shrink-0 text-success"
                />
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <CardBody className="p-3">
          <div className="mb-1.5 flex items-center gap-2">
            <span
              className={`rounded px-1.5 py-0.5 font-body text-micro font-medium ${FORMAT_BANNER_CLS[content.type] ?? FORMAT_BANNER_FALLBACK}`}
            >
              {formatLabel(content.type)}
            </span>
            {content.level && (
              <span
                className={`font-body text-micro font-medium ${LEVEL_CLS[content.level] ?? 'text-ink-muted'}`}
              >
                {levelLabel(content.level)}
              </span>
            )}
          </div>

          <h4 className="mb-1 line-clamp-2 font-body text-sm font-semibold leading-snug text-ink">
            {content.title}
          </h4>

          <div className="flex items-center gap-3 font-body text-micro text-ink-faint">
            {content.durationMin && (
              <span className="flex items-center gap-0.5">
                <Clock size={14} strokeWidth={1.75} />
                {content.durationMin} min
              </span>
            )}
            {content.avgRating && (
              <span className="flex items-center gap-0.5 text-accent">
                <Star size={14} strokeWidth={1.75} className="fill-accent" />
                {content.avgRating}
              </span>
            )}
            {content.viewCount !== undefined && (
              <span className="flex items-center gap-0.5">
                <Eye size={14} strokeWidth={1.75} />
                {content.viewCount}
              </span>
            )}
          </div>
        </CardBody>
      </Card>
      <ContentViewerModal
        title={content.title}
        format={content.type}
        url={viewerUrl}
        onClose={() => setViewerUrl(null)}
      />
    </>
  );
}
