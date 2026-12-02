// components/courses/CourseImageAdjustModal.tsx
// Ferramenta de ajuste da imagem do curso: arrastar para reposicionar, slider
// para aproximar, e pré-visualização do cartão real à direita. O resultado é
// um recorte JPEG já no rácio da faixa de imagem do cartão (lib/courseImage),
// por isso o cartão mostra exactamente o que aqui se vê.

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Move, ZoomIn } from 'lucide-react';
import { Modal, ModalContent } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import {
  CARD_IMAGE_RATIO,
  DEFAULT_ADJUST,
  computeAdjustedCrop,
  loadImageElement,
  renderAdjustedCard,
  type CropAdjust,
} from '@/lib/courseImage';
import { CourseListCard, type CourseCardData } from './CourseListCard';

/** Dados do curso usados só na pré-visualização do cartão. */
export type CoursePreviewData = Partial<Omit<CourseCardData, 'thumbnailUrl'>>;

interface CourseImageAdjustModalProps {
  open: boolean;
  /** Imagem de origem (data URL) a ajustar. */
  src: string;
  preview?: CoursePreviewData;
  onApply: (dataUrl: string) => void;
  onClose: () => void;
}

const FRAME_W = 180;
const FRAME_H = Math.round(FRAME_W / CARD_IMAGE_RATIO);
const CARD_W = 520;
const CARD_SCALE = 0.55;

export function CourseImageAdjustModal({
  open,
  src,
  preview,
  onApply,
  onClose,
}: CourseImageAdjustModalProps) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [adjust, setAdjust] = useState<CropAdjust>(DEFAULT_ADJUST);
  const [error, setError] = useState('');
  const [livePreview, setLivePreview] = useState<string | null>(null);
  const drag = useRef<{ px: number; py: number; a: CropAdjust } | null>(null);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setAdjust(DEFAULT_ADJUST);
    setError('');
    setImg(null);
    loadImageElement(src)
      .then((el) => alive && setImg(el))
      .catch(() => alive && setError('Não foi possível abrir a imagem'));
    return () => {
      alive = false;
    };
  }, [open, src]);

  // O cartão de pré-visualização recebe o recorte real (actualizado em tempo real).
  useEffect(() => {
    if (!img) return;
    const id = requestAnimationFrame(() => {
      try {
        setLivePreview(renderAdjustedCard(img, adjust));
      } catch {
        setLivePreview(null);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [img, adjust]);

  const crop = useMemo(
    () =>
      img
        ? computeAdjustedCrop(img.naturalWidth, img.naturalHeight, adjust)
        : null,
    [img, adjust],
  );

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, a: adjust };
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current || !img || !crop) return;
    const { px, py, a } = drag.current;
    const freeX = img.naturalWidth - crop.sw;
    const freeY = img.naturalHeight - crop.sh;
    // 1 px do quadro = sw/FRAME_W px da imagem; arrastar para a direita
    // mostra mais da esquerda (x diminui).
    const dx = ((e.clientX - px) * (crop.sw / FRAME_W)) / (freeX || 1);
    const dy = ((e.clientY - py) * (crop.sh / FRAME_H)) / (freeY || 1);
    setAdjust({
      ...a,
      x: freeX > 0 ? Math.min(1, Math.max(0, a.x - dx)) : a.x,
      y: freeY > 0 ? Math.min(1, Math.max(0, a.y - dy)) : a.y,
    });
  }

  function endDrag() {
    drag.current = null;
  }

  function apply() {
    if (!img) return;
    try {
      onApply(renderAdjustedCard(img, adjust));
    } catch {
      setError(
        'Não foi possível comprimir a imagem o suficiente — tenta outra',
      );
    }
  }

  // Posição da imagem dentro do quadro de ajuste (mesma matemática do recorte).
  const imgStyle =
    img && crop
      ? {
          width: img.naturalWidth * (FRAME_W / crop.sw),
          height: img.naturalHeight * (FRAME_H / crop.sh),
          left: -crop.sx * (FRAME_W / crop.sw),
          top: -crop.sy * (FRAME_H / crop.sh),
        }
      : undefined;

  return (
    <Modal open={open} onOpenChange={(o) => !o && onClose()}>
      <ModalContent
        title="Ajustar imagem do curso"
        description="Arraste a imagem para a reposicionar e use o zoom para aproximar. O cartão à direita mostra o resultado."
        className="max-w-3xl"
      >
        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-start sm:justify-center">
          <div className="flex flex-col items-center gap-3">
            <div
              role="img"
              aria-label="Área de ajuste da imagem — arraste para reposicionar"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className="relative cursor-grab touch-none select-none overflow-hidden rounded-card bg-surface-sunken active:cursor-grabbing"
              style={{ width: FRAME_W, height: FRAME_H }}
            >
              {imgStyle && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={src}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute max-w-none"
                  style={imgStyle}
                />
              )}
            </div>
            <p className="flex items-center gap-1.5 text-xs text-ink-faint">
              <Move size={12} /> Arraste para reposicionar
            </p>
            <label className="flex w-full items-center gap-2 text-xs text-ink-muted">
              <ZoomIn size={14} className="shrink-0" />
              <input
                type="range"
                min={1}
                max={3}
                step={0.05}
                value={adjust.zoom}
                aria-label="Zoom da imagem"
                onChange={(e) =>
                  setAdjust((a) => ({ ...a, zoom: Number(e.target.value) }))
                }
                className="w-full"
              />
            </label>
          </div>

          <div
            className="shrink-0 overflow-hidden"
            style={{ width: CARD_W * CARD_SCALE, height: 440 * CARD_SCALE }}
            aria-label="Pré-visualização do cartão"
          >
            <div
              className="pointer-events-none origin-top-left"
              style={{ width: CARD_W, transform: `scale(${CARD_SCALE})` }}
            >
              <CourseListCard
                courseId={0}
                course={{
                  title: preview?.title || 'Título do curso',
                  category: null,
                  workloadHours: null,
                  ...preview,
                  thumbnailUrl: livePreview,
                }}
                onSelect={() => {}}
              />
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" intent="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="button" onClick={apply} disabled={!img}>
            Aplicar
          </Button>
        </div>
      </ModalContent>
    </Modal>
  );
}
