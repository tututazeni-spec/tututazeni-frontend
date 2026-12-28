// components/ui/MoreFilters.tsx
// Botão «Mais filtros / Menos filtros (N)» — mesmo comportamento do módulo
// executive-reports. Colocar dentro da barra de filtros (flex-wrap ou grid),
// depois dos 3 filtros essenciais; os filtros secundários vão como filhos.
// A linha extra ocupa a largura toda e fica sempre no fim da barra.

'use client';

import { useId, useState } from 'react';
import type { ReactNode } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { ButtonProps } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export interface MoreFiltersProps {
  /** Valores dos filtros escondidos, para contar quantos estão activos. */
  values: readonly unknown[];
  children: ReactNode;
  /** Classes da linha extra (ex.: trocar o flex por uma grelha). */
  panelClassName?: string;
  /** Classes do botão (ex.: alinhamento numa grelha). */
  buttonClassName?: string;
  intent?: ButtonProps['intent'];
  size?: ButtonProps['size'];
}

const EMPTY_VALUES: readonly unknown[] = [
  undefined,
  null,
  '',
  false,
  'ALL',
  'all',
  '__all__',
  '__ALL__',
];

export function countActiveFilters(values: readonly unknown[]): number {
  return values.filter((v) => !EMPTY_VALUES.includes(v)).length;
}

export function MoreFilters({
  values,
  children,
  panelClassName,
  buttonClassName,
  intent = 'secondary',
  size,
}: MoreFiltersProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const active = countActiveFilters(values);

  return (
    <>
      <Button
        type="button"
        intent={intent}
        size={size}
        className={cn('self-end justify-self-start', buttonClassName)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden />
        {open ? 'Menos filtros' : 'Mais filtros'}
        {active > 0 ? ` (${active})` : ''}
      </Button>
      {open && (
        <div
          id={panelId}
          className={cn(
            'order-last col-span-full flex w-full basis-full flex-wrap items-end gap-3 border-t border-border pt-3',
            panelClassName,
          )}
        >
          {children}
        </div>
      )}
    </>
  );
}
