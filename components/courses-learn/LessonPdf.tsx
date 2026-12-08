// components/courses-learn/LessonPdf.tsx
// PDF de uma lição: já não se mostra a folha na página; um cartão com o botão
// "Abrir PDF" abre o documento num novo separador do navegador.

'use client';

import { ExternalLink, FileText, FileWarning, Loader2 } from 'lucide-react';
import { PdfViewer } from '@/components/viewers/PdfViewer';
import { useStageMaximized } from '@/components/viewers/StageMaximizedContext';
import { MaterialCard, materialActionClass } from './MaterialCard';
import { useLessonPdf } from './useLessonPdf';
import type { LessonProgress } from './types';

export function LessonPdf({ lesson }: { lesson: LessonProgress }) {
  const maximized = useStageMaximized();
  const pdf = useLessonPdf(lesson);
  if (pdf.status === 'none') return null;

  if (pdf.status === 'loading') {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-ink-muted">
        <Loader2 size={20} strokeWidth={1.75} className="animate-spin" />
        <span className="font-body text-sm">A abrir PDF…</span>
      </div>
    );
  }

  if (pdf.status === 'error') {
    return (
      <div role="alert" className="px-6 py-10 text-center text-ink">
        <FileWarning
          size={40}
          strokeWidth={1.5}
          className="mx-auto mb-3 text-ink-muted"
        />
        <p className="font-body text-sm">{pdf.message}</p>
      </div>
    );
  }

  return (
    <div
      className={
        maximized
          ? 'flex h-full min-h-0 flex-1 flex-col'
          : 'flex h-[70vh] min-h-[420px] flex-col overflow-hidden rounded-card border border-border bg-surface'
      }
    >
      <div className="min-h-0 flex-1">
        <PdfViewer src={pdf.src} data={pdf.data} title={lesson.title} />
      </div>
      {lesson.allowDownload && (
        <a
          href={pdf.src}
          download={`${lesson.title}.pdf`}
          className="py-2 text-center font-body text-xs text-ink-muted underline"
        >
          Descarregar PDF
        </a>
      )}
    </div>
  );
}

/** Cartão "Abrir PDF": o documento abre num novo separador do navegador. */
export function PdfOpenCard({
  lesson,
  src,
  maximized = false,
}: {
  lesson: Pick<LessonProgress, 'title' | 'allowDownload'>;
  src: string;
  maximized?: boolean;
}) {
  return (
    <MaterialCard
      icon={FileText}
      title={lesson.title}
      description="O documento PDF abre num novo separador do navegador."
      maximized={maximized}
    >
      {lesson.allowDownload && (
        <a
          href={src}
          download={`${lesson.title}.pdf`}
          className="font-body text-xs text-ink-muted underline"
        >
          Descarregar PDF
        </a>
      )}
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className={materialActionClass}
      >
        <ExternalLink size={16} strokeWidth={1.75} />
        Abrir PDF
      </a>
    </MaterialCard>
  );
}
