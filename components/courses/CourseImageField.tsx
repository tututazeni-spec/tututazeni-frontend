// components/courses/CourseImageField.tsx
// Campo opcional de imagem do curso, partilhado por CreateCourseModal e
// EditCourseModal. Redimensiona no browser (lib/courseImage) e guarda o
// resultado (data URL JPEG) no estado do formulário do pai via onChange.
// Padrão espelhado de components/ui/AvatarUploader.tsx.

'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { Eye, ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/providers/ToastProvider';
import {
  resizeCourseImageToDataUrl,
  readFileAsDataUrlPublic,
  downscaleOriginalToDataUrl,
  MAX_UPLOAD_BYTES,
} from '@/lib/courseImage';
import {
  CourseImageAdjustModal,
  type CoursePreviewData,
} from './CourseImageAdjustModal';

interface CourseImageFieldProps {
  /** data URL da imagem actual, ou null/'' se não houver. */
  value: string | null;
  onChange: (dataUrl: string | null) => void;
  /** Texto alternativo da pré-visualização (omisso: imagem do curso). */
  alt?: string;
  /**
   * Activa a ferramenta de ajuste (arrastar/zoom) e o olho de pré-visualização
   * no cartão do curso. Só para o formulário de curso; sem isto o campo mantém
   * o recorte automático 16:9 usado pelos restantes módulos.
   */
  adjustable?: boolean;
  /** Dados do curso mostrados no cartão de pré-visualização. */
  preview?: CoursePreviewData;
  /** Imagem original (inteira) já guardada no curso, se existir. */
  originalValue?: string | null;
  /** Chamado com a imagem original (reduzida) ao escolher um ficheiro, ou null ao remover. */
  onOriginalChange?: (dataUrl: string | null) => void;
}

export function CourseImageField({
  value,
  onChange,
  alt = 'Pré-visualização da imagem do curso',
  adjustable = false,
  preview,
  originalValue,
  onOriginalChange,
}: CourseImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const notify = useToast();
  const [processing, setProcessing] = useState(false);
  // Imagem em ajuste: o original acabado de escolher, ou a imagem actual (olho).
  const [adjustSrc, setAdjustSrc] = useState<string | null>(null);
  // Ficheiro original escolhido nesta sessão: o ajuste parte sempre dele (imagem
  // inteira), nunca do recorte já guardado.
  const [originalSrc, setOriginalSrc] = useState<string | null>(null);

  async function onFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite re-seleccionar o mesmo ficheiro depois
    if (!file) return;

    if (file.size > MAX_UPLOAD_BYTES) {
      notify({
        title: 'Imagem demasiado grande (máx. 8 MB)',
        intent: 'danger',
      });
      return;
    }

    setProcessing(true);
    try {
      if (adjustable) {
        const dataUrl = await downscaleOriginalToDataUrl(
          await readFileAsDataUrlPublic(file),
        );
        setOriginalSrc(dataUrl);
        onOriginalChange?.(dataUrl);
        setAdjustSrc(dataUrl);
        return;
      }
      onChange(await resizeCourseImageToDataUrl(file));
    } catch (err) {
      const tooLarge =
        err instanceof Error && err.message === 'IMAGE_TOO_LARGE';
      notify({
        title: tooLarge
          ? 'Não foi possível comprimir a imagem o suficiente — tenta outra'
          : 'Não foi possível processar a imagem',
        intent: 'danger',
      });
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="flex items-start gap-4">
      <div className="relative aspect-video w-40 flex-shrink-0 overflow-hidden rounded-card bg-surface-sunken">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            loading="lazy"
            decoding="async"
            src={value}
            alt={alt}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-ink-faint">
            <ImageIcon size={28} strokeWidth={1.5} />
          </div>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={onFileChange}
        />
        <Button
          type="button"
          intent="secondary"
          size="sm"
          loading={processing}
          onClick={() => inputRef.current?.click()}
        >
          {value ? 'Alterar imagem' : 'Carregar imagem'}
        </Button>
        {adjustable && value && (
          <Button
            type="button"
            intent="secondary"
            size="sm"
            disabled={processing}
            onClick={() => setAdjustSrc(originalSrc ?? originalValue ?? value)}
          >
            <Eye size={14} strokeWidth={1.75} className="mr-1.5" />
            Pré-visualizar e ajustar
          </Button>
        )}
        {value && (
          <Button
            type="button"
            intent="ghost"
            size="sm"
            disabled={processing}
            onClick={() => {
              setOriginalSrc(null);
              onOriginalChange?.(null);
              onChange(null);
            }}
          >
            Remover imagem
          </Button>
        )}
        <p className="text-xs text-ink-faint">Opcional · PNG, JPEG ou WebP</p>
      </div>
      {adjustable && adjustSrc && (
        <CourseImageAdjustModal
          open
          src={adjustSrc}
          preview={preview}
          onSourceChange={(dataUrl) => {
            downscaleOriginalToDataUrl(dataUrl)
              .then((small) => {
                setOriginalSrc(small);
                onOriginalChange?.(small);
              })
              .catch(() => undefined);
          }}
          onApply={(dataUrl) => {
            onChange(dataUrl);
            setAdjustSrc(null);
          }}
          onClose={() => setAdjustSrc(null)}
        />
      )}
    </div>
  );
}
