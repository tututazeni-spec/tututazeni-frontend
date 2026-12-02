// frontend/lib/courseImage.ts
// Processamento da imagem do curso no browser: cover-crop 16:9 +
// redimensionamento para 640×360 via <canvas>, devolvido como data URL JPEG.
// Sem dependências — o backend guarda a string tal e qual em
// Course.thumbnailUrl. Irmão de lib/image.ts (avatar), mas 16:9 em vez de
// quadrado porque a imagem é sempre mostrada em `aspect-video object-cover`
// (CourseCard, MyEnrollmentsView, CourseDetailView).

/** Tem de ser ≤ ao @MaxLength(700_000) de CreateCourseDto.thumbnailUrl no backend. */
export const MAX_COURSE_IMAGE_DATA_URL_LEN = 700_000;

/** Rejeição rápida antes de sequer descodificar o ficheiro. */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

const TARGET_W = 640;
const TARGET_H = 360;
const TARGET_RATIO = TARGET_W / TARGET_H;

/**
 * Área de origem a desenhar para preencher (cover) um alvo com rácio
 * `targetRatio`, centrada. Recorta as laterais numa imagem larga, o
 * topo/fundo numa imagem alta.
 */
export function computeCoverCrop(
  w: number,
  h: number,
  targetRatio = TARGET_RATIO,
): { sx: number; sy: number; sw: number; sh: number } {
  const sourceRatio = w / h;
  if (sourceRatio > targetRatio) {
    const sw = Math.round(h * targetRatio);
    return { sx: Math.floor((w - sw) / 2), sy: 0, sw, sh: h };
  }
  const sh = Math.round(w / targetRatio);
  return { sx: 0, sy: Math.floor((h - sh) / 2), sw: w, sh };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error('Não foi possível ler o ficheiro'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Ficheiro de imagem inválido'));
    img.src = src;
  });
}

function draw(
  img: HTMLImageElement,
  outW: number,
  outH: number,
  quality: number,
): string {
  const { sx, sy, sw, sh } = computeCoverCrop(
    img.naturalWidth,
    img.naturalHeight,
  );
  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
  return canvas.toDataURL('image/jpeg', quality);
}

export async function resizeCourseImageToDataUrl(file: File): Promise<string> {
  const img = await loadImage(await readFileAsDataUrl(file));

  let out = draw(img, TARGET_W, TARGET_H, 0.85);
  if (out.length > 400_000) out = draw(img, TARGET_W, TARGET_H, 0.7);
  if (out.length > 550_000) out = draw(img, 480, 270, 0.7);
  if (out.length > MAX_COURSE_IMAGE_DATA_URL_LEN)
    throw new Error('IMAGE_TOO_LARGE');
  return out;
}

// ── Ajuste manual para a faixa de imagem do cartão de curso ──────────────
// O cartão mostra a imagem numa faixa vertical (≈36 % da largura × 440 px);
// `CARD_IMAGE_RATIO` é o rácio largura/altura dessa faixa.

export const CARD_IMAGE_RATIO = 0.45;
const CARD_OUT_W = 360;
const CARD_OUT_H = Math.round(CARD_OUT_W / CARD_IMAGE_RATIO);

export interface CropAdjust {
  /** 1 = a imagem preenche a faixa (cover); >1 aproxima. */
  zoom: number;
  /** Posição do recorte, 0–1, no espaço livre horizontal / vertical. */
  x: number;
  y: number;
}

export const DEFAULT_ADJUST: CropAdjust = { zoom: 1, x: 0.5, y: 0.5 };

/** Área de origem (px) a desenhar para o ajuste pedido. */
export function computeAdjustedCrop(
  w: number,
  h: number,
  { zoom, x, y }: CropAdjust,
  ratio = CARD_IMAGE_RATIO,
): { sx: number; sy: number; sw: number; sh: number } {
  const z = Math.max(1, zoom);
  let sw: number;
  let sh: number;
  if (w / h > ratio) {
    sh = h / z;
    sw = sh * ratio;
  } else {
    sw = w / z;
    sh = sw / ratio;
  }
  const cx = Math.min(1, Math.max(0, x));
  const cy = Math.min(1, Math.max(0, y));
  return { sx: (w - sw) * cx, sy: (h - sh) * cy, sw, sh };
}

export function readFileAsDataUrlPublic(file: File): Promise<string> {
  return readFileAsDataUrl(file);
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return loadImage(src);
}

/** Desenha o recorte ajustado e devolve JPEG ≤ MAX_COURSE_IMAGE_DATA_URL_LEN. */
export function renderAdjustedCard(
  img: HTMLImageElement,
  adjust: CropAdjust,
): string {
  const { sx, sy, sw, sh } = computeAdjustedCrop(
    img.naturalWidth,
    img.naturalHeight,
    adjust,
  );
  const attempt = (outW: number, outH: number, quality: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    return canvas.toDataURL('image/jpeg', quality);
  };
  let out = attempt(CARD_OUT_W, CARD_OUT_H, 0.85);
  if (out.length > 550_000) out = attempt(CARD_OUT_W, CARD_OUT_H, 0.7);
  if (out.length > MAX_COURSE_IMAGE_DATA_URL_LEN)
    out = attempt(270, Math.round(270 / CARD_IMAGE_RATIO), 0.7);
  if (out.length > MAX_COURSE_IMAGE_DATA_URL_LEN)
    throw new Error('IMAGE_TOO_LARGE');
  return out;
}
