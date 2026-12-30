// components/settings/CurrencyConversionCard.tsx
// Conversão de apresentação: a IA propõe a taxa e o administrador confirma (ou
// escreve-a à mão). Os valores gravados não mudam.

'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import { CURRENCY_ITEMS } from '@/lib/currencies';
import { formatIsoDay } from '@/lib/format';
import { useApiMutation, useApiQuery } from '@/hooks/useApiQuery';
import { useToast } from '@/providers/ToastProvider';
import { AlertCard } from '@/components/ui/AlertCard';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';

interface Source {
  title: string;
  url: string;
}
interface Suggestion {
  rate: number;
  rateDate: string;
  sources: Source[];
  deviationPct: number | null;
}
interface SavedRate {
  id: number;
  baseCurrency: string;
  quoteCurrency: string;
  rate: number;
  rateDate: string;
  active: boolean;
}

const STALE_DAYS = 7;

export function CurrencyConversionCard({ base }: { base: string }) {
  const toast = useToast();
  const [quote, setQuote] = useState('');
  const [rate, setRate] = useState('');
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const rates = useApiQuery<SavedRate[]>(
    queryKeys.settings.exchangeRates(),
    '/settings/exchange-rates',
  );
  const active = rates.data?.find((r) => r.active && r.baseCurrency === base);
  const stale =
    !!active &&
    Date.now() - new Date(active.rateDate).getTime() > STALE_DAYS * 86_400_000;

  const invalidateKeys = [
    queryKeys.settings.exchangeRates(),
    queryKeys.settings.branding(),
  ];
  const onError = (e: Error) => toast({ title: e.message, intent: 'danger' });

  const ask = useApiMutation(
    (q: string) =>
      apiClient.post<Suggestion>('/settings/exchange-rates/suggest', {
        quote: q,
      }),
    {
      onSuccess: (s) => {
        setSuggestion(s);
        setRate(String(s.rate));
      },
      onError,
    },
  );
  const confirmRate = useApiMutation(
    (body: object) => apiClient.post('/settings/exchange-rates', body),
    {
      invalidateKeys,
      onSuccess: () => {
        setSuggestion(null);
        setRate('');
        toast({ title: 'Conversão activada', intent: 'success' });
      },
      onError,
    },
  );
  const disable = useApiMutation(
    () => apiClient.delete('/settings/exchange-rates/active'),
    { invalidateKeys, onError },
  );

  const value = Number(rate.replace(',', '.'));
  const fromAi = suggestion !== null && value === suggestion.rate;

  return (
    <Card className="mt-4 overflow-hidden">
      <div className="border-b border-border bg-brand-dark px-4 py-3 text-xs font-medium uppercase tracking-wide text-white">
        Conversão de moeda
      </div>
      <CardBody className="flex flex-col gap-4">
        {active && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-body text-sm text-ink">
              A mostrar os valores em {active.quoteCurrency}: 1 {base} ={' '}
              {active.rate} {active.quoteCurrency} (
              {formatIsoDay(active.rateDate)})
            </p>
            <Button
              type="button"
              intent="ghost"
              disabled={disable.isPending}
              onClick={() => disable.mutate(undefined)}
            >
              Desligar conversão
            </Button>
          </div>
        )}
        {stale && (
          <AlertCard
            compact
            title="Taxa de câmbio antiga"
            message={`Tem mais de ${STALE_DAYS} dias. Peça ou escreva uma nova taxa.`}
          />
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Mostrar valores em" htmlFor="fx-quote">
            <Select
              className="w-full"
              label="Mostrar valores em"
              placeholder="Selecionar moeda"
              items={CURRENCY_ITEMS.filter((c) => c.value !== base)}
              value={quote}
              onValueChange={(v) => {
                setQuote(v);
                setSuggestion(null);
                setRate('');
              }}
            />
          </FormField>
          <FormField label={`1 ${base} vale`} htmlFor="fx-rate">
            <Input
              id="fx-rate"
              className="w-full"
              inputMode="decimal"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          </FormField>
          <div className="flex items-end gap-2">
            <Button
              type="button"
              intent="ghost"
              disabled={!quote || ask.isPending}
              onClick={() => ask.mutate(quote)}
            >
              {ask.isPending ? 'A procurar…' : 'Pedir taxa à IA'}
            </Button>
            <Button
              type="button"
              disabled={!quote || !(value > 0) || confirmRate.isPending}
              onClick={() =>
                confirmRate.mutate({
                  quote,
                  rate: value,
                  source: fromAi ? 'AI' : 'MANUAL',
                  rateDate: fromAi
                    ? suggestion.rateDate
                    : new Date().toISOString().slice(0, 10),
                  ...(fromAi && { sources: suggestion.sources }),
                })
              }
            >
              Confirmar
            </Button>
          </div>
        </div>
        {suggestion && (
          <div className="font-body text-xs text-ink-faint">
            Taxa proposta pela IA em {formatIsoDay(suggestion.rateDate)}.
            Confirme nas fontes antes de aceitar:{' '}
            {suggestion.sources.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mr-2 underline"
              >
                {s.title}
              </a>
            ))}
          </div>
        )}
        {suggestion && Math.abs(suggestion.deviationPct ?? 0) > 10 && (
          <AlertCard
            compact
            title="Taxa muito diferente da anterior"
            message={`Varia ${suggestion.deviationPct}% face à última confirmada. Verifique antes de aceitar.`}
          />
        )}
      </CardBody>
    </Card>
  );
}
