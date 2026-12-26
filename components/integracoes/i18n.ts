// components/integracoes/i18n.ts
// i18n (PT/EN/FR) do módulo 19. O texto em português é a chave: `t('Guardar')` devolve o próprio texto
// em PT e, em EN/FR, a tradução de `i18n.dict.ts` (se faltar, cai para PT). O idioma é o mesmo do
// módulo 20 (store partilhado, chave `adm.locale`), por isso quem escolhe EN numa página mantém-no na outra.
import {
  ADM_LOCALES,
  getAdmLocale,
  useAdmLocale,
  type AdmLocale,
  type TParams,
} from '@/components/administracao/i18n';
import { INT_DICT } from './i18n.dict';

export { ADM_LOCALES, useAdmLocale };
export type { AdmLocale };

function interpolate(text: string, params?: TParams): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in params ? String(params[k]) : m,
  );
}

export function translateTo(
  locale: AdmLocale,
  pt: string,
  params?: TParams,
): string {
  if (locale === 'pt') return interpolate(pt, params);
  return interpolate(INT_DICT[pt]?.[locale] ?? pt, params);
}

/** Traduz um texto escrito em português para o idioma atual. */
export function t(pt: string, params?: TParams): string {
  return translateTo(getAdmLocale(), pt, params);
}
