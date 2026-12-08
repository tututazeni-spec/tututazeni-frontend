// components/courses/LessonMaterials.tsx
// "Material da aula": um cartão por formato que a aula tem (Texto, PDF, PPTX,
// Vídeo…). O cartão do formato principal fica realçado; clicar leva ao leitor.

import type { ComponentType } from 'react';
import {
  ArrowRight,
  Check,
  FileText,
  HelpCircle,
  Link2,
  Music,
  Package,
  PenLine,
  Presentation,
  Radio,
  Video,
} from 'lucide-react';
import type { LessonProgress } from '@/components/courses-learn/types';
import { Button } from '@/components/ui/Button';
import {
  MaterialCard,
  materialActionClass,
} from '@/components/courses-learn/MaterialCard';
import { useLessonPdf } from '@/components/courses-learn/useLessonPdf';

interface Format {
  key: string;
  label: string;
  hint: string;
  color: string;
  Icon: ComponentType<{ size?: number; strokeWidth?: number }>;
}

const FORMATS: Record<string, Format> = {
  TEXT: {
    key: 'TEXT',
    label: 'Texto',
    hint: 'Leia o conteúdo da aula',
    color: '#2563EB',
    Icon: PenLine,
  },
  PDF: {
    key: 'PDF',
    label: 'PDF',
    hint: 'Baixe o material',
    color: '#DC2626',
    Icon: FileText,
  },
  SLIDE: {
    key: 'SLIDE',
    label: 'PPTX',
    hint: 'Apresentação da aula',
    color: '#EA580C',
    Icon: Presentation,
  },
  VIDEO: {
    key: 'VIDEO',
    label: 'Vídeo',
    hint: 'Assista ao vídeo',
    color: '#7C3AED',
    Icon: Video,
  },
  AUDIO: {
    key: 'AUDIO',
    label: 'Áudio',
    hint: 'Ouça a aula',
    color: '#0891B2',
    Icon: Music,
  },
  LINK: {
    key: 'LINK',
    label: 'Ligação',
    hint: 'Abra o conteúdo',
    color: '#0D9488',
    Icon: Link2,
  },
  SCORM: {
    key: 'SCORM',
    label: 'Interactivo',
    hint: 'Conteúdo interactivo',
    color: '#4F46E5',
    Icon: Package,
  },
  QUIZ: {
    key: 'QUIZ',
    label: 'Questionário',
    hint: 'Responda ao questionário',
    color: '#D97706',
    Icon: HelpCircle,
  },
  LIVE: {
    key: 'LIVE',
    label: 'Aula ao vivo',
    hint: 'Entre na sessão',
    color: '#E11D48',
    Icon: Radio,
  },
};

/** Ícone pequeno do tipo da aula (PDF, texto, áudio, vídeo, PPTX…) para listas. */
export function LessonTypeIcon({ type }: { type: string }) {
  const { Icon, label } = FORMATS[type] ?? FORMATS.PDF;
  return (
    <span title={label} className="flex shrink-0">
      <Icon size={14} strokeWidth={1.75} />
    </span>
  );
}

/** Formatos presentes na aula, o principal (type) primeiro. */
export function lessonFormats(lesson: LessonProgress): Format[] {
  const keys: string[] = [lesson.type];
  if (lesson.textContent?.trim() && !keys.includes('TEXT')) keys.push('TEXT');
  const hasPdf = !!lesson.hasFile || /^https?:/i.test(lesson.contentUrl ?? '');
  if (lesson.type === 'TEXT' && hasPdf) keys.push('PDF');
  if (lesson.quizId && !keys.includes('QUIZ')) keys.push('QUIZ');
  return keys.map((k) => FORMATS[k] ?? FORMATS.PDF);
}

/** Formatos que usam o cartão de material (como o PDF); o leitor fica abaixo. */
/** Formatos que mostram/ocultam o leitor ao clicar. */
export const READER_FORMATS = ['TEXT', 'PDF', 'AUDIO', 'VIDEO', 'SLIDE'];

const CARD_TEXT: Record<
  string,
  { action: string; hide: string; description: string }
> = {
  TEXT: {
    action: 'Ler texto',
    hide: 'Ocultar texto',
    description: 'O texto da aula abre no leitor, logo abaixo.',
  },
  PDF: {
    action: 'Ver PDF',
    hide: 'Ocultar PDF',
    description: 'O documento PDF abre no leitor, logo abaixo.',
  },
  AUDIO: {
    action: 'Ouvir áudio',
    hide: 'Ocultar áudio',
    description: 'O áudio da aula abre no leitor, logo abaixo.',
  },
  VIDEO: {
    action: 'Ver vídeo',
    hide: 'Ocultar vídeo',
    description: 'O vídeo da aula abre no leitor, logo abaixo.',
  },
  SLIDE: {
    action: 'Ver apresentação',
    hide: 'Ocultar apresentação',
    description: 'A apresentação da aula abre no leitor, logo abaixo.',
  },
};

/** Desce até ao leitor (dá um instante a que apareça, se estava oculto). */
function scrollToReader(targetId: string) {
  setTimeout(
    () =>
      document
        .getElementById(targetId)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    60,
  );
}

interface LessonMaterialsProps {
  lesson: LessonProgress;
  /** id do elemento do leitor para onde o clique faz scroll. */
  targetId: string;
  /** Leitor visível? Os cartões de texto/áudio/vídeo/PPTX alternam-no. */
  readerOpen?: boolean;
  onToggleReader?: () => void;
}

export function LessonMaterials({
  lesson,
  targetId,
  readerOpen = true,
  onToggleReader,
}: LessonMaterialsProps) {
  const formats = lessonFormats(lesson);
  const pdf = useLessonPdf(lesson);
  const pdfCard = pdf.status === 'ready' ? pdf.src : null;
  return (
    <section aria-label="Material da aula">
      <h3 className="mb-3 font-display text-xl font-extrabold text-[#0F1F3D]">
        Material da aula
      </h3>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {formats.map(({ key, label, hint, color, Icon }, i) =>
          key in CARD_TEXT ? (
            <div key={key} className="col-span-full">
              <MaterialCard
                icon={Icon}
                title={lesson.title}
                description={CARD_TEXT[key].description}
              >
                {(key === 'SLIDE' || key === 'PDF') &&
                  lesson.allowDownload &&
                  pdfCard && (
                    <a
                      href={pdfCard}
                      download={`${lesson.title}.${key === 'PDF' ? 'pdf' : 'pptx'}`}
                      className="font-body text-xs text-ink-muted underline"
                    >
                      {key === 'PDF'
                        ? 'Descarregar PDF'
                        : 'Descarregar apresentação'}
                    </a>
                  )}
                <button
                  type="button"
                  aria-expanded={readerOpen}
                  onClick={() => {
                    onToggleReader?.();
                    if (!readerOpen) scrollToReader(targetId);
                  }}
                  className={materialActionClass}
                >
                  {readerOpen ? CARD_TEXT[key].hide : CARD_TEXT[key].action}
                </button>
              </MaterialCard>
            </div>
          ) : (
            <button
              key={key}
              type="button"
              onClick={() => {
                if (!readerOpen) onToggleReader?.();
                scrollToReader(targetId);
              }}
              className={`flex flex-col gap-3 rounded-panel border bg-surface p-4 text-left shadow-[0_4px_14px_rgba(15,31,61,0.06)] transition-colors hover:bg-brand-soft ${
                i === 0 ? 'border-[#0F1F3D]' : 'border-brand-line'
              }`}
            >
              <span
                className="flex h-11 w-11 items-center justify-center rounded-card text-white"
                style={{ background: color }}
              >
                <Icon size={22} strokeWidth={1.75} />
              </span>
              <span className="font-body text-base font-extrabold text-[#0F1F3D]">
                {label}
              </span>
              <span className="flex items-center justify-between gap-2 text-xs text-brand-muted">
                {hint}
                <ArrowRight size={14} strokeWidth={1.75} className="shrink-0" />
              </span>
            </button>
          ),
        )}
      </div>
    </section>
  );
}
