// components/recruitment/MoneyInput.tsx
// Campo de valor em Kz que mostra sempre ",00" no fim: o utilizador escreve só os
// algarismos (o cursor fica antes do ",00") e o valor guardado é só inteiro ("150000").

'use client';

import { useLayoutEffect, useRef } from 'react';
import { Input } from '@/components/ui/Input';

export interface MoneyInputProps {
  id: string;
  /** Só algarismos, ex.: "150000". Vazio = sem valor. */
  value: string;
  onChange: (digits: string) => void;
}

const SUFFIX = ',00';

/** Converte o valor vindo da API ("150000.00") em algarismos inteiros. */
export function toDigits(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return '';
  return String(v).split('.')[0].replace(/\D/g, '');
}

export function MoneyInput({ id, value, onChange }: MoneyInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  const display = value ? `${value}${SUFFIX}` : '';

  // Mantém o cursor antes do ",00" depois de cada alteração.
  useLayoutEffect(() => {
    const el = ref.current;
    if (el && document.activeElement === el && value) {
      el.setSelectionRange(value.length, value.length);
    }
  }, [value]);

  return (
    <Input
      ref={ref}
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={display}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      onFocus={(e) => {
        const len = value.length;
        requestAnimationFrame(() => e.target.setSelectionRange(len, len));
      }}
    />
  );
}
