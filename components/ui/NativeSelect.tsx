// components/ui/NativeSelect.tsx
//
// <select> nativo com o aspecto de Input/Select (contorno navy 1,5px, raio de
// controlo, anel de foco, chevron próprio). Para filtros e formulários onde a
// lista é curta ou dinâmica e o contrato nativo (value/onChange(e)) compensa;
// para listas longas com pesquisa usar <Combobox>, e <Select> para o desenho
// com rótulo flutuante. O `className` aplica-se ao wrapper (largura, margens).

import { forwardRef } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface NativeSelectProps extends Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'size'
> {
  invalid?: boolean;
  /** `sm` (36px) para barras de filtros densas; `md` (48px) alinha com <Input>. */
  density?: 'sm' | 'md';
  /** `underline` = design dos filtros (só linha por baixo), igual ao Input/Select. */
  variant?: 'box' | 'underline';
}

export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(
  (
    { className, invalid, density = 'md', variant = 'box', children, ...props },
    ref,
  ) => (
    <div className={cn('relative inline-block max-w-full', className)}>
      <select
        ref={ref}
        data-variant={variant}
        aria-invalid={invalid || undefined}
        className={cn(
          variant === 'underline'
            ? 'min-h-[44px] w-full appearance-none rounded-none border-0 border-b border-brand-line bg-transparent pb-2.5 pl-1 pr-9 pt-3 font-body text-sm text-field-ink transition-colors hover:border-brand-muted focus:border-brand focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50'
            : [
                'w-full appearance-none rounded-lg border border-gray-200 bg-white py-2 pl-3 pr-9 font-body text-sm text-field-ink',
                density === 'sm' ? 'min-h-[36px]' : 'min-h-[40px]',
                'focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20',
                'disabled:cursor-not-allowed disabled:opacity-50',
              ],
          invalid &&
            'border-danger focus:border-danger focus:ring-danger-subtle',
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        size={16}
        strokeWidth={1.75}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted"
      />
    </div>
  ),
);
NativeSelect.displayName = 'NativeSelect';
