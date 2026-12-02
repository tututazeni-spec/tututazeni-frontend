import { describe, expect, test } from 'vitest';
import { CARD_IMAGE_RATIO, computeAdjustedCrop } from './courseImage';

describe('computeAdjustedCrop', () => {
  test('imagem larga, zoom 1, centrada — recorta as laterais no rácio da faixa', () => {
    const c = computeAdjustedCrop(1600, 900, { zoom: 1, x: 0.5, y: 0.5 });
    expect(c.sh).toBe(900);
    expect(c.sw / c.sh).toBeCloseTo(CARD_IMAGE_RATIO);
    expect(c.sx).toBeCloseTo((1600 - c.sw) / 2);
  });

  test('zoom 2 reduz a área a metade; x=0 / x=1 encostam às bordas', () => {
    const a = computeAdjustedCrop(1600, 900, { zoom: 2, x: 0, y: 0 });
    expect(a.sh).toBe(450);
    expect(a.sx).toBe(0);
    const b = computeAdjustedCrop(1600, 900, { zoom: 2, x: 1, y: 1 });
    expect(b.sx + b.sw).toBeCloseTo(1600);
    expect(b.sy + b.sh).toBeCloseTo(900);
  });

  test('imagem alta — ajusta a largura inteira e valores fora de 0–1 são limitados', () => {
    const c = computeAdjustedCrop(400, 1600, { zoom: 1, x: 9, y: -3 });
    expect(c.sw).toBe(400);
    expect(c.sy).toBe(0);
  });
});
