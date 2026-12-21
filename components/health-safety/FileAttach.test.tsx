import { describe, expect, it } from 'vitest';
import { shrinkImage } from './FileAttach';

describe('shrinkImage', () => {
  it('deixa passar PDF e imagens pequenas sem as tocar', async () => {
    const pdf = new File(['x'.repeat(10)], 'a.pdf', {
      type: 'application/pdf',
    });
    expect(await shrinkImage(pdf)).toBe(pdf);
    const small = new File(['x'.repeat(1000)], 'a.jpg', { type: 'image/jpeg' });
    expect(await shrinkImage(small)).toBe(small);
  });

  it('PDF grande não é comprimido (o limite aplica-se depois)', async () => {
    const big = new File([new Uint8Array(5 * 1024 * 1024)], 'grande.pdf', {
      type: 'application/pdf',
    });
    expect(await shrinkImage(big)).toBe(big);
  });
});
