// components/workforce-planning/format.test.ts
import { describe, expect, it } from 'vitest';
import { compact, int, money, num, pct, periodLabel, signed } from './format';

describe('num (Decimal serializado)', () => {
  it('converte strings, números e vazios', () => {
    expect(num('1234.50')).toBe(1234.5);
    expect(num(7)).toBe(7);
    expect(num(null)).toBe(0);
    expect(num(undefined)).toBe(0);
    expect(num('')).toBe(0);
    expect(num('abc')).toBe(0);
  });
});

describe('formatação', () => {
  it('money devolve a moeda pedida', () => {
    expect(money('1500000', 'AOA')).toMatch(/1\s?500\s?000/);
    expect(money('1500000', 'AOA')).toMatch(/Kz|AOA/);
    expect(money(null)).toMatch(/0/);
  });

  it('compact abrevia valores grandes', () => {
    expect(compact('1500000')).toBe('1,5 M');
    expect(compact(2_500_000_000)).toBe('2,5 mM');
    expect(compact(340_000)).toBe('340 mil');
    expect(compact(12)).toBe('12');
  });

  it('pct, int e signed lidam com nulos', () => {
    expect(pct(12.34)).toBe('12,3 %');
    expect(pct(null)).toBe('—');
    expect(int(null)).toBe('—');
    expect(signed(5)).toBe('+5');
    expect(signed(-3)).toMatch(/-3|−3/);
    expect(signed(0)).toBe('0');
  });

  it('periodLabel traduz trimestres, meses e anos', () => {
    expect(periodLabel('2027-Q2')).toBe('T2 2027');
    expect(periodLabel('2027')).toBe('2027');
    expect(periodLabel('2027-03')).toBe('mar 2027');
    expect(periodLabel('2027-12')).toBe('dez 2027');
  });
});
