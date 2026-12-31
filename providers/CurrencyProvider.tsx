// providers/CurrencyProvider.tsx
// Lê a moeda da plataforma e aplica-a aos formatadores de lib/format. Só nas
// páginas autenticadas (em páginas públicas o 401 faria logout em ciclo).
'use client';

import { Fragment } from 'react';
import { useApiQuery } from '@/hooks/useApiQuery';
import { AlertCard } from '@/components/ui/AlertCard';
import {
  displayConversion,
  formatIsoDay,
  platformCurrency,
  setDisplayConversion,
  setPlatformCurrency,
  type DisplayConversion,
} from '@/lib/format';
import { queryKeys } from '@/lib/queryKeys';

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const { data } = useApiQuery<{
    defaultCurrency?: string | null;
    conversion?: DisplayConversion | null;
  }>(queryKeys.settings.branding(), '/settings/branding', {
    staleTime: 60_000,
  });
  if (data) {
    setPlatformCurrency(data.defaultCurrency);
    setDisplayConversion(data.conversion);
  }
  const active = displayConversion();
  // A key remonta os ecrãs quando a moeda ou a taxa mudam.
  const key = `${platformCurrency()}:${active?.currency}:${active?.rate}`;
  return (
    <Fragment key={key}>
      {active && (
        <AlertCard
          compact
          variant="info"
          title={`Valores mostrados em ${active.currency}`}
          message={`Convertidos de ${active.base} à taxa de ${formatIsoDay(active.rateDate)}. Recibos, propostas e campos de edição não são convertidos.`}
          className="mx-4 mt-3"
        />
      )}
      {children}
    </Fragment>
  );
}
