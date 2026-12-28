// components/recruitment/MoneyInput.tsx
// Campo de valor em Kz: enquanto se escreve mostra só os algarismos; o ",00" só aparece
// quando o campo perde o foco. O valor guardado é só inteiro ("150000").

'use client';

import { formatAmount } from '@/lib/format';
import { useState } from 'react';
import { Input } from '@/components/ui/Input';

export interface MoneyInputProps {
  id: string;
  /** Só algarismos, ex.: "150000". Vazio = sem valor. */
  value: string;
  onChange: (digits: string) => void;
  /** `underline` = Filtros Underline. */
  variant?: 'capsule' | 'underline';
}

/** Converte o valor vindo da API ("150000.00") em algarismos inteiros. */
export function toDigits(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return '';
  return String(v).split('.')[0].replace(/\D/g, '');
}

export function MoneyInput({ id, value, onChange, variant }: MoneyInputProps) {
  const [focused, setFocused] = useState(false);
  const display = focused || !value ? value : formatAmount(Number(value));

  return (
    <Input
      id={id}
      variant={variant}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={display}
      onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
}
