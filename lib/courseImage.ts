// frontend/lib/courseImage.ts
// Processamento da imagem do curso no browser: cover-crop 16:9 +
// redimensionamento para 1280×720 via <canvas>, devolvido como data URL JPEG.
// Sem dependências — o backend guarda a string tal e qual em
// Course.thumbnailUrl. Irmão de lib/image.ts (avatar), mas 16:9 em vez de
// quadrado porque a imagem é sempre mostrada em `aspect-video object-cover`
// (CourseCard, MyEnrollmentsView, CourseDetailView).

/** Tem de ser ≤ ao @MaxLength(700_000) de CreateCourseDto.thumbnailUrl no backend. */
export const MAX_COURSE_IMAGE_DATA_URL_LEN = 700_000;

/** Rejeição rápida antes de sequer descodificar o ficheiro. */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

// 1280×720 = 2x a largura típica de um card (~600 px) para ecrãs retina.
const TARGET_W = 1280;
const TARGET_H = 720;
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

  // Tenta a melhor qualidade primeiro e só degrada (qualidade, depois
  // resolução) se o data URL exceder o tecto do backend.
  const steps: Array<[number, number, number]> = [
    [TARGET_W, TARGET_H, 0.88],
    [TARGET_W, TARGET_H, 0.8],
    [960, 540, 0.8],
    [640, 360, 0.75],
  ];
  let out = '';
  for (const [w, h, q] of steps) {
    out = draw(img, w, h, q);
    if (out.length <= MAX_COURSE_IMAGE_DATA_URL_LEN) return out;
  }
  throw new Error('IMAGE_TOO_LARGE');
}

// ── Ajuste manual para a faixa de imagem do cartão de curso ──────────────
// O cartão mostra a imagem numa faixa vertical (≈36 % da largura × 440 px);
// `CARD_IMAGE_RATIO` é o rácio largura/altura dessa faixa.

export const CARD_IMAGE_RATIO = 0.45;
/** Rácio do painel inclinado da imagem no cartão que abre com o curso. */
export const DETAIL_IMAGE_RATIO = 1.35;
const CARD_OUT_W = 640;

export interface CropAdjust {
  /** 1 = a imagem preenche a faixa (cover); >1 aproxima. */
  zoom: number;
  /** Posição do recorte, 0–1, no espaço livre horizontal / vertical. */
  x: number;
  y: number;
}

export const DEFAULT_ADJUST: CropAdjust = { zoom: 1, x: 0.5, y: 0.5 };

/**
 * Zoom mínimo: a imagem inteira cabe no quadro (sobram margens). A ferramenta
 * começa aqui, para o utilizador ir aproximando em vez de começar já cortado.
 */
export function minZoomFor(w: number, h: number, ratio: number): number {
  const r = w / h;
  return Math.min(1, ratio / r, r / ratio);
}

/** Área de origem (px) do recorte; pode exceder a imagem quando zoom < 1. */
export function computeAdjustedCrop(
  w: number,
  h: number,
  { zoom, x, y }: CropAdjust,
  ratio = CARD_IMAGE_RATIO,
): { sx: number; sy: number; sw: number; sh: number } {
  const z = Math.max(0.1, zoom);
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

/**
 * Desenha o recorte ajustado e devolve JPEG ≤ MAX_COURSE_IMAGE_DATA_URL_LEN.
 * `previewWidth` gera uma versão leve (sem limite de tamanho) para o ecrã de ajuste.
 */
export function renderAdjustedCard(
  img: HTMLImageElement,
  adjust: CropAdjust,
  ratio = CARD_IMAGE_RATIO,
  previewWidth?: number,
): string {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const { sx, sy, sw, sh } = computeAdjustedCrop(iw, ih, adjust, ratio);
  const baseW = previewWidth ?? (ratio < 1 ? CARD_OUT_W : 960);
  const attempt = (outW: number, quality: number) => {
    const outH = Math.round(outW / ratio);
    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    // Margens (zoom < 1): a própria imagem desfocada, ou azul-marinho se o
    // browser não suportar filtros no canvas.
    ctx.fillStyle = '#0F1F3D';
    ctx.fillRect(0, 0, outW, outH);
    if (sx < 0 || sy < 0 || sx + sw > iw || sy + sh > ih) {
      const bg = computeCoverCrop(iw, ih, ratio);
      try {
        ctx.filter = 'blur(18px)';
        ctx.drawImage(
          img,
          bg.sx,
          bg.sy,
          bg.sw,
          bg.sh,
          -20,
          -20,
          outW + 40,
          outH + 40,
        );
        ctx.filter = 'none';
      } catch {
        /* sem filtro: fica o fundo liso */
      }
    }
    const ix0 = Math.max(sx, 0);
    const iy0 = Math.max(sy, 0);
    const ix1 = Math.min(sx + sw, iw);
    const iy1 = Math.min(sy + sh, ih);
    const k = outW / sw;
    ctx.drawImage(
      img,
      ix0,
      iy0,
      ix1 - ix0,
      iy1 - iy0,
      (ix0 - sx) * k,
      (iy0 - sy) * k,
      (ix1 - ix0) * k,
      (iy1 - iy0) * k,
    );
    return canvas.toDataURL('image/jpeg', quality);
  };
  if (previewWidth) return attempt(baseW, 0.8);
  let out = attempt(baseW, 0.9);
  if (out.length > 550_000) out = attempt(baseW, 0.8);
  if (out.length > MAX_COURSE_IMAGE_DATA_URL_LEN) out = attempt(baseW, 0.7);
  if (out.length > MAX_COURSE_IMAGE_DATA_URL_LEN)
    out = attempt(Math.round(baseW * 0.75), 0.7);
  if (out.length > MAX_COURSE_IMAGE_DATA_URL_LEN)
    throw new Error('IMAGE_TOO_LARGE');
  return out;
}

/** Teto do original guardado no curso (≤ FILE_POLICIES.IMAGE no backend: 2 MB). */
export const MAX_ORIGINAL_DATA_URL_LEN = 2_000_000;

/**
 * Reduz a imagem original (lado maior ≤ 1600 px, JPEG) para ser guardada no
 * curso como `thumbnailOriginalUrl` — inteira, sem recorte, para o enquadramento
 * poder ser reajustado e o detalhe do curso mostrar a foto toda.
 */
export async function downscaleOriginalToDataUrl(
  dataUrl: string,
  maxSide = 1600,
): Promise<string> {
  const img = await loadImage(dataUrl);
  const scale = Math.min(
    1,
    maxSide / Math.max(img.naturalWidth, img.naturalHeight),
  );
  const attempt = (k: number, quality: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale * k));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale * k));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D indisponível');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', quality);
  };
  let out = attempt(1, 0.88);
  if (out.length > MAX_ORIGINAL_DATA_URL_LEN) out = attempt(1, 0.75);
  if (out.length > MAX_ORIGINAL_DATA_URL_LEN) out = attempt(0.7, 0.75);
  if (out.length > MAX_ORIGINAL_DATA_URL_LEN)
    throw new Error('IMAGE_TOO_LARGE');
  return out;
}
