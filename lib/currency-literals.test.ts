// lib/currency-literals.test.ts
// Guarda: a sigla da moeda vem de platformCurrency(), nunca escrita à mão.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const ROOT = path.resolve(__dirname, '..');
// Listas de moedas para escolher e textos de ajuda onde o código é o assunto.
const ALLOWED = [
  'components/administracao/CompaniesTab.tsx',
  'components/administracao/i18n.dict.ts',
  'components/recruitment/vacancyOptions.ts',
  'components/roi-impact/currencies.ts',
  // Reconhecem a sigla em texto vindo do backend.
  'components/roi-impact/utils.ts',
  // Saem na tarefa 4 (omissão de moeda dos registos).
  'components/recruitment/VacancyFormModal.tsx',
  'components/workforce-planning/HrBudgetTab.tsx',
];

function sources(dir: string): string[] {
  return readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(
    (e) => {
      const rel = `${dir}/${e.name}`;
      if (e.isDirectory()) return sources(rel);
      return /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [rel] : [];
    },
  );
}

describe('siglas de moeda', () => {
  test('nenhum ecrã escreve AOA ou Kz à mão', () => {
    const found = [...sources('components'), ...sources('app')]
      .filter((f) => !ALLOWED.includes(f))
      .flatMap((f) =>
        readFileSync(path.join(ROOT, f), 'utf8')
          .split('\n')
          .map((line, i) => ({ line, at: `${f}:${i + 1}` }))
          .filter(({ line }) => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(line))
          .filter(({ line }) => /\b(AOA|Kz)\b/.test(line))
          .map(({ at }) => at),
      );
    expect(found).toEqual([]);
  });
});
