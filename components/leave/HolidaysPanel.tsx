// components/leave/HolidaysPanel.tsx
// Calendário de feriados por localização (docs/Modulo_Leave.md §10). Mostra os
// feriados efectivos do ano (base + personalizados) para a localização
// escolhida e permite acrescentar, suprimir ou remover feriados. As alterações
// entram de imediato na contagem de dias úteis de todos os pedidos novos.

'use client';

import { useState } from 'react';
import { CalendarClock, Plus, Trash2 } from 'lucide-react';
import { SectionHeader } from './SettingsFields';
import { Button, IconButton } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useApiMutation } from '@/hooks/useApiQuery';
import { useHolidayLocations, useHolidays } from '@/hooks/useLeave';
import { useConfirm } from '@/providers/ConfirmProvider';
import { useToast } from '@/providers/ToastProvider';
import { apiClient } from '@/lib/apiClient';
import { queryKeys } from '@/lib/queryKeys';
import type { CustomHoliday } from './types';
import { Checkbox } from '@/components/ui/Checkbox';
import { formatIsoDay } from '@/lib/format';

const NATIONAL = '__national__';

const ANGOLA_PROVINCES = [
  'Bengo',
  'Benguela',
  'Bié',
  'Cabinda',
  'Cuando',
  'Cubango',
  'Cuanza Norte',
  'Cuanza Sul',
  'Cunene',
  'Huambo',
  'Huíla',
  'Icolo e Bengo',
  'Luanda',
  'Lunda Norte',
  'Lunda Sul',
  'Malanje',
  'Moxico',
  'Moxico Leste',
  'Namibe',
  'Uíge',
  'Zaire',
];

export function HolidaysPanel() {
  const notify = useToast();
  const confirm = useConfirm();
  const [year, setYear] = useState(new Date().getFullYear());
  const [location, setLocation] = useState(NATIONAL);
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [recurring, setRecurring] = useState(false);

  const locations = useHolidayLocations(true);
  const { data, loading } = useHolidays(
    year,
    location === NATIONAL ? '' : location,
    true,
  );

  const extraLocations = locations.filter(
    (l) => !ANGOLA_PROVINCES.some((p) => p.toLowerCase() === l.toLowerCase()),
  );
  const locationItems = [
    { value: NATIONAL, label: 'Nacional (todas as localizações)' },
    ...[...ANGOLA_PROVINCES, ...extraLocations].map((l) => ({
      value: l,
      label: l,
    })),
  ];

  const invalidate = [queryKeys.leave.all];
  const onError = (e: Error) => notify({ title: e.message, intent: 'danger' });

  const add = useApiMutation(
    (body: {
      name: string;
      date: string;
      location?: string;
      recurring?: boolean;
      active?: boolean;
    }) => apiClient.post('/leave/settings/holidays', body),
    {
      invalidateKeys: invalidate,
      onSuccess: () => {
        setName('');
        setDate('');
        setRecurring(false);
        notify({ title: 'Feriado guardado', intent: 'success' });
      },
      onError,
    },
  );

  const remove = useApiMutation(
    (id: number) => apiClient.delete(`/leave/settings/holidays/${id}`),
    {
      invalidateKeys: invalidate,
      onSuccess: () => notify({ title: 'Feriado removido', intent: 'success' }),
      onError,
    },
  );

  const loc = location === NATIONAL ? undefined : location;

  const submit = () => {
    if (!name.trim() || !date) return;
    add.mutate({ name: name.trim(), date, location: loc, recurring });
  };

  const suppress = async (h: { date: string; name: string }) => {
    if (
      !(await confirm({
        title: 'Suprimir este feriado?',
        message: `"${h.name}" (${formatIsoDay(h.date)}) deixa de contar como feriado${
          loc ? ` em ${loc}` : ''
        }. Pode repor removendo a supressão.`,
        confirmLabel: 'Suprimir',
        destructive: true,
      }))
    )
      return;
    add.mutate({ name: h.name, date: h.date, location: loc, active: false });
  };

  const customHere: CustomHoliday[] = (data?.custom ?? []).filter(
    (c) =>
      (loc ? c.location === loc || c.location === null : c.location === null) &&
      (c.recurring || c.date.startsWith(String(year))),
  );

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden p-0">
        <SectionHeader title="Localização e ano" />
        <div className="grid grid-cols-1 items-end gap-3 p-4 md:grid-cols-[1fr_8rem]">
          <FormField label="Localização" htmlFor="holiday-location">
            <Select
              variant="underline"
              items={locationItems}
              value={location}
              onValueChange={setLocation}
              className="w-full"
            />
          </FormField>
          <FormField label="Ano" htmlFor="holiday-year">
            <Input
              variant="underline"
              id="holiday-year"
              type="number"
              min={2000}
              max={2100}
              value={year}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (n >= 2000 && n <= 2100) setYear(n);
              }}
              className="w-full"
            />
          </FormField>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <SectionHeader title="Acrescentar feriado" />
        <div className="space-y-3 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_11rem_auto_auto] items-end">
            <FormField label="Nome" htmlFor="holiday-name">
              <Input
                id="holiday-name"
                value={name}
                maxLength={120}
                placeholder="Ex.: Dia da Cidade"
                onChange={(e) => setName(e.target.value)}
                className="w-full"
              />
            </FormField>
            <FormField label="Data" htmlFor="holiday-date">
              <Input
                id="holiday-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full"
              />
            </FormField>
            <label className="flex items-center gap-2 pb-2 text-sm text-ink cursor-pointer">
              <Checkbox
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
              />
              Repete todos os anos
            </label>
            <Button
              loading={add.isPending}
              disabled={!name.trim() || !date}
              onClick={submit}
            >
              <Plus size={16} strokeWidth={1.75} />
              Adicionar
            </Button>
          </div>
          <p className="text-xs text-ink-faint">
            {loc
              ? `Aplica-se só aos colaboradores com localização "${loc}".`
              : 'Aplica-se a todos os colaboradores.'}
          </p>
        </div>
      </Card>

      <Card className="overflow-hidden p-0">
        <SectionHeader
          icon={CalendarClock}
          title={`Feriados em ${year}${loc ? ` — ${loc}` : ''}`}
        />
        <div className="p-4">
          {loading && !data ? (
            <Skeleton rows={4} />
          ) : (
            <ul className="divide-y divide-border">
              {(data?.effective ?? []).map((h) => (
                <li
                  key={h.date}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <span className="text-sm text-ink">{h.name}</span>
                    <span className="ml-2 text-xs text-ink-faint">
                      {formatIsoDay(h.date)}
                    </span>
                    {h.source === 'CUSTOM' && (
                      <span className="ml-2 rounded-control bg-info-subtle px-1.5 py-0.5 text-micro font-semibold text-info-ink">
                        Personalizado
                      </span>
                    )}
                  </div>
                  {h.source === 'BASE' && (
                    <Button
                      intent="ghost"
                      size="sm"
                      loading={add.isPending}
                      onClick={() => suppress(h)}
                    >
                      Suprimir
                    </Button>
                  )}
                </li>
              ))}
              {(data?.effective ?? []).length === 0 && (
                <li className="py-3 text-sm text-ink-faint">
                  Sem feriados neste ano.
                </li>
              )}
            </ul>
          )}
        </div>
      </Card>

      {customHere.length > 0 && (
        <Card className="overflow-hidden p-0">
          <SectionHeader title="Configurados por si" />
          <div className="p-4">
            <ul className="divide-y divide-border">
              {customHere.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0 text-sm text-ink">
                    {c.active ? c.name : `Suprimido: ${c.name}`}
                    <span className="ml-2 text-xs text-ink-faint">
                      {formatIsoDay(c.date)}
                      {c.recurring ? ' · anual' : ''}
                      {c.location ? ` · ${c.location}` : ' · nacional'}
                    </span>
                  </div>
                  <IconButton
                    intent="ghost"
                    icon={Trash2}
                    label={`Remover ${c.name}`}
                    onClick={() => remove.mutate(c.id)}
                  />
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
}
