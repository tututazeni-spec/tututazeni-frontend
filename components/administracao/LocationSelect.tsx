// components/administracao/LocationSelect.tsx
// Seletor em cascata país → província → cidade (20.4), reutilizável por outros módulos.
// Controlado: devolve o id da cidade escolhida (e limpa os níveis abaixo ao mudar um nível).
'use client';

import { useState } from 'react';
import { FormField } from '@/components/ui/FormField';
import { NativeSelect } from '@/components/ui/NativeSelect';
import {
  useCities,
  useCountries,
  useProvinces,
} from '@/hooks/useAdministration';

import { t } from './i18n';
export interface LocationSelectProps {
  idPrefix?: string;
  /** Id da cidade escolhida ('' = nenhuma). */
  cityId: string;
  onChange: (cityId: string) => void;
}

export function LocationSelect({
  idPrefix = 'loc',
  cityId,
  onChange,
}: LocationSelectProps) {
  const [countryId, setCountryId] = useState('');
  const [provinceId, setProvinceId] = useState('');
  const countries = useCountries();
  const provinces = useProvinces(countryId || undefined);
  const cities = useCities(provinceId || undefined);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <FormField label={t('País')} htmlFor={`${idPrefix}-country`}>
        <NativeSelect
          id={`${idPrefix}-country`}
          className="w-full"
          value={countryId}
          onChange={(e) => {
            setCountryId(e.target.value);
            setProvinceId('');
            onChange('');
          }}
        >
          <option value="">{t('— Escolher —')}</option>
          {(countries.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label={t('Província')} htmlFor={`${idPrefix}-prov`}>
        <NativeSelect
          id={`${idPrefix}-prov`}
          className="w-full"
          value={provinceId}
          disabled={!countryId}
          onChange={(e) => {
            setProvinceId(e.target.value);
            onChange('');
          }}
        >
          <option value="">{t('— Escolher —')}</option>
          {(provinces.data ?? []).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <FormField label={t('Cidade')} htmlFor={`${idPrefix}-city`}>
        <NativeSelect
          id={`${idPrefix}-city`}
          className="w-full"
          value={cityId}
          disabled={!provinceId}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">{t('— Escolher —')}</option>
          {(cities.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </NativeSelect>
      </FormField>
    </div>
  );
}
