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
  DETAIL_IMAGE_RATIO,
  DEFAULT_ADJUST,
  computeAdjustedCrop,
  loadImageElement,
  minZoomFor,
  readFileAsDataUrlPublic,
  MAX_UPLOAD_BYTES,
  renderAdjustedCard,
  type CropAdjust,
} from '@/lib/courseImage';
import { SlantedCover } from '@/components/ui/SlantedCover';
import { PALETTE } from '@/components/onboarding/TemplateCard';
import { CourseListCard, type CourseCardData } from './CourseListCard';

/** Dados do curso usados só na pré-visualização do cartão. */
export type CoursePreviewData = Partial<Omit<CourseCardData, 'thumbnailUrl'>>;

interface CourseImageAdjustModalProps {
  open: boolean;
  /** Imagem de origem (data URL) a ajustar. */
  src: string;
  preview?: CoursePreviewData;
  /** Cartão a ajustar: o da lista (faixa vertical) ou o que abre com o curso (painel inclinado). */
  target?: 'list' | 'detail';
  /** Escolhe a cor do cartão de pré-visualização. */
  courseId?: number;
  onApply: (dataUrl: string) => void;
  /** Avisa quando o utilizador escolhe outra imagem dentro da ferramenta. */
  onSourceChange?: (dataUrl: string) => void;
  onClose: () => void;
}

// A imagem começa mais pequena do que o quadro (inteira, com margem à volta);
// o slider deixa ir ainda mais abaixo e depois aproximar até 3×.
const START_FACTOR = 0.75;
const FLOOR_FACTOR = 0.4;
const CARD_W = 520;
const CARD_SCALE = 0.55;

export function CourseImageAdjustModal({
  open,
  src: initialSrc,
  preview,
  target = 'list',
  courseId = 0,
  onApply,
  onSourceChange,
  onClose,
}: CourseImageAdjustModalProps) {
  // Imagem em ajuste: a recebida, ou outra escolhida aqui dentro (imagem inteira).
  const [src, setSrc] = useState(initialSrc);
  const fileRef = useRef<HTMLInputElement>(null);
  const detail = target === 'detail';
  const RATIO = detail ? DETAIL_IMAGE_RATIO : CARD_IMAGE_RATIO;
  const FRAME_W = detail ? 260 : 180;
  const FRAME_H = Math.round(FRAME_W / RATIO);
  const palette = PALETTE[Math.abs(courseId) % PALETTE.length];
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
      .then((el) => {
        if (!alive) return;
        // Começa com a imagem inteira visível (pequena); o utilizador aproxima.
        setAdjust({
          ...DEFAULT_ADJUST,
          zoom:
            minZoomFor(el.naturalWidth, el.naturalHeight, RATIO) * START_FACTOR,
        });
        setImg(el);
      })
      .catch(() => alive && setError('Não foi possível abrir a imagem'));
    return () => {
      alive = false;
    };
  }, [open, src, RATIO]);

  // O cartão de pré-visualização recebe o recorte real (actualizado em tempo real).
  useEffect(() => {
    if (!img) return;
    const id = requestAnimationFrame(() => {
      try {
        setLivePreview(renderAdjustedCard(img, adjust, RATIO, 260));
      } catch {
        setLivePreview(null);
      }
    });
    return () => cancelAnimationFrame(id);
  }, [img, adjust, RATIO]);

  const minZoom = img
    ? minZoomFor(img.naturalWidth, img.naturalHeight, RATIO) * FLOOR_FACTOR
    : 1;

  const crop = useMemo(
    () =>
      img
        ? computeAdjustedCrop(
            img.naturalWidth,
            img.naturalHeight,
            adjust,
            RATIO,
          )
        : null,
    [img, adjust, RATIO],
  );

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      setError('Imagem demasiado grande (máx. 8 MB)');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrlPublic(file);
      setSrc(dataUrl);
      onSourceChange?.(dataUrl);
    } catch {
      setError('Não foi possível abrir a imagem');
    }
  }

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
      x: freeX !== 0 ? Math.min(1, Math.max(0, a.x - dx)) : a.x,
      y: freeY !== 0 ? Math.min(1, Math.max(0, a.y - dy)) : a.y,
    });
  }

  function endDrag() {
    drag.current = null;
  }

  function apply() {
    if (!img) return;
    try {
      onApply(renderAdjustedCard(img, adjust, RATIO));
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
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={onPickFile}
            />
            <Button
              type="button"
              intent="secondary"
              size="sm"
              onClick={() => fileRef.current?.click()}
            >
              Escolher a imagem original
            </Button>
            <label className="flex w-full items-center gap-2 text-xs text-ink-muted">
              <ZoomIn size={14} className="shrink-0" />
              <input
                type="range"
                min={minZoom}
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

          {detail ? (
            <div
              aria-label="Pré-visualização do cartão do curso"
              className="relative h-[240px] w-[420px] max-w-full shrink-0 overflow-hidden rounded-[24px] border border-brand-line bg-surface shadow-sm"
            >
              <SlantedCover
                src={livePreview}
                from={palette[0]}
                to={palette[2]}
                fallback={null}
              />
              <div className="relative max-w-[55%] space-y-2 p-5">
                <p className="font-display text-lg font-bold text-ink">
                  {preview?.title || 'Título do curso'}
                </p>
                {preview?.shortDescription && (
                  <p className="line-clamp-3 text-xs text-ink-muted">
                    {preview.shortDescription}
                  </p>
                )}
              </div>
            </div>
          ) : (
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
          )}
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
