// Garante que o módulo 20 não deixa texto sem tradução: cada t('…') tem entrada EN e FR,
// com os mesmos {parâmetros}, e o dicionário não guarda chaves órfãs.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ADM_DICT } from './i18n.dict';
import { translateTo } from './i18n';

const DIR = __dirname;

function usedKeys(): Set<string> {
  const keys = new Set<string>();
  const files = readdirSync(DIR).filter(
    (f) => /\.tsx?$/.test(f) && !/test|i18n/.test(f),
  );
  for (const f of files) {
    const src = readFileSync(join(DIR, f), 'utf8');
    for (const m of src.matchAll(/\bt\(\s*'((?:[^'\\\n]|\\.)*)'/g)) {
      keys.add(m[1].replace(/\\'/g, "'").replace(/\\\\/g, '\\'));
    }
  }
  // Rótulos de constants.ts passam por t() em runtime (mapas `translated({...})` e TABS).
  const consts = readFileSync(join(DIR, 'constants.ts'), 'utf8');
  for (const m of consts.matchAll(/^\s+(?:[A-Z_]+|label): '([^']+)',?$/gm)) {
    keys.add(m[1]);
  }
  return keys;
}

const params = (s: string) =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const NOT_TRANSLATED = new Set(['Português', 'English', 'Français']);

describe('i18n do módulo Administração', () => {
  it('todo o t(…) usado tem tradução EN e FR', () => {
    const missing = [...usedKeys()].filter(
      (k) => !NOT_TRANSLATED.has(k) && /[A-Za-zÀ-ú]{2}/.test(k) && !ADM_DICT[k],
    );
    // Chaves técnicas (enums de estado como 'danger') não são texto de UI.
    const ui = missing.filter((k) => !/^(danger|success|warning)$/.test(k));
    expect(ui).toEqual([]);
  });

  it('as traduções mantêm os mesmos {parâmetros} e não estão vazias', () => {
    for (const [pt, tr] of Object.entries(ADM_DICT)) {
      expect(tr.en.trim(), pt).not.toBe('');
      expect(tr.fr.trim(), pt).not.toBe('');
      expect(params(tr.en), `EN: ${pt}`).toEqual(params(pt));
      expect(params(tr.fr), `FR: ${pt}`).toEqual(params(pt));
    }
  });

  it('não há chaves órfãs no dicionário', () => {
    const used = usedKeys();
    used.add('Idioma');
    const orphans = Object.keys(ADM_DICT).filter((k) => !used.has(k));
    // Chaves usadas só em page.tsx (fora da pasta) são toleradas.
    const tolerated = new Set([
      'Administração da Plataforma',
      'Resumo',
      'Empresas, estrutura, parâmetros, formulários, modelos, dados e versões',
      'Sem acesso à Administração',
      'O seu perfil não tem permissão para este módulo.',
    ]);
    expect(orphans.filter((k) => !tolerated.has(k))).toEqual([]);
  });

  it('translateTo substitui parâmetros e cai para PT se faltar', () => {
    expect(translateTo('en', 'Empresa — {code}', { code: 'ACME' })).toBe(
      'Company — ACME',
    );
    expect(translateTo('fr', 'Guardar')).toBe('Enregistrer');
    expect(translateTo('en', 'Texto inexistente')).toBe('Texto inexistente');
    expect(translateTo('pt', 'Secção {n}', { n: 2 })).toBe('Secção 2');
  });
});
