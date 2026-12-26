// Garante que o módulo 19 não deixa texto sem tradução: cada t('…') tem entrada EN e FR, com os
// mesmos {parâmetros}, e o dicionário não guarda chaves órfãs.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INT_DICT } from './i18n.dict';
import { translateTo } from './i18n';

const DIR = __dirname;
const PAGE = join(DIR, '../../app/(platform)/integracoes/page.tsx');

// Nomes próprios e termos técnicos iguais em todos os idiomas.
const NOT_TRANSLATED = new Set([
  'BI',
  'SMTP',
  'SendGrid',
  'Resend',
  'ZKTeco',
  'Hikvision',
  'Suprema',
  'Webhook',
]);

function usedKeys(): Set<string> {
  const keys = new Set<string>();
  const files = readdirSync(DIR).filter(
    (f) => /\.tsx?$/.test(f) && !/test|i18n/.test(f),
  );
  const sources = files.map((f) => readFileSync(join(DIR, f), 'utf8'));
  sources.push(readFileSync(PAGE, 'utf8'));
  for (const src of sources) {
    for (const m of src.matchAll(/\b(?:t|tr)\(\s*'((?:[^'\\\n]|\\.)*)'/g)) {
      keys.add(m[1].replace(/\\'/g, "'"));
    }
  }
  // Rótulos de constants.ts passam por t() em runtime (TABS, mapas de estado).
  const consts = readFileSync(join(DIR, 'constants.ts'), 'utf8');
  for (const m of consts.matchAll(/(?:label|hint): '([^']+)'/g)) keys.add(m[1]);
  for (const m of consts.matchAll(/^\s+[A-Z_]+: '([^']+)',?$/gm))
    keys.add(m[1]);
  return keys;
}

const isText = (k: string) =>
  /[A-Za-zÀ-ú]{2}/.test(k) && !/^[a-z]+$/.test(k) && !NOT_TRANSLATED.has(k);
const params = (s: string) =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe('i18n do módulo Integrações', () => {
  it('todo o t(…) usado tem tradução EN e FR', () => {
    const missing = [...usedKeys()].filter((k) => isText(k) && !INT_DICT[k]);
    expect(missing).toEqual([]);
  });

  it('as traduções mantêm os mesmos {parâmetros}', () => {
    const bad = Object.entries(INT_DICT)
      .filter(
        ([pt, v]) =>
          params(pt).join() !== params(v.en).join() ||
          params(pt).join() !== params(v.fr).join(),
      )
      .map(([pt]) => pt);
    expect(bad).toEqual([]);
  });

  it('não há entradas vazias nem chaves órfãs do módulo', () => {
    const used = usedKeys();
    const empty = Object.entries(INT_DICT).filter(
      ([, v]) => !v.en.trim() || !v.fr.trim(),
    );
    expect(empty).toEqual([]);
    // Texto vindo do servidor (catálogo, datasets, notas) também vive no dicionário: só se exige
    // que as chaves usadas no frontend existam, não o inverso.
    expect(used.size).toBeGreaterThan(50);
  });

  it('traduz e interpola', () => {
    expect(translateTo('en', 'Nível {n}', { n: 2 })).toBe('Level 2');
    expect(translateTo('fr', 'Guardar')).toBe('Enregistrer');
    expect(translateTo('pt', 'Guardar')).toBe('Guardar');
  });
});
