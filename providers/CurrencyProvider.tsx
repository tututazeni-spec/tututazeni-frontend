// providers/CurrencyProvider.tsx
// Lê a moeda da plataforma e aplica-a aos formatadores de lib/format. Só nas
// páginas autenticadas (em páginas públicas o 401 faria logout em ciclo).
'use client';

import { Fragment } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { platformCurrency, setPlatformCurrency } from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const { data } = useApiQuery<{ defaultCurrency?: string | null }>(
    queryKeys.settings.branding(),
    '/settings/branding',
    { staleTime: 60_000 },
  );
  if (data) setPlatformCurrency(data.defaultCurrency);
  // A key remonta os ecrãs quando a moeda muda, para nada ficar com a sigla antiga.
  return <Fragment key={platformCurrency()}>{children}</Fragment>;
}
