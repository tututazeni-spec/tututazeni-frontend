import { describe, expect, test, beforeEach } from 'vitest';
import {
  firstName,
  greetingFor,
  hasSeenWelcomeToday,
  markWelcomeSeen,
  safeNext,
} from './welcome';

describe('welcome', () => {
  beforeEach(() => window.localStorage.clear());

  test('só mostra uma vez por dia e por utilizador', () => {
    const d1 = new Date(2026, 11, 8, 9);
    expect(hasSeenWelcomeToday(7, d1)).toBe(false);
    markWelcomeSeen(7, d1);
    expect(hasSeenWelcomeToday(7, new Date(2026, 11, 8, 18))).toBe(true);
    expect(hasSeenWelcomeToday(8, d1)).toBe(false);
    expect(hasSeenWelcomeToday(7, new Date(2026, 11, 9, 8))).toBe(false);
  });

  test('saudação conforme a hora', () => {
    expect(greetingFor(new Date(2026, 0, 1, 8))).toBe('Bom dia!');
    expect(greetingFor(new Date(2026, 0, 1, 15))).toBe('Boa tarde!');
    expect(greetingFor(new Date(2026, 0, 1, 22))).toBe('Boa noite!');
  });

  test('primeiro nome', () => {
    expect(firstName('  Ricardo Silva Santos ')).toBe('Ricardo');
    expect(firstName(undefined)).toBe('');
  });

  test('safeNext recusa destinos externos', () => {
    expect(safeNext('/courses')).toBe('/courses');
    expect(safeNext('//evil.com')).toBe('/dashboard');
    expect(safeNext('https://evil.com')).toBe('/dashboard');
    expect(safeNext(null)).toBe('/dashboard');
  });
});
