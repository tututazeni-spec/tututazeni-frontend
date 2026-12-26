// components/administracao/i18n.ts
// i18n (PT/EN/FR) do módulo 20. O texto em português é a chave: `t('Guardar')` devolve o próprio
// texto em PT e, em EN/FR, a tradução de `i18n.dict.ts` (se faltar, cai para PT — nunca fica em branco).
// O idioma vive no navegador (localStorage); a página subscreve com useAdmLocale() e remonta a árvore
// quando muda, por isso os subcomponentes importam `t` sem precisar de hooks.
// Parâmetros: `t('{n} dias', { n: 3 })`.

import { useCallback, useSyncExternalStore } from 'react';
import { ADM_DICT } from './i18n.dict';

export type AdmLocale = 'pt' | 'en' | 'fr';
export const ADM_LOCALES: readonly AdmLocale[] = ['pt', 'en', 'fr'];

const STORAGE_KEY = 'adm.locale';
let current: AdmLocale = 'pt';
let loaded = false;
const listeners = new Set<() => void>();

function isLocale(v: unknown): v is AdmLocale {
  return v === 'pt' || v === 'en' || v === 'fr';
}

function emit(): void {
  listeners.forEach((l) => l());
}

/** Só depois da hidratação (dentro de subscribe) para não divergir do HTML do servidor. */
function loadStored(): void {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    if (isLocale(v) && v !== current) {
      current = v;
      emit();
    }
  } catch {
    /* armazenamento indisponível: fica PT */
  }
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  loadStored();
  return () => {
    listeners.delete(cb);
  };
}

export function setAdmLocale(next: AdmLocale): void {
  if (next === current) return;
  current = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* ignorar */
  }
  emit();
}

export function getAdmLocale(): AdmLocale {
  return current;
}

export function useAdmLocale(): [AdmLocale, (l: AdmLocale) => void] {
  const locale = useSyncExternalStore(
    subscribe,
    () => current,
    () => 'pt' as AdmLocale,
  );
  const set = useCallback((l: AdmLocale) => setAdmLocale(l), []);
  return [locale, set];
}

export type TParams = Record<string, string | number>;

function interpolate(text: string, params?: TParams): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in params ? String(params[k]) : m,
  );
}

/** Traduz um texto escrito em português para o idioma atual do módulo. */
export function t(pt: string, params?: TParams): string {
  if (current === 'pt') return interpolate(pt, params);
  const entry = ADM_DICT[pt];
  return interpolate(entry?.[current] ?? pt, params);
}

/** Traduz pelo idioma dado (útil em testes e fora de React). */
export function translateTo(
  locale: AdmLocale,
  pt: string,
  params?: TParams,
): string {
  if (locale === 'pt') return interpolate(pt, params);
  return interpolate(ADM_DICT[pt]?.[locale] ?? pt, params);
}
