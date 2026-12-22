// hooks/useLocale.ts
// Idioma atual (lido do atributo lang do <html>, que o servidor já emitiu) e
// função para o mudar. Mesmo mecanismo do useTheme.
'use client';

import { useCallback, useSyncExternalStore } from 'react';
import {
  applyLocale,
  currentLocale,
  DEFAULT_LOCALE,
  translate,
  type Locale,
} from '@/lib/locale';

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['lang'],
  });
  return () => observer.disconnect();
}

export function useLocale(): {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (text: string) => string;
} {
  const locale = useSyncExternalStore(
    subscribe,
    currentLocale,
    () => DEFAULT_LOCALE,
  );
  const setLocale = useCallback((l: Locale) => applyLocale(l), []);
  const t = useCallback((text: string) => translate(locale, text), [locale]);
  return { locale, setLocale, t };
}
